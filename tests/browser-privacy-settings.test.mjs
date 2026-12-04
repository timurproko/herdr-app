import assert from 'node:assert/strict';
import {formsHarness,find,words} from './support/plugin-forms.mjs';
import {browserView} from './support/browser-view.mjs';
let profile={version:1,revision:0,keep:true},hold=null;
const calls=[];
const h=await formsHarness({appHome:()=>'/private',exec:async(command,args,options)=>{
 calls.push({command,args,options});
 if(args[1]==='privacy'){
  if(hold)await hold;
  if(Number(args[4])!==profile.revision)return {code:1,stdout:''};
  profile={...profile,revision:profile.revision+1,keep:args[3]==='keep'?args[5]==='true':profile.keep};
  return {code:0,stdout:JSON.stringify(profile)};
 }
 return {code:0,stdout:JSON.stringify({browser:'/Edge',profile})};
}});
const {registry:r,ui,view,cx,render,click,flush}=h,plugin=r.pluginById('browser');r.setPluginEnabled(plugin,true);ui.initPlugins(view,cx,'browser');
ui.reloadPlugins(view,cx,'browser');await flush();click('st-plugin-browser-settings-toggle');
const labels=words(render());assert.ok(labels.indexOf('Default search engine')<labels.indexOf('Keep cookies and site data'));assert.ok(labels.includes('Clear browsing data'));
assert.equal(find(render(),'st-plugin-browser-keepSiteData').attrs.pressed[0],true);
const writes=()=>calls.filter(c=>c.args[1]==='privacy');
click('st-plugin-browser-keepSiteData');assert.ok(view.pluginConfirm);assert.equal(writes().length,0);click('st-plugin-confirm-browser-cancel');assert.equal(profile.keep,true);
click('st-plugin-browser-keepSiteData');click('st-plugin-confirm-browser-accept');assert.equal(find(render(),'st-plugin-browser-keepSiteData').attrs.pressed[0],true,'No optimistic switch before worker acknowledgement');await flush();assert.equal(profile.keep,false);assert.equal(find(render(),'st-plugin-browser-keepSiteData').attrs.pressed[0],false);
assert.equal(h.shared['custom.plugins'].browser.settings?.keepSiteData,undefined,'Operational policy is not a portable saved toggle');
r.setPluginSetting(plugin,'searchEngine','bing');
view.settingsMachine='remote';ui.followSettingsMachine(view);ui.reloadPlugins(view,cx,'browser');await flush();
const before=writes().length;click('st-plugin-browser-clearBrowsingData');click('st-plugin-confirm-browser-cancel');assert.equal(writes().length,before,'Cancel never invokes a worker');
click('st-plugin-browser-clearBrowsingData');click('st-plugin-confirm-browser-accept');await flush();assert.equal(writes().length,before+1);assert.equal(writes().at(-1).options.on,null,'Privacy is always GUI-local');assert.equal(profile.keep,false);assert.equal(r.pluginSetting(plugin,'searchEngine'),'bing');assert.equal(r.pluginEnabled(plugin),true);
// A pending worker owns the shared busy guard; duplicate events do not dispatch.
let release;hold=new Promise(resolve=>{release=resolve;});click('st-plugin-browser-clearBrowsingData');click('st-plugin-confirm-browser-accept');const pending=h.jobs.shift()(cx);for(let n=0;n<10;n++)await Promise.resolve();const busyCount=writes().length;assert.equal(find(render(),'st-plugin-browser-clearBrowsingData').attrs.disabled[0],true);click('st-plugin-browser-clearBrowsingData');click('st-plugin-browser-keepSiteData');assert.equal(writes().length,busyCount);assert.equal(view.pluginConfirm,null);release();hold=null;await pending;await flush();
// A stale confirmation's revision is captured, never silently replaced at accept.
click('st-plugin-browser-clearBrowsingData');profile={...profile,revision:profile.revision+1};ui.reloadPlugins(view,cx,'browser');await flush();const expected=profile.revision;click('st-plugin-confirm-browser-accept');await flush();assert.equal(profile.revision,expected);assert.match(view.pluginFixError['browser:settings-clearBrowsingData'],/did not finish/);
// A disabled/retired confirmation cannot perform the destructive action.
click('st-plugin-browser-clearBrowsingData');const accept=find(render(),'st-plugin-confirm-browser-accept').attrs.on_click[0];r.setPluginEnabled(plugin,false);const count=writes().length;accept({},cx);await flush();assert.equal(writes().length,count);
// Optional handoff hooks belong to the parallel frame work. Retire all private
// candidates/metadata without requiring that feature, or changing ordinary retirement.
for(const privacy of [true,false])for(const hooks of [true,false]){
 const {browser:b,cx}=await browserView();let candidates=0,handoffs=0;
 b.url='https://example.invalid/private';b.frame={path:'private-frame'};b.layers=[b.frame];b.consumerFrames=true;b.preloadReady=true;
 if(hooks){b.clearFrameCandidate=()=>{candidates++;};b.handoff={current:{path:'private-retained-image'},clear(){handoffs++;this.current=null;}};}
 // Isolate this event branch from any ordinary disconnect cleanup in that feature.
 b.disconnect=async()=>{b.ws=null;};
 const socket={read:async()=>JSON.stringify({event:'retired',privacy})};b.ws=socket;await b.pump(cx,socket,b.gen);
 if(privacy){assert.equal(b.frame,null);assert.equal(b.layers.length,0);assert.equal(b.url,'about:blank');assert.equal(b.consumerFrames,false);assert.equal(b.preloadReady,false);if(hooks)assert.equal(b.handoff.current,null,'Reconnect must not resurrect signed-in imagery');}
 else if(hooks)assert.equal(b.handoff.current.path,'private-retained-image','Ordinary retirement retains the normal reconnect metadata');
 assert.equal(candidates,privacy&&hooks?1:0);assert.equal(handoffs,privacy&&hooks?1:0);
}
let genericRuns=0;const only={id:'actions-only',name:'Actions',icon:'fixture.svg',version:'1',description:'Fixture',defaultEnabled:true,settingsActions:[{id:'act',label:'An operation',buttonLabel:'Apply',run:async()=>{genericRuns++;}}]};
const generic=await formsHarness({},[only]);generic.ui.initPlugins(generic.view,generic.cx,'actions-only');assert.ok(find(generic.render(),'st-plugin-actions-only-act'),'Action-only declarations still get a Settings block');generic.click('st-plugin-actions-only-act');await generic.flush();generic.click('st-plugin-actions-only-act');await generic.flush();assert.equal(genericRuns,2,'A plugin without prerequisites does not retain a permanent settling guard');
console.log('PASS production Browser Settings placement, acknowledged local policy, cancel/confirm, busy/stale/disabled actions and generic action-only declarations');

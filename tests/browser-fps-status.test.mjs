import assert from 'node:assert/strict';import {BrowserFps,activeBrowserFps} from '../src/ui/browser-fps-model.js';
let now=1000,record;const store=new BrowserFps(()=>record,value=>record=value,()=>now),spaces=[{active:true,tabs:[{id:'one',active:true},{id:'two'}]}],panes=[{pane:'a',tab:'one',mod:'custom-browser'},{pane:'b',tab:'two',mod:'custom-browser'}];
const read=(extra={})=>activeBrowserFps(spaces,panes,record,{enabled:true,showFps:true,generation:2,now,after:1000,...extra});
store.update('a','one','owner-a',2,9.9);store.update('b','two','owner-b',2,20);assert.equal(read().label,'9.9 fps');assert.equal(read({enabled:false}),null);assert.equal(read({showFps:false}),null);assert.equal(read({generation:3}),null);assert.equal(read({after:now+1}),null,'Persisted/pre-status-mount facts cannot restore a value');
spaces[0].tabs[0].active=false;spaces[0].tabs[1].active=true;assert.equal(read().label,'20.0 fps');panes[1].mod='custom-editor';assert.equal(read(),null,'Never borrow the background Browser');panes[1].mod='custom-browser';
store.update('b','two','replacement',2,0);store.remove('b','owner-b');assert.equal(read().label,'0.0 fps','Old cleanup cannot erase a replacement');store.remove('b','replacement');assert.equal(read(),null);
spaces[0].tabs[0].active=true;spaces[0].tabs[1].active=false;now=3500;assert.equal(read(),null,'Abandoned fact expires without renewed capture');now=2000;store.update('a','one','owner-a',2,0);assert.equal(read().label,'0.0 fps');
panes.push({pane:'split',tab:'one',mod:'custom-browser'});store.update('split','one','split-owner',2,15);assert.equal(read(),null,'Ambiguous split is not another-tab fallback');panes.at(-1).focused=true;assert.equal(read().label,'15.0 fps');
for(const bad of [NaN,Infinity,-1,100000]){const before=JSON.stringify(record);store.update('a','one','owner-a',2,bad);assert.equal(JSON.stringify(record),before);}
assert.deepEqual(Object.keys(record.entries.a).sort(),['at','expires','generation','rate','tab','token'],'Projection never stores browsing data');
for(let n=0;n<300;n++)store.update('p'+n,'tab','owner',2,1);assert.equal(Object.keys(record.entries).length,256);
record={version:99,entries:{}};store.update('a','one','owner',2,1);store.remove('a','owner');assert.equal(record.version,99);
const {browserView}=await import('./support/browser-view.mjs');let enabled=true;const values={};
const {browser:view}=await browserView({shared:key=>key==='custom.plugins'?{browser:{enabled}}:key==='custom.browser.generation'?2:values[key],setShared:(key,value)=>values[key]=value,panes:()=>[{pane:'p',tab:'t',mod:'custom-browser'}]});
const presentation={text:view.fps.displayText.bind(view.fps),label:view.fps.displayLabel.bind(view.fps)};view.fps.displayText=undefined;view.fps.displayLabel=undefined; // Explicit older diagnostic-only model compatibility.
view.pane='p';view.titleToken='instance';view.preferences.showFps=()=>true;view.fps.value=()=>12.4;view.publishFps();assert.equal(values['custom.browser.fps'].entries.p.rate,12.4);const snapshot=values['custom.browser.fps'];view.publishFps();assert.equal(values['custom.browser.fps'],snapshot,'No per-frame or unchanged-value writes');view.fps.value=()=>0;view.publishFps();assert.equal(values['custom.browser.fps'].entries.p.rate,0,'Existing safety sampling publishes idle decay');view.fps.displayText=presentation.text;view.fps.displayLabel=presentation.label;view.fps.value=()=>{throw Error('Publication diagnostics are not the delivery source')};view.publishFps();const unavailable=activeBrowserFps([{active:true,tabs:[{id:'t',active:true}]}],[{pane:'p',tab:'t',mod:'custom-browser'}],values['custom.browser.fps'],{enabled:true,showFps:true,generation:2});assert.equal(unavailable.label,'— fps');assert.match(unavailable.accessibility,/No Browser frame source/);assert.equal(values['custom.browser.fps'].entries.p.rate,null);
view.url='https://example.test/';view.ws={close:async()=>{}};view.publishFps();assert.equal(values['custom.browser.fps'].entries.p.rate,0);assert.equal(values['custom.browser.fps'].entries.p.text,'0.0 fps');assert.equal(values['custom.browser.fps'].entries.p.label,'Frames delivered to the view; on-screen rate may be lower.');
view.fps.deliveryValue=()=>11.3;view.publishFps();assert.equal(values['custom.browser.fps'].entries.p.rate,11.3);assert.equal(values['custom.browser.fps'].entries.p.text,'11.3 fps');
enabled=false;view.publishFps();assert.equal(values['custom.browser.fps'].entries.p,undefined);await view.close();
// Legacy fallback also counts only the last current snapshot, not each receipt
// or independently retained layer. No native app or real browser is launched.
let visible=true;const {browser:b,cx}=await browserView({window:()=>({platform:'windows',visible})});b.ws={close:async()=>{}};b.url='https://example.test/';b.send=async()=>({});
const frame=n=>({path:`data/browser/frames/legacy/${n}.jpg`,viewport:{generation:1}});b.viewportGeneration=1;
try{
 for(let n=1;n<=100;n++)b.present({...frame(n),layers:[frame(Math.max(1,n-1)),frame(n)]},cx);
 assert.equal(b.fps.total,100);assert.equal(b.fps.handed.total,0,'Receipt/child assignment is not the coalesced parent handoff');
 b.frameElements();assert.equal(b.fps.handed.total,1);b.frameElements();assert.equal(b.fps.handed.total,1,'Retained fallback rerender does not count');
 b.present(frame(101),cx);visible=false;b.frameElements();assert.equal(b.fps.handed.total,1,'Hidden window does not hand over a visible current snapshot');
 visible=true;b.frameElements();assert.equal(b.fps.handed.total,2);
 b.setUrl('https://new.test/');b.frameElements();assert.equal(b.fps.handed.total,0,'Navigation cannot recount the retained current');
 b.present(frame(102),cx);b.frameElements();assert.equal(b.fps.handed.total,1);
 b.viewportGeneration=2;b.present(frame(103),cx);b.frameElements();assert.equal(b.fps.handed.total,1,'Stale viewport receipt cannot count');
 b.documentTitle='Loaded page';b.setUrl('about:blank');assert.equal(b.documentTitle,'','Empty navigation clears the document title');b.frameElements();assert.equal(b.fps.handed.total,0,'Empty navigation also excludes the retained current snapshot');
 await b.disconnect();b.frameElements();assert.equal(b.fps.handed.total,0,'Disconnected retained snapshot does not count');
}finally{await b.close();}
console.log('PASS numeric post-coalescing FPS, honest accessibility/no-source fallback, active routing, legacy coalescing, idle/hidden/generation guards, lease bounds and data minimization');

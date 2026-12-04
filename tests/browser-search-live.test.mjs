// Settings and two production Browser views use independently loaded registries.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const {BROWSER_PROTOCOL}=createRequire(import.meta.url)('../src/services/browser/service.cjs');
import {browserView} from './support/browser-view.mjs';
import {formsHarness,find} from './support/plugin-forms.mjs';
const h=await formsHarness(),{registry:r,shared,ui,view,cx,render,click}=h;
const plugin=r.pluginById('browser');r.setPluginEnabled(plugin,true);
ui.initPlugins(view,cx,'browser');click('st-plugin-browser-settings-toggle');
const host={shared:k=>shared[k]};
const first=await browserView(host),second=await browserView(host),calls=[];
for(const [i,{browser:b}]of [first,second].entries()){
 b.url='https://example.com/retained-'+i;
 b.send=async(op,args)=>{calls.push({i,op,args});return op==='history'?{currentIndex:0,entries:[]}:{};};
}
const select=index=>{find(render(),'st-plugin-browser-searchEngine-popup').attrs.on_open_change[0](true,cx);click('st-plugin-browser-searchEngine-option-'+index);};
select(2);
assert.equal(calls.length,0,'Changing the preference alone does not navigate either existing tab');
for(const {browser:b,cx}of [first,second])b.go('a query & 日本語',cx);
assert.equal(calls.filter(c=>c.op==='navigate').length,2);
assert.ok(calls.filter(c=>c.op==='navigate').every(c=>c.args.url==='https://www.bing.com/search?q=a%20query%20%26%20%E6%97%A5%E6%9C%AC%E8%AA%9E'));
select(4);
first.browser.go('second query',first.cx);
assert.equal(calls.filter(c=>c.op==='navigate').at(-1).args.url,'https://www.startpage.com/sp/search?query=second%20query');
for(const value of [null,'constructor','not-an-engine']){
 shared['custom.plugins'].browser.settings.searchEngine=value;
 second.browser.go('fallback query',second.cx);
 assert.equal(calls.filter(c=>c.op==='navigate').at(-1).args.url,'https://www.google.com/search?q=fallback%20query');
 assert.equal(shared['custom.plugins'].browser.settings.searchEngine,value,'Reading a fallback never rewrites saved intent');
}
second.browser.go('localhost:3000',second.cx);
assert.equal(calls.filter(c=>c.op==='navigate').at(-1).args.url,'http://localhost:3000');
first.browser.go('https://example.com/direct?q=original',first.cx);
assert.equal(calls.filter(c=>c.op==='navigate').at(-1).args.url,'https://example.com/direct?q=original');
const before=calls.length;
first.browser.action('reload',{},first.cx);second.browser.action('step',{delta:-1},second.cx);
assert.equal(calls[before].op,'reload');assert.deepEqual(calls[before].args,{});
assert.equal(calls[before+1].op,'step');assert.deepEqual(calls[before+1].args,{delta:-1});
// Initial URL-prop text also reads the current preference after a delayed startup.
const jobs=[],localCx={notify(){},sleep:async()=>{},spawn:fn=>jobs.push(fn),timer:{after:()=>({cancel(){}})}};
const startup=await browserView({...host,props:()=>({url:'initial query'}),appHome:()=>'/private',panes:()=>[{pane:'one',mod:'custom-browser',focused:true}],exec:async()=>({code:0,stdout:JSON.stringify({protocol:BROWSER_PROTOCOL,port:12345,capability:'a'.repeat(64)})})},localCx,
 {websocket:{WebSocket:{connect:async()=>({write:async()=>{},read:async()=>JSON.stringify({authenticated:true,protocol:BROWSER_PROTOCOL})})}}});
const initial=[];
startup.browser.send=async(op,args)=>{initial.push({op,args});return {url:args?.url};};
for(const name of ['syncDisplay','resize','history','publishTitle','readTitle'])startup.browser[name]=async()=>{};
startup.browser.start(localCx);
r.setPluginSetting(plugin,'searchEngine','brave');
await jobs.shift()(localCx);
assert.equal(startup.browser.error,null,'Delayed startup negotiates the current worker protocol before acquisition');
assert.equal(initial[0].op,'acquire');
assert.equal(initial[0].args.url,'https://search.brave.com/search?q=initial%20query');
console.log('PASS production Settings changes affect next searches in already-open independent Browser views, direct URL/history/reload and delayed initial normalization');

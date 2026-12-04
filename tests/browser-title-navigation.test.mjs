import assert from 'node:assert/strict';
import {browserView} from './support/browser-view.mjs';
import {BROWSER_TITLES,browserTabTitle} from '../src/ui/browser-title-model.js';
const tab={id:'tab',named:false},panes=[{pane:'p',tab:'tab',mod:'custom-browser'}];
let record;
const {browser:b,cx}=await browserView({panes:()=>panes,shared:key=>key===BROWSER_TITLES?record:key==='custom.plugins'?{browser:{enabled:true}}:0,setShared:(key,value)=>{if(key===BROWSER_TITLES)record=value;}});
b.pane='p';b.ws={};b.titleToken='instance';b.url='https://old.example/';b.loadEpoch=1;b.starting=false;
b.history=()=>{};b.send=async()=>({});b.readTitle=()=>{};
const title=()=>browserTabTitle(tab,panes,record),publish=()=>{b.publishTitle();return title();};
for(const initialTitle of ['Previous title',''])for(const targetTitle of ['New page',''])for(const route of ['bookmark','address','link','back','forward','reload']){
 b.documentTitle=initialTitle;b.pageLoading=false;b.url='https://old.example/';const before=b.loadEpoch,established=initialTitle||'old.example';
 assert.equal(publish(),established);
 if(route==='link')b.loadState({epoch:before+1,loading:true},cx);
 else if(route==='bookmark'||route==='address')b.go('https://new.example/page',cx);
 else b.action(route==='reload'?'reload':'step',route==='reload'?{}:{delta:route==='back'?-1:1},cx);
 assert.equal(publish(),established,route+' start retains title or committed hostname');
 b.loadState({epoch:before+1,loading:true},cx);b.setUrl('https://new.example/page');assert.equal(publish(),established,route+' URL arrival retains established label');
 b.setUrl('https://redirect.example/page');assert.equal(publish(),established,route+' redirect retains established label');
 b.loadState({epoch:before,loading:false,title:'Obsolete'},cx);assert.equal(title(),established);
 b.loadState({epoch:before+1,loading:false,title:targetTitle},cx);const committed=targetTitle||'redirect.example';assert.equal(title(),committed);
 b.loadState({epoch:before+2,loading:true},cx);b.setUrl('https://untitled.example/');assert.equal(publish(),committed);
 b.loadState({epoch:before+2,loading:false,title:''},cx);assert.equal(title(),'untitled.example','Only committed untitled page switches to hostname');
}
b.setUrl('about:blank');assert.equal(publish(),'Browser','Browser means genuinely empty');
// A title response requested before an address action shares its old epoch until
// the service announces a new loader. Intent and loading guards must reject it.
const proto=Object.getPrototypeOf(b);b.readTitle=proto.readTitle;b.url='https://old.example/';b.documentTitle='Keep me';b.pageLoading=false;b.titleFlight=null;b.loadEpoch=100;
let resolve;b.send=op=>op==='title'?new Promise(r=>resolve=r):Promise.resolve({});b.readTitle(true);b.action('navigate',{url:'https://next.example/'},cx);resolve({epoch:100,title:'Stale title'});await new Promise(r=>setImmediate(r));assert.equal(b.documentTitle,'Keep me');
console.log('PASS named/hostname-backed bookmark/address/link/back/forward/reload title continuity, redirects, committed untitled fallback, blank reset and stale title-read refusal');

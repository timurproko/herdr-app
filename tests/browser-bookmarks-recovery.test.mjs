import assert from 'node:assert/strict';
import {browserView} from './support/browser-view.mjs';
import {BookmarkBridge,BOOKMARK_PAGES} from '../src/plugins/browser/bookmark-bridge.js';
const values=new Map(),nativePanes=[{pane:'p',tab:'t',mod:'custom-browser',focused:true}],spaces=[{id:'s',active:true,tabs:[{id:'t',active:true}]}];
const jobs=[],ticks=[],commands=[];let now=1000,launches=0;
const cx={notify(){},stop_propagation(){},sleep:async()=>{},focus_handle:()=>({focus(){}}),spawn:fn=>{jobs.push(fn);},timer:{after:()=>({cancel(){}}),every:(ms,fn)=>ticks.push({ms,fn})}};
const {browser:b}=await browserView({checking:()=>false,panes:()=>nativePanes,spaces:()=>spaces,appHome:()=>'/private',
 shared:key=>key==='custom.plugins'?{browser:{enabled:true}}:values.get(key)??0,setShared:(key,value)=>values.set(key,value),
 exec:async()=>{launches++;return {code:1,stdout:JSON.stringify({failure:{version:1,code:'ACCESS_DENIED',step:'spawn'}})};}},cx);
b.bookmarkBridge.now=()=>now;
const sender=new BookmarkBridge({read:()=>values.get(BOOKMARK_PAGES),now:()=>now,send:command=>commands.push(command)});
const target={pane:'p',tab:'t',space:'s',generation:b.pluginGeneration,id:'saved'};
try{
 // Execute the actual startup task, not a manually published nonready record.
 await jobs.at(-1)(cx);assert.equal(launches,1);assert.equal(b.state,'error');assert.equal(b.ws,null);
 assert.equal(sender.page('p','t',target.generation)?.ready,false);assert.equal(sender.request(target),true,'Failed-start finally publishes a live nonready identity');
 b.state='ready';b.ws={close:async()=>{}};b.publishTitle();assert.equal(sender.page('p','t',target.generation)?.ready,true);
 b.state='error';await b.disconnect();assert.equal(sender.page('p','t',target.generation),null,'Production disconnect actually drops the connected identity');
 const lifecycle=ticks.find(tick=>tick.ms===500);assert.ok(lifecycle,'Use the registered safety callback, not a direct publisher call');
 lifecycle.fn(cx);assert.equal(sender.page('p','t',target.generation)?.ready,false);assert.equal(sender.request(target),true,'Safety lifecycle republishes the disconnected pane');
 now+=45001;assert.equal(sender.request(target),false,'The old lease really expires');lifecycle.fn(cx);assert.equal(sender.request(target),true,'The same registered lifecycle renews after expiry');
 const starts=[];b.bookmarks.read=async()=>({bookmarks:[{id:'saved',url:'https://saved.example/'}]});b.start=()=>starts.push(b.url);
 assert.equal(await b.navigateBookmark(commands.at(-1),cx),true);assert.deepEqual(starts,['https://saved.example/'],'The renewed command reaches the production go/address-start route once');
 nativePanes.length=0;now+=45001;lifecycle.fn(cx);assert.equal(sender.request(target),false,'A removed native pane cannot renew its lease');
}finally{await b.close();}
assert.equal(sender.request(target),false,'Retirement cannot leave an addressable identity');
console.log('PASS production failed-start/disconnect publication, registered 500ms expiry renewal, bookmark address route and native-pane retirement');

import assert from 'node:assert/strict';import {BookmarkBridge} from '../src/plugins/browser/bookmark-bridge.js';import {browserView} from './support/browser-view.mjs';
// Separate mod contexts: no shared sessionStorage. Only passive identity facts
// cross shared(); native command events carry IDs, never URLs or capabilities.
let records={},now=1000;const commands=[],options={read:()=>records,write:v=>records=v,now:()=>now};
const sender=new BookmarkBridge({...options,send:c=>commands.push(c)}),receiver=new BookmarkBridge(options);
const page={pane:'p',tab:'tab',space:'s',instance:'one',generation:0,ready:true};receiver.publish({...page,url:'https://private.example/',title:'Private title'});
assert.doesNotMatch(JSON.stringify(records),/url|title|private|token/i);assert.equal(sender.page('p','other',0),null);assert.equal(sender.page('p','tab',1),null);
const target={pane:'p',tab:'tab',space:'s',generation:0,id:'bookmark-id'};assert.equal(sender.request(target),true);assert.doesNotMatch(commands[0],/https|private|url/i);
const calls=[];assert.equal(receiver.consume(commands[0],{...page,active:true},id=>calls.push(id)),true);assert.equal(receiver.consume(commands[0],{...page,active:true},()=>assert.fail()),false);assert.equal(calls.length,1);
assert.equal(receiver.consume(commands[0],{...page,instance:'replacement',active:true},()=>assert.fail()),false);
sender.request(target);now+=3100;assert.equal(receiver.consume(commands.at(-1),{...page,active:true},()=>assert.fail()),false);now=1000;
sender.request(target);assert.equal(receiver.consume(commands.at(-1),{...page,active:false},()=>assert.fail()),false);
assert.equal(sender.request({...target,id:'../unsafe'}),false);now+=45001;assert.equal(sender.page('p','tab',0),null);assert.equal(sender.request(target),false);
receiver.publish({...page,instance:'new'});receiver.drop('p','one');assert.ok(sender.page('p','tab',0));receiver.drop('p','new');assert.equal(sender.page('p','tab',0),null);
const nativePanes=[{pane:'p',tab:'tab',mod:'custom-browser',focused:true}],spaces=[{id:'s',active:true,tabs:[{id:'tab',active:true}]}];
const {browser:b,cx}=await browserView({panes:()=>nativePanes,spaces:()=>spaces});b.bookmarkBridge=receiver;b.pane='p';b.ws={};b.titleToken='one';b.go=url=>calls.push(url);
b.bookmarks={read:async()=>({bookmarks:[{id:'bookmark-id',url:'https://example.com/'}]})};now=1000;receiver.publish(page);sender.request(target);const command=commands.at(-1);
assert.equal(await b.navigateBookmark(command,cx),true);assert.equal(calls.at(-1),'https://example.com/');assert.equal(await b.navigateBookmark(command,cx),false);
sender.request(target);let release;b.bookmarks.read=()=>new Promise(r=>release=r);const flight=b.navigateBookmark(commands.at(-1),cx);b.titleToken='replacement';release({bookmarks:[{id:'bookmark-id',url:'https://wrong.example/'}]});assert.equal(await flight,false);assert.notEqual(calls.at(-1),'https://wrong.example/');
b.titleToken='one';
for(const kind of ['deadline','space','intent']){now=1000;spaces[0].id='s';sender.request(target);let done;b.bookmarks.read=()=>new Promise(r=>done=r);const before=calls.length,job=b.navigateBookmark(commands.at(-1),cx);if(kind==='deadline')now=5000;if(kind==='space')spaces[0].id='other-space';if(kind==='intent')b.navigationIntent=(b.navigationIntent??0)+1;done({bookmarks:[{id:'bookmark-id',url:'https://stale.example/'}]});assert.equal(await job,false,kind+' retires pending private read');assert.equal(calls.length,before);}
now=1000;spaces[0].id='s';sender.request(target);spaces[0].tabs[0].active=false;assert.equal(await b.navigateBookmark(commands.at(-1),cx),false);
b.ws=null;b.closed=true;
console.log('PASS isolated-mod passive identity sharing, private ID-only native transport, expiry/dedup/instance/tab guards, private collection resolution and real Browser navigation');

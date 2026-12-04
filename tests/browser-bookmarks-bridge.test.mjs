import assert from 'node:assert/strict';import {BookmarkBridge} from '../src/plugins/browser/bookmark-bridge.js';import {browserView} from './support/browser-view.mjs';
const memory=new Map(),storage={getItem:k=>memory.get(k)??null,setItem:(k,v)=>memory.set(k,v),removeItem:k=>memory.delete(k)};let now=1000,wakes=0;const bridge=new BookmarkBridge(storage,{now:()=>now,wake:()=>wakes++});
const page={pane:'p',tab:'tab',instance:'one',generation:0,url:'https://example.com',title:'Example',ready:true};bridge.publish(page);assert.equal(bridge.page('p','tab',0).url,'https://example.com/');assert.equal(bridge.page('p','other',0),null);assert.equal(bridge.page('p','tab',1),null);
const target={pane:'p',tab:'tab',generation:0,url:'https://example.com/next'};assert.equal(bridge.request(target),true);assert.equal(bridge.request(target),false,'Pending click cannot accumulate duplicate action');assert.equal(wakes,1);const calls=[];
assert.equal(bridge.consume({...page,active:true},url=>{assert.equal(bridge.pending('p'),false,'Consumed before dispatch');calls.push(url);}),true);assert.equal(bridge.consume({...page,active:true},url=>calls.push(url)),false);assert.equal(calls.length,1);
bridge.request(target);assert.equal(bridge.consume({...page,instance:'replacement',active:true},()=>assert.fail()),false);assert.equal(bridge.pending('p'),false);
bridge.request(target);now+=3100;assert.equal(bridge.consume({...page,active:true},()=>assert.fail()),false);bridge.request(target);assert.equal(bridge.consume({...page,active:false},()=>assert.fail()),false);
assert.equal(bridge.request({...target,url:'https://user:pass@example.com/'}),false);now+=45001;assert.equal(bridge.page('p','tab',0),null);assert.equal(bridge.request(target),false);
bridge.publish({...page,instance:'new'});bridge.drop('p','one');assert.ok(bridge.page('p','tab',0),'Old view cannot delete replacement metadata');bridge.drop('p','new');assert.equal(bridge.page('p','tab',0),null);
// Exercise the real packaged Browser's yielded receipt consumer. No Browser is
// started: checking init is inert; the exact navigation action is intercepted.
const nativePanes=[{pane:'p',tab:'tab',mod:'custom-browser',focused:true}],spaces=[{id:'space',active:true,tabs:[{id:'tab',active:true}]}],jobs=[];
const {browser:b,cx}=await browserView({panes:()=>nativePanes,spaces:()=>spaces},{sleep:async()=>{},spawn:fn=>jobs.push(fn(cx))});
b.bookmarkBridge=bridge;b.pane='p';b.ws={};b.titleToken='one';b.go=url=>calls.push(url);now=1000;bridge.publish(page);bridge.request(target);
b.serviceBookmarks(cx);b.serviceBookmarks(cx);assert.equal(jobs.length,1);await Promise.all(jobs.splice(0));assert.equal(calls.length,2);b.serviceBookmarks(cx);assert.equal(jobs.length,0);
bridge.request(target);b.serviceBookmarks(cx);b.titleToken='replacement';await Promise.all(jobs.splice(0));assert.equal(calls.length,2,'Retired instance cannot send navigation');b.serviceBookmarks(cx);await Promise.all(jobs.splice(0));assert.equal(calls.length,2,'Replacement cannot adopt the original receipt');assert.equal(bridge.pending('p'),false);bridge.publish({...page,instance:'replacement'});bridge.request(target);b.serviceBookmarks(cx);await Promise.all(jobs.splice(0));assert.equal(calls.length,3,'A fresh explicit click can target the replacement');
bridge.request(target);b.serviceBookmarks(cx);spaces[0].tabs[0].active=false;await Promise.all(jobs.splice(0));assert.equal(calls.length,3,'Leaving target tab consumes without navigation');assert.equal(bridge.pending('p'),false);
b.ws=null;b.closed=true;
console.log('PASS session-only page metadata, exact pane/tab/generation/instance guards, bounded one-shot navigation, pre-dispatch retirement and real Browser yielded consumer');

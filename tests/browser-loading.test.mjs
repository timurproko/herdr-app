import assert from 'node:assert/strict';import fs from 'node:fs/promises';import path from 'node:path';import {createRequire} from 'node:module';import {EventEmitter} from 'node:events';import {browserView} from './support/browser-view.mjs';
const require=createRequire(import.meta.url),{BrowserService}=require('../src/services/browser/service.cjs');
const home=await fs.mkdtemp(path.join(path.resolve(process.env.BROWSER_TEST_OUTPUT||'.artifacts'),'browser-load-'));
class Cdp extends EventEmitter{calls=[];fault=false;async send(method,params,session){this.calls.push(method);if(method==='Target.createTarget')return {targetId:'owned'};if(method==='Target.attachToTarget')return {sessionId:'session'};if(method==='Page.getFrameTree')return {frameTree:{frame:{id:'main',loaderId:'blank'}}};if(method==='Page.navigate')return this.fault?{errorText:'net::ERR_FAILED'}:{loaderId:'next'};return {}}}
const cdp=new Cdp(),service=new BrowserService(home,cdp,{loadTimeout:30}),messages=[],socket={readyState:1,send:s=>messages.push(JSON.parse(s))};
try{
 await service.acquire(socket,{pane:'p'});const tab=socket.tab;const fire=(method,params)=>cdp.emit('event',{method,sessionId:tab.session,params});
 await service.operation(socket,'navigate',{url:'https://example.com'});assert.equal(tab.loading.loaderId,'next');const first=tab.loading;
 fire('Page.lifecycleEvent',{frameId:'child',loaderId:'next',name:'load'});assert.equal(tab.loading,first,'Subframe cannot finish main load');
 fire('Page.frameStoppedLoading',{frameId:'main'});assert.equal(tab.loading,first,'Unqualified stop cannot settle an unrelated loader');
 fire('Page.frameStartedNavigating',{frameId:'main',loaderId:'newer'});const newer=tab.loading;assert.notEqual(first,newer);
 fire('Page.lifecycleEvent',{frameId:'main',loaderId:'next',name:'load'});assert.equal(tab.loading,newer,'Old completion cannot stop the newer line');
 fire('Page.lifecycleEvent',{frameId:'main',loaderId:'newer',name:'load'});assert.equal(tab.loading,null);
 fire('Page.navigatedWithinDocument',{url:'https://example.com/#same',frameId:'main'});assert.equal(tab.loading,null,'Same-document changes are not pending network-idle work');
 await service.operation(socket,'reload',{});await new Promise(r=>setTimeout(r,60));assert.equal(tab.loading,null);assert.match(messages.at(-1).error,/timed out/);
 cdp.fault=true;await service.operation(socket,'navigate',{url:'https://example.com'});assert.equal(tab.loading,null);assert.match(messages.at(-1).error,/could not load/);
 assert.ok(cdp.calls.includes('Page.setLifecycleEventsEnabled'));assert.ok(!cdp.calls.some(c=>/^(Runtime|Network|DOM|Debugger)\.enable/.test(c)));
 const {browser:b}=await browserView();b.loadState({epoch:4,loading:true});b.loadState({epoch:3,loading:false});assert.equal(b.pageLoading,true);b.loadState({epoch:4,loading:false});assert.equal(b.pageLoading,false);await b.close();
 console.log('PASS loader-bound main-page loading, old/subframe events, same-document, bounded timeout, failure and no permanent Network domain');
}finally{await service.stop();await fs.rm(home,{recursive:true,force:true})}

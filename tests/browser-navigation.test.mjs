import assert from 'node:assert/strict';import fs from 'node:fs/promises';import path from 'node:path';import {createRequire} from 'node:module';import {EventEmitter} from 'node:events';import {browserView} from './support/browser-view.mjs';
const require=createRequire(import.meta.url),{BrowserService}=require('../src/services/browser/service.cjs'),fixture=JSON.parse(await fs.readFile(new URL('./fixtures/browser-navigation-events.json',import.meta.url)));
const sleep=ms=>new Promise(r=>setTimeout(r,ms));const home=await fs.mkdtemp(path.join(path.resolve(process.env.BROWSER_TEST_OUTPUT||'.artifacts'),'browser-navigation-'));
class Cdp extends EventEmitter{
 action=null;ready='complete';hold=false;finish=null;tab=null;
 fire(event){this.emit('event',{...event,sessionId:'s'})}
 async send(method){
  if(method==='Target.createTarget')return {targetId:'t'};if(method==='Target.attachToTarget')return {sessionId:'s'};
  if(this.action?.action.method===method){const action=this.action;this.action=null;for(const e of action.events)this.fire(e);return action.result;}
  if(method==='Runtime.evaluate'){if(this.hold)return new Promise(r=>this.finish=r);return {result:{value:{ready:this.ready,url:this.tab.loading?.url}}}}
  return {};
 }
}
const cdp=new Cdp(),service=new BrowserService(home,cdp,{loadTimeout:30}),{browser:b,cx}=await browserView(),messages=[],socket={readyState:1,send(raw){const m=JSON.parse(raw);messages.push(m);if(m.event==='loading')b.loadState(m,cx)}};
try{
 await service.acquire(socket,{pane:'p'});const tab=socket.tab;cdp.tab=tab;
 // These are whole real Edge sequences, including starts/stops, history API,
 // synthetic same-document loader IDs and unrelated late lifecycle events.
 for(const c of fixture.cases){
  Object.assign(tab,c.before);messages.length=0;cdp.action=c;
  if(c.action.method){const url=c.action.url??c.events.find(e=>e.method==='Page.frameStartedNavigating')?.params.url;await service.navigate(tab,c.action.method,c.action.args,url);}
  else{cdp.action=null;for(const e of c.events)cdp.fire(e);}
  await sleep(50);assert.equal(tab.loading,null,c.name);assert.equal(b.pageLoading,false,c.name+' ends the view loading state');assert.ok(!messages.some(m=>/timed out/.test(m.error??'')),c.name+' cancels the deadline');
  if(c.name!=='204 no document')assert.ok(!messages.some(m=>m.error),c.name+' has no false error');
 }
 const fire=(method,params)=>cdp.fire({method,params});Object.assign(tab,{mainFrame:'main',mainLoader:'doc0',url:'https://example.test/'});
 fire('Page.frameStartedNavigating',{frameId:'main',url:'https://example.test/new',loaderId:'doc1',navigationType:'differentDocument'});const first=tab.loading;
 fire('Page.navigatedWithinDocument',{frameId:'main',url:'https://example.test/#old',navigationType:'fragment'});fire('Page.frameStoppedLoading',{frameId:'main'});fire('Page.lifecycleEvent',{frameId:'main',loaderId:'doc0',name:'load'});assert.equal(tab.loading,first,'Old same-document/stop/load events cannot settle a new full navigation');
 fire('Page.navigatedWithinDocument',{frameId:'child',url:'https://example.test/#child',navigationType:'historyApi'});assert.equal(tab.url,'https://example.test/','Child history cannot replace main URL');
 fire('Page.frameNavigated',{frame:{id:'main',loaderId:'doc1',url:'https://example.test/new'}});fire('Page.navigatedWithinDocument',{frameId:'main',url:'https://example.test/new?spa',navigationType:'historyApi'});assert.equal(tab.loading,first,'SPA URL during a full load cannot prematurely settle its loader');assert.equal(tab.url,'https://example.test/new?spa');cdp.hold=true;fire('Page.frameStoppedLoading',{frameId:'main'});assert.ok(cdp.finish);
 fire('Page.frameStartedNavigating',{frameId:'main',url:'https://example.test/newer',loaderId:'doc2',navigationType:'differentDocument'});const newer=tab.loading,oldFinish=cdp.finish;fire('Page.frameNavigated',{frame:{id:'main',loaderId:'doc2',url:'https://example.test/newer'}});fire('Page.frameStoppedLoading',{frameId:'main'});fire('Page.frameStoppedLoading',{frameId:'main'});assert.equal(cdp.finish,oldFinish,'Repeated/newer stops retain one active read and only the latest demand');cdp.hold=false;cdp.ready='loading';oldFinish({result:{value:{ready:'complete',url:'https://example.test/new?spa'}}});await sleep(0);assert.equal(tab.loading,newer,'A delayed stop verification cannot settle a replaced epoch');
 fire('Page.frameStoppedLoading',{frameId:'main'});await sleep(0);assert.equal(tab.loading,newer,'Unqualified stop cannot settle an incomplete committed document');
 cdp.ready='complete';fire('Page.frameStoppedLoading',{frameId:'main'});await sleep(0);assert.equal(tab.loading,null,'A qualified stopped current complete document terminates without a lifecycle load');
 const pending=service.beginLoad(tab,null,{command:true,url:'https://example.test/newer#expected'});fire('Page.navigatedWithinDocument',{frameId:'main',url:'https://example.test/newer#old',navigationType:'fragment'});assert.equal(tab.loading,pending,'Old fragment URL cannot settle a newer same-document target');
 fire('Page.frameStartedNavigating',{frameId:'main',url:'https://example.test/newer#expected',loaderId:'same',navigationType:'sameDocument'});fire('Page.frameStartedLoading',{frameId:'main'});fire('Page.navigatedWithinDocument',{frameId:'main',url:'https://example.test/newer#expected',navigationType:'fragment'});fire('Page.frameStoppedLoading',{frameId:'main'});assert.equal(tab.loading,null);
 await sleep(50);assert.ok(!messages.some(m=>/timed out/.test(m.error??'')));
 console.log('PASS complete real full/hash/link/script/history/SPA/stop sequences, view completion and old terminal/URL/async epoch isolation');
}finally{cdp.finish?.({});await b.close();await service.stop();await fs.rm(home,{recursive:true,force:true})}

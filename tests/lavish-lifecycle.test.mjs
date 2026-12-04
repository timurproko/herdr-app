import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {EventEmitter} from 'node:events';
import fs from 'node:fs/promises';
import path from 'node:path';
const require=createRequire(import.meta.url),{BrowserService}=require('../src/services/browser/service.cjs');
const output=path.resolve(process.env.BROWSER_TEST_OUTPUT??'.artifacts');await fs.mkdir(output,{recursive:true});const root=await fs.mkdtemp(path.join(output,'lavish-lifecycle-'));
class Cdp extends EventEmitter{async send(name){if(name==='Target.createTarget')return {targetId:'target'};if(name==='Target.attachToTarget')return {sessionId:'session'};if(name==='Page.getFrameTree')return {frameTree:{frame:{id:'main',loaderId:'loader'}}};return {};}}
const calls=[],transport={async openPreview(home,owner,machine,url){calls.push({home,owner,machine,url});if(machine==='unsupported')throw Error('Unsupported SSH route');return {url:url.replace(':4387',':41414')};},async heartbeat(home,owner,remove){calls.push({home,owner,remove:remove===true,heartbeat:true});}};
const service=new BrowserService(root,new Cdp(),{previews:transport}),socket={readyState:1,send(){},close(){}};
const url='http://127.0.0.1:4387/session/0123456789abcdef';
try{
 await service.listen();await service.operation(socket,'acquire',{pane:'p',url,lavish:{url,machine:'ssh-a'}});const tab=service.tabs.get('p'),lease=tab.reviewLease;
 assert.equal(tab.url,url.replace(':4387',':41414'));assert.equal(tab.reviewRoute.machine,'ssh-a');assert.ok(lease.startsWith('lavish-'));
 await service.operation(socket,'sync',{enabled:true,panes:['p']});await new Promise(r=>setTimeout(r,1100));assert.ok(calls.some(c=>c.heartbeat&&c.owner===lease&&!c.remove),'hidden review renews its own lease, not status-bar ownership');
 await assert.rejects(service.operation(socket,'acquire',{pane:'p',url,lavish:{url,machine:'ssh-b'}}),/source changed/);
 await assert.rejects(service.operation({readyState:1,send(){},close(){}},'acquire',{pane:'bad',url,lavish:{url,machine:'unsupported'}}),/Unsupported SSH/);assert.equal(service.tabs.has('bad'),false,'no local fallback after a remote refusal');
 let restored=false,closed=false;tab.reviewInitialized=true;tab.review={async restore(){restored=true;}};tab.reviewSocket={close(){closed=true;}};
 service.event({sessionId:tab.session,method:'Page.frameNavigated',params:{frame:{id:'main',url:'https://example.com/',loaderId:'other'}}});await new Promise(r=>setTimeout(r,10));
 assert.equal(tab.review,null);assert.equal(tab.reviewRoute,null);assert.equal(restored,true);assert.equal(closed,true);assert.ok(calls.some(c=>c.heartbeat&&c.owner===lease&&c.remove));
 for(const privacy of [false,true]){
  const events=[],releaseSocket={readyState:1,send(text){events.push(JSON.parse(text));},close(){}};
  await service.operation(releaseSocket,'acquire',{pane:'release-'+privacy,url,lavish:{url,machine:'ssh-a'}});
  const retiring=releaseSocket.tab,releaseLease=retiring.reviewLease;events.length=0;
  await service.operation(releaseSocket,'resize',{width:200,height:100,quality:'high',generation:1});service.endLoad(retiring,retiring.loading);
  const now=Date.now();retiring.contentSamples=[now-80,now-40];service.observeContentMotion(retiring);await retiring.captureFlight;
  assert.equal(retiring.contentMotion,true);assert.ok(retiring.contentTimer,'Retire a review while autonomous capture is active');events.length=0;
  let captureAtRestore;retiring.review={async restore(){captureAtRestore={motion:retiring.contentMotion,timer:retiring.contentTimer};events.push('restored');}};retiring.reviewSocket={close(){events.push('observer-closed');}};
  service.privacyStop=privacy;await service.release(retiring);
  assert.deepEqual(captureAtRestore,{motion:false,timer:null},'Autonomous settle is cancelled before awaited review retirement');
  assert.equal(retiring.contentMotion,false);assert.equal(retiring.contentTimer,null);
  assert.equal(retiring.review,null);assert.equal(retiring.reviewSocket,null);assert.equal(retiring.reviewLease,null);
  assert.equal(releaseSocket.tab,null);assert.equal(service.tabs.has(retiring.pane),false);
  assert.ok(calls.some(c=>c.heartbeat&&c.owner===releaseLease&&c.remove),'Release removes the review-owned tunnel lease');
  assert.deepEqual(events,['observer-closed','restored',{event:'retired',privacy}],'Ordinary/privacy retirement revokes review resources before notifying the pane');
 }
 console.log('PASS review-owned hidden tunnel lease, source-qualified reuse, unsupported remote refusal, navigation revocation and ordinary/privacy style/resource retirement');
}finally{await service.stop();await fs.rm(root,{recursive:true,force:true});}

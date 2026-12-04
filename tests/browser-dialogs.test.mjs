import assert from 'node:assert/strict';import {createRequire} from 'node:module';import {EventEmitter} from 'node:events';
const require=createRequire(import.meta.url),{BrowserService}=require('../src/services/browser/service.cjs');
class Cdp extends EventEmitter{calls=[];async send(method,params,session){this.calls.push({method,params,session});return {}}}
const cdp=new Cdp(),service=new BrowserService('/unused',cdp),messages=[],tab={session:'s',target:'t',closed:false,socket:{readyState:1,send:raw=>messages.push(JSON.parse(raw))}};service.tabs.set('p',tab);
service.event({method:'Page.javascriptDialogOpening',sessionId:'s',params:{type:'alert',message:'untrusted page text'}});assert.deepEqual(cdp.calls.at(-1),{method:'Page.handleJavaScriptDialog',params:{accept:false},session:'s'});assert.match(messages.at(-1).text,/system browser/);assert.ok(!messages.at(-1).text.includes('untrusted'));
service.event({method:'Page.fileChooserOpened',sessionId:'s'});assert.match(messages.at(-1).text,/File selection/);
for(const method of ['Target.targetCreated','Target.targetInfoChanged']){service.event({method,params:{targetInfo:{targetId:'print',type:'other',url:'chrome://print/'}}});assert.deepEqual(cdp.calls.at(-1),{method:'Target.closeTarget',params:{targetId:'print'},session:undefined});}
const count=cdp.calls.length;service.event({method:'Page.javascriptDialogOpening',sessionId:'retired'});assert.equal(cdp.calls.length,count);service.event({method:'Target.targetCreated',params:{targetInfo:{targetId:'popup',openerId:'t',type:'page'}}});assert.equal(cdp.calls.at(-1).params.targetId,'popup');
console.log('PASS isolated streamed-dialog dismissal, chooser notice, print/popup closure, stale session and no reflected page text');

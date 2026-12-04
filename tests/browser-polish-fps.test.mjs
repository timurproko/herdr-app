import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {browserView} from './support/browser-view.mjs';
import {assertBrowserFpsFact,fpsSourceProof} from './support/browser-fps-contract.mjs';
assert.equal(fpsSourceProof(['--fps-unavailable']),true,'Keep the legacy native-proof flag usable');
assert.equal(fpsSourceProof(['--fps-source']),true);assert.equal(fpsSourceProof([]),false);
const source=fs.readFileSync(new URL('./features/browser-polish-native.mjs',import.meta.url),'utf8');
for(const call of ['assertBrowserFpsFact(active)','assertBrowserFpsFact(idle,{idle:true})','assertBrowserFpsFact(unavailable,{source:false})'])assert.ok(source.includes(call),'Native proof executes the tested active/idle/no-source contract');
assert.ok(!source.includes('Displayed frames per second unavailable: host provides no presentation feedback.'));
assert.ok(source.includes('this.fps.deliveryValue=()=>Number(c.slice(11))'),'Menu numeric-width probes override view delivery, never publication diagnostics');
const template=/put\(browserDir\+'main.js',`([\s\S]*?)`\);/.exec(source);assert.ok(template);
for(const identity of ['stable','new'])new vm.SourceTextModule(new Function('identity',`return \`${template[1]}\`;`)(identity));
const values=new Map(),{browser:b}=await browserView({panes:()=>[{pane:'p',tab:'t',mod:'custom-browser'}],
 shared:key=>key==='custom.plugins'?{browser:{enabled:true}}:values.get(key)??0,setShared:(key,value)=>values.set(key,value)});
try{
 b.pane='p';b.titleToken='instance';b.url='https://fixture.example/';b.ws={close:async()=>{}};b.preferences.showFps=()=>true;
 let now=1000;b.fps.reset(now);const delivery=b.fps.deliveryValue.bind(b.fps);b.fps.deliveryValue=()=>delivery(now);
 for(let n=1;n<=80;n++)b.fps.add(`published-${n}`,now+n);
 b.fps.deliver('current-one',now);now+=500;b.fps.deliver('current-two',now);b.publishFps();
 const fact=()=>values.get('custom.browser.fps').entries.p;
 assertBrowserFpsFact(fact());assert.equal(fact().rate,2,'Native contract accepts production post-coalescing delivery, not 80 publication events');assert.notEqual(fact().rate,b.fps.value(now));
 now+=2501;b.publishFps();assertBrowserFpsFact(fact(),{idle:true});
 b.url='about:blank';b.ws=null;b.publishFps();assertBrowserFpsFact(fact(),{source:false});
 assert.throws(()=>assertBrowserFpsFact({rate:null,text:'— fps',label:'No Browser frame source is available.'}),assert.AssertionError,'An available source must not use the superseded unavailable policy');
 assert.throws(()=>assertBrowserFpsFact({rate:0,text:'— fps',label:'Frames delivered to the view; on-screen rate may be lower.'},{idle:true}),assert.AssertionError);
}finally{await b.close();}
console.log('PASS native FPS proof aliases and production numeric delivery, 0.0 idle and genuinely missing-source contracts');

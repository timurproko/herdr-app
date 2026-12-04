import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const url='http://127.0.0.1:4387/session/0123456789abcdef';
const flush=()=>new Promise(resolve=>setImmediate(resolve));
async function fixture(){
 const values=new Map([['custom.plugins',{browser:{enabled:true},lavish:{enabled:true}}],['custom.lavish.generation',0]]),calls=[];
 const context=vm.createContext({console,Date,Map,window:{refresh(){}}});
 const host={shared:k=>values.get(k),setShared:(k,v)=>values.set(k,v),checking:()=>false,panes:()=>[{pane:'p',tab:'t',mod:'custom-browser'}],spaces:()=>[],run(){},notify(){}};
 const synthetic=x=>new vm.SyntheticModule(Object.keys(x),function(){for(const[k,v]of Object.entries(x))this.setExport(k,v);},{context});
 const state=new vm.SourceTextModule(fs.readFileSync(new URL('../src/plugins/lavish/state.js',import.meta.url),'utf8'),{context});await state.link(()=>{});await state.evaluate();
 const module=new vm.SourceTextModule(fs.readFileSync(new URL('../src/plugins/lavish/plugin.js',import.meta.url),'utf8'),{context});await module.link(n=>n==='./state.js'?state:synthetic(host));await module.evaluate();
 const plugin=module.namespace.default;let finish,style=false,failDetach=false;
 const owner={pane:'p',url,reviewURL:url,reviewRoute:{url,machine:null},reviewNonce:'instance',current:()=>true,ws:{},state:'ready',gen:0,loadEpoch:1,pageLoading:false,
  send(op){calls.push(op);if(op==='lavishAttach')return new Promise(resolve=>{finish=()=>{style=true;resolve({key:'0123456789abcdef'});};});if(op==='lavishDetach'){if(failDetach)return Promise.reject(Error('transport'));style=false;return Promise.resolve({});}throw Error(op);}};
 const cx={notify(){}},tick=()=>plugin.lifecycle['browser.tick']({owner,cx,enabled:values.get('custom.plugins').lavish.enabled});
 const enable=on=>{values.set('custom.plugins',{browser:{enabled:true},lavish:{enabled:on}});plugin.onEnabledChange(on);};
 tick();assert.deepEqual(calls,['lavishAttach']);
 return {values,calls,owner,state,tick,enable,finish:()=>finish(),style:()=>style,failDetach:on=>{failDetach=on;}};
}
for(const kind of ['disable','disable-reenable','full-editor']){
 const f=await fixture();
 if(kind==='full-editor')f.owner.reviewFullEditor=true;
 else{f.enable(false);if(kind==='disable-reenable')f.enable(true);}
 f.tick();f.finish();await flush();
 assert.equal(f.style(),false,kind+' restores the already-hidden chrome immediately');
 assert.equal(f.owner.reviewActive,false);assert.equal(f.owner.reviewFlight,false);
 assert.equal(f.state.namespace.reviewFor('p',f.values.get('custom.lavish.generation')),null,'superseded attach grants no native binding');
 assert.deepEqual(f.calls,['lavishAttach','lavishDetach']);
 for(let i=0;i<5;i++)f.tick();await flush();assert.equal(f.calls.filter(c=>c==='lavishDetach').length,1,'no repeated successful cleanup');
}
{
 const f=await fixture();f.enable(false);f.failDetach(true);f.finish();await flush();
 assert.equal(f.style(),true);assert.equal(f.owner.reviewActive,true,'full-editor recovery remains visible after a failed detach');assert.equal(f.owner.reviewNeedsDetach,true);
 assert.match(f.owner.reviewError,/restore/);f.failDetach(false);f.tick();await flush();assert.equal(f.style(),false);assert.equal(f.owner.reviewNeedsDetach,false);
}
for(const replacement of ['socket','epoch','generation']){
 const f=await fixture();f.enable(false);
 if(replacement==='socket')f.owner.ws={};else if(replacement==='epoch')f.owner.loadEpoch++;else f.owner.gen++;
 f.finish();await flush();assert.deepEqual(f.calls,['lavishAttach'],'never detach a replacement '+replacement);assert.equal(Boolean(f.owner.reviewActive),false);
}
{
 const f=await fixture();f.finish();await flush();assert.equal(f.style(),true);assert.equal(f.owner.reviewActive,true);assert.ok(f.state.namespace.reviewFor('p',0));
 f.enable(false);f.tick();await flush();assert.equal(f.style(),false,'ordinary post-attach disable still restores the same page');
}
console.log('PASS initial-attach disable/re-enable/full-editor races, failed-detach recovery, replacement isolation and normal disable');

import assert from 'node:assert/strict';
import {prefs,percentage,summaryHistory,summaryWindows,reportFresh,reportDisplayable,automaticCandidate,resetAvailability,windowKey} from '../src/plugins/usage/model.js';
import {loadMod} from '../tools/plugin-harness.mjs';

const entry={id:'claude:fixture',sourceId:'claude',sourceLabel:'Claude',account:{id:'fixture',organizationId:'org',email:'person@example.test'},checkedAt:1,
 report:{status:'available',windows:[{id:'weekly',label:'Weekly',usedPct:100},{id:'session',label:'Session',remainingPct:39}],claudeResets:{groups:[{typeId:'full',grantId:'secret-grant',left:1,usable:true,covers:['weekly']}]}}};
const pin=windowKey(entry.id,'weekly'),session=windowKey(entry.id,'session'),unknown=windowKey(entry.id,'unknown');
const p=prefs({pins:[pin,session,unknown]});
const history=summaryHistory([entry],p.pins);
assert.equal(history.length,2);assert.equal(percentage(history[0].window,true),0,'Zero is known');
assert.doesNotMatch(JSON.stringify(history),/secret-grant|actionRead|checkedAt|claudeResets|"report"/,'History cannot carry live report or spend authority');
for(const report of [null,{status:'error'},{status:'unavailable'},{status:'available',windows:[]},{status:'available',windows:[{id:'weekly',usedPct:null,remainingPct:NaN}]}]) {
 const reports=report?[{...entry,report}]:[];
 const next=summaryHistory(reports,p.pins,history);
 assert.deepEqual(next,history,'Only a finite numeric replacement changes history');
 const shown=summaryWindows(reports,p,Date.now(),{summaryHistory:next,error:'failed',loading:true,started:0});
 // The card's rows first; rows it does not list take the fixed order Session, Weekly, then the rest.
 const listed=report?.status==='available'&&report.windows.some(w=>w.id==='weekly');
 assert.deepEqual(shown.map(f=>f.key),listed?[pin,session,unknown]:[session,pin,unknown]);
 assert.deepEqual(shown.map(f=>f.available),[true,true,false]);assert.equal(percentage(shown.find(f=>f.key===pin).window,true),0);
 assert.equal(percentage(summaryWindows(reports,{...p,remaining:false},Date.now(),{summaryHistory:next}).find(f=>f.key===pin).window,false),100);
}
assert.deepEqual(summaryHistory([],[],history),[],'Unpinned values do not accumulate');
for(const malformed of [null,{},'bad',[null,{}, {key:pin,entry,window:{id:'other',usedPct:5}},{key:pin,entry,window:{id:'weekly',usedPct:'5'}}]])assert.deepEqual(summaryHistory([],p.pins,malformed),[]);
for(const changed of [{...entry,sourceId:'codex'},{...entry,account:{id:'other',organizationId:'org'}},{...entry,account:{id:'fixture',organizationId:'other'}}])assert.equal(summaryHistory([{...changed,report:{status:'error'}}],p.pins,history).length,0,'Identity contradictions retire incompatible history');
const migrated={...entry,id:'new-id',previousId:entry.id,report:{status:'available',windows:[]}};
assert.equal(summaryHistory([migrated],[windowKey(migrated.id,'weekly')],history)[0].window.usedPct,100,'Unambiguous legacy migration retains a missing window');
assert.equal(summaryHistory([migrated,{...migrated,id:'ambiguous'}],[windowKey(migrated.id,'weekly')],history).length,0);
assert.equal(reportFresh(entry),false);assert.equal(reportDisplayable(entry),false,'Dialog freshness remains strict');
assert.equal(automaticCandidate(history[0].entry,p),null);assert.equal(resetAvailability(history[0].entry,'full'),undefined);

// Real store, fake collection only; every cache write crosses a serialization
// boundary, as persisted shared state does. No files, credentials or apps used.
for(const machine of [null,'pc2']) {
 const state=new Map(),jobs=[];let wire=[],failure=false,hook=()=>{},reads=0,claims=0;
 const key=(on,part)=>`custom.usage.${on===null?'local':'remote:'+on}.${part}`;
 const host={shared:k=>state.get(k),setShared:(k,v)=>state.set(k,JSON.parse(JSON.stringify(v))),spaces:()=>[{active:true,machine}],machines:()=>[],window:()=>({active:true}),
  appHome:()=>'/fixture',readTextFile:async file=>/\/tokens(-[a-z]+)?\.cjs$/.test(String(file))?null:'synthetic worker',exec:async(_command,args)=>{
   const request=JSON.parse(args.at(-1));if(request.action){claims++;throw Error('Display history must never start actions');}
   reads++;hook();if(failure)throw Error('Synthetic transport failure');return {code:0,stdout:JSON.stringify({reports:wire})};
  }};
 const load=()=>loadMod({host,entry:'import * as store from "./plugins/usage/store.js"; export {store};'});
 let {store}=await load();
 const cx={spawn:fn=>jobs.push(fn),sleep:async()=>{},notify(){}};
 const collect=async(options={})=>{store.refresh(machine,cx,{force:true,...options});while(jobs.length)await jobs.shift()(cx);};
 const shown=()=>summaryWindows(store.cache(machine).reports,store.preferences(machine),Date.now(),store.cache(machine));
 // Rows are found by pin: their order follows the card rows, which these reads change.
 const row=k=>shown().find(f=>f.key===k);
 state.set(key(machine,'preferences'),p);
 state.set(key(machine,'cache'),{version:5,reports:[entry],at:1});
 assert.equal(row(pin).window.usedPct,100,'Old v5 reports seed history without migration');
 for(const scoped of [{},{reportId:entry.id},{reportId:entry.id,accountOnly:true}]) {
  wire=[entry];await collect();
  for(const next of [[],[{...entry,report:{status:'unavailable'}}],[{...entry,report:{status:'error',error:'Synthetic account refusal'}}],
   [{...entry,report:{status:'available',windows:[]}}],[{...entry,report:{status:'available',windows:[{id:'weekly',usedPct:null}]}}]]) {
   wire=next;await collect(scoped);assert.equal(row(pin).window.usedPct,100);assert.equal(row(session).window.remainingPct,39);assert.equal(row(unknown).available,false);
  }
  for(let i=0;i<2;i++){failure=true;await collect(scoped);assert.equal(row(pin).window.usedPct,100);}failure=false;
 }
 wire=[];await collect();assert.equal(store.cache(machine).reports.length,0,'Empty authoritative inventory remains empty, not stale live reports');
 const disk=JSON.stringify([...state]);state.clear();for(const [k,v] of JSON.parse(disk))state.set(k,v);
 ({store}=await load());const before=reads;
 assert.equal(row(pin).window.usedPct,100,'Independent module graph restores private history before collection');assert.equal(reads,before);
 assert.equal(store.cache(machine).reports.length,0);assert.equal(claims,0);
 assert.equal(store.cache(machine===null?'pc2':null).summaryHistory,undefined,'Another machine cannot borrow history');
 const sibling={...entry,id:'sibling',account:{id:'sibling',organizationId:'org'},report:{status:'available',windows:[{id:'weekly',usedPct:61}]}};
 store.updatePreferences(machine,{pins:[pin,windowKey(sibling.id,'weekly')]});wire=[sibling];await collect();
 assert.deepEqual([row(pin),row(windowKey(sibling.id,'weekly'))].map(f=>f.window.usedPct),[100,61],'Partial success updates only matching pins');assert.equal(shown()[0].key,windowKey(sibling.id,'weekly'),'A reported account ranks before one missing from the reports');
 wire=[{...entry,report:{status:'available',windows:[{id:'weekly',usedPct:17}]}}];await collect();assert.deepEqual(shown().map(f=>f.window.usedPct),[17,61]);
 hook=()=>state.set('custom.usage.generation',1);wire=[{...entry,report:{status:'available',windows:[{id:'weekly',usedPct:5}]}}];await collect();hook=()=>{};
 assert.equal(row(pin).window.usedPct,17,'Obsolete enable generation cannot overwrite history');
 store.updatePreferences(machine,{pins:[pin]});assert.equal(state.get(key(machine,'cache')).summaryHistory.length,1,'Pin edits prune stored history');
 store.updatePreferences(machine,{enabled:false});assert.equal(row(pin).window.usedPct,17,'Pausing checks retains values');
 assert.equal(claims,0);
}
console.log('PASS: pin-scoped numeric retention, empty/scoped/failing collections, identity isolation, saved-cache reconstruction and display-only authority');

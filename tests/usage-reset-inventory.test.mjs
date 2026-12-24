import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {loadMod} from '../tools/plugin-harness.mjs';
import {prefs,resetInventory,resetChoiceGroups,resetSelectionKey,automaticCandidate} from '../src/plugins/usage/model.js';
const bridge=createRequire(import.meta.url)('../src/plugins/usage/mod/bridge.cjs');
const claude=bridge.claudeReport({cedar_ember:{eligible:true,grants:[
 {id:'full',clears:['five_hour','seven_day'],resets_left:0},
 {id:'fable',clears:['seven_day_overage_included'],resets_left:2,paused:true},
]}},'max');
assert.equal(claude.claudeResets.available,0);assert.equal(claude.claudeResets.groups.length,0);
assert.deepEqual(claude.claudeResets.inventory.map(t=>t.label),['Full reset','Overage_included reset']);
const spent=await bridge.codexResetList({},async()=>({status:200,body:{credits:[{id:'spent',title:'Full reset',status:'used'}]}}));
assert.equal(spent.available,0);assert.deepEqual(spent.inventory,[{id:'full',label:'Full reset'}]);
assert.equal(await bridge.codexResetList({},async()=>({status:503})),null,'Failed inventory is unknown, not zero');
assert.equal((await bridge.codexResetList({},async()=>({status:200,body:{credits:[]}}))).available,0);
const cold=await bridge.collect({}, {home:'/synthetic-home',env:{},readJson:async file=>(file.endsWith('auth.json')&&file.includes('.codex'))?{tokens:{access_token:'synthetic',account_id:'cold-account'}}:null,readJsonc:async()=>null,
 requestJson:async url=>{assert.equal(url,bridge.ENDPOINTS.codex,'Known zero needs no extra list request');return {status:200,body:{rate_limit_reset_credits:{available_count:0,applicable_available_count:0}}};}});
assert.equal(resetChoiceGroups(cold.reports)[1].groups[0].options[0].label,'Full reset','Cold zero-credit Codex account has its supported choice');
assert.equal(bridge.claudeReport({cedar_ember:{eligible:false,grants:[]}},'team').claudeResets.available,0);
const entry={id:'codex:fixture',sourceId:'codex',account:{id:'fixture',email:'fixture@example.test'},report:{status:'available',resetCredits:{available:0,applicable:0},windows:[{id:'weekly',usedPct:100}],codexResets:spent}};
const consent=prefs({enabled:true,automaticReset:true,resetSelections:[resetSelectionKey(entry,'full')]});
const catalog=resetInventory([entry]);
for(const report of [entry,{...entry,report:{status:'error'}},{...entry,report:{status:'available',windows:[]}}]) {
 const group=resetChoiceGroups([report],catalog,consent.resetSelections)[1].groups[0];
 assert.equal(group.label,entry.account.email);assert.equal(group.options[0].key,consent.resetSelections[0]);
 assert.equal(automaticCandidate(report,consent),null);
}
assert.equal(resetChoiceGroups([],catalog)[1].groups[0].options[0].label,'Full reset','Unchecked choices survive missing grants too');
assert.equal(resetChoiceGroups([],[],consent.resetSelections)[1].groups[0].options[0].key,consent.resetSelections[0],'Legacy saved identity restores its row');
assert.equal(resetChoiceGroups([],[],['malformed','["codex","fixture",null,"garbage"]'])[1].groups.length,0);
const state=new Map([['custom.usage.local.preferences',consent]]),jobs=[];let reports=[entry],claims=0;
const host={shared:k=>state.get(k),setShared:(k,v)=>state.set(k,structuredClone(v)),checking:()=>false,
 spaces:()=>[{active:true,machine:null}],machines:()=>[],window:()=>({active:true}),appHome:()=>'/fixture',readTextFile:async file=>/\/tokens(-[a-z]+)?\.cjs$/.test(String(file))?null:'synthetic collector',notify(){},
 exec:async(_command,args)=>{const request=JSON.parse(args.at(-1));
  if(args[0].endsWith('reset-journal.cjs'))return {code:0,stdout:JSON.stringify({requestId:'fixture-request',observed:true,finished:true})};
  if(request.action){claims++;reports=[{...entry,report:{...entry.report,windows:[{id:'weekly',usedPct:5}]}}];return {code:0,stdout:'{"result":"reset"}'};}
  return {code:0,stdout:JSON.stringify({reports})};}};
const load=()=>loadMod({host,modules:{'space-color-state.js':{currentSpaceColor(){}}},entry:'export * from "./plugins/usage/store.js";'});
const cx={spawn:fn=>jobs.push(fn),sleep:async()=>{},notify(){}},drain=async()=>{while(jobs.length)await jobs.shift()(cx);};
let store=await load();store.refresh(null,cx,{force:true});await drain();
assert.equal(claims,0,'Depleted quota with zero credits submits no reset');
assert.deepEqual(Array.from(store.preferences(null).resetSelections),consent.resetSelections);
reports=[{...entry,report:{status:'error',error:'fixture'}}];store.refresh(null,cx,{force:true});await drain();
store=await load();let data=store.cache(null);
assert.equal(resetChoiceGroups(data.reports,data.resetInventory)[1].groups[0].options.length,1,'Private inventory survives store recreation and failed reading');
reports=[{...entry,report:{...entry.report,resetCredits:{available:1,applicable:1},codexResets:{available:1,groups:[{name:'Full reset',typeId:'full',covers:['weekly'],grantId:'next',left:1,usable:true}]}}}];
store.refresh(null,cx,{force:true});await drain();assert.equal(claims,1,'Positive authoritative availability resumes the unchanged selection');
assert.deepEqual(Array.from(store.preferences(null).resetSelections),consent.resetSelections);
console.log('PASS: exhausted/paused inventory, unknown reads, persistent checked/unchecked choices, zero attempts and automatic recovery');

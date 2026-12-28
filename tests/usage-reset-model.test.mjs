import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {prefs,resetTypes,resetChoiceGroups,resetChoiceLabel,resetSelectionKey,automaticCandidate} from '../src/plugins/usage/model.js';
const bridge=createRequire(import.meta.url)('../src/plugins/usage/mod/bridge.cjs');
assert.equal(prefs().automaticReset,false);assert.deepEqual(prefs().resetSelections,[]);
assert.equal(prefs({automaticReset:'true'}).automaticReset,false);
assert.deepEqual(prefs({resetSelections:['a','a',null,4]}).resetSelections,['a']);
const report=bridge.claudeReport({cedar_ember:{eligible:true,grants:[
 {id:'full',resets_left:1,clears:['five_hour','seven_day'],usable_now:true},
 {id:'model',label:'Fable',resets_left:1,clears:['seven_day_fable'],usable_now:true},
 {id:'unknown',label:'Fable',resets_left:1,clears:['five_hour'],gives_back_weekly:true,usable_now:true},
 {id:'unusable',resets_left:1,clears:['five_hour','seven_day'],usable_now:false},
]}});
const entry={id:'one',sourceId:'claude',account:{id:'account',organizationId:'org',email:'one@example.test'},report};
const types=resetTypes(entry);assert.equal(types.length,3);
assert.deepEqual(types[0].grants.map(g=>g.usable),[true,false]);
assert.deepEqual(types[1].grants[0].covers,['model:fable']);assert.deepEqual(types[2].grants[0].covers,[]);
assert.notEqual(resetSelectionKey(entry,'full'),resetSelectionKey({...entry,account:{...entry.account,organizationId:'other'}},'full'));
assert.notEqual(resetSelectionKey(entry,'full'),resetSelectionKey({...entry,account:{id:'other'}},'full'));
const codex=await bridge.codexResetList({},async()=>({status:200,body:{credits:[
 {id:'a',title:'Full reset',status:'available'},{id:'b',title:'Full reset',status:'available'},
 {id:'c',title:'Future reset',status:'available'},
]}}));
assert.equal(resetTypes({sourceId:'codex',account:{id:'codex'},report:{codexResets:codex}}).length,2);
assert.deepEqual(codex.groups[0].covers,['session','weekly']);assert.deepEqual(codex.groups[2].covers,[]);
assert.equal(resetChoiceGroups([entry])[0].groups[0].options.length,3);
const emptyProviders=[{id:'claude',label:'Claude',groups:[]},{id:'codex',label:'Codex',groups:[]}];
assert.deepEqual(resetChoiceGroups([]),emptyProviders);
assert.deepEqual(resetChoiceGroups([{...entry,report:{status:'error',lastSuccessful:report}}]),emptyProviders);
assert.deepEqual(resetChoiceGroups([entry])[1],emptyProviders[1]);
for(const [name,label] of [
 ['Full reset','Full reset'],['Limit reset','Limit reset'],['Fable reset','Fable reset'],
 ['Overage_included reset','Fable reset'],['overage_included_reset','Fable reset'],
 ['Included overage reset','Fable reset'],
 ['FUTURE_MODEL_reset','Future model reset'],['  new__TYPE  reset  ','New type reset'],
 ['', 'Reset'],[undefined,'Reset'],[null,'Reset'],['constructor','Constructor'],
])assert.equal(resetChoiceLabel(name),label);
const overageReport=bridge.claudeReport({cedar_ember:{eligible:true,grants:[
 {id:'overage',resets_left:1,clears:['seven_day_overage_included'],usable_now:true},
]}});
const overage={...entry,report:{...overageReport,windows:[{id:'model:overage_included',usedPct:99}]}};
const before=structuredClone(overage),rawType=resetTypes(overage)[0];
const [option]=resetChoiceGroups([overage])[0].groups[0].options;
assert.equal(option.label,'Fable reset');assert.equal(rawType.label,'Overage_included reset');
assert.equal(rawType.id,'["model:overage_included"]');
const savedKey='["claude","account","org","[\\"model:overage_included\\"]"]';
const saved=prefs({automaticReset:true,resetSelections:[savedKey]});
assert.equal(option.key,savedKey);assert.ok(saved.resetSelections.includes(option.key),'Existing consent remains selected');
assert.equal(option.key,resetSelectionKey(overage,rawType.id));assert.deepEqual(overage,before,'Formatting never mutates reports');
assert.deepEqual(rawType.grants[0].covers,['model:overage_included']);
assert.equal(automaticCandidate(overage,saved).type.id,rawType.id);
assert.equal(automaticCandidate(overage,prefs({automaticReset:true})),null,'Readable names confer no consent');
assert.equal(automaticCandidate(overage,prefs({automaticReset:true,resetSelections:[option.key]})).type.id,rawType.id);
// Reproduce the verified provider shape without changing its existing coverage mismatch.
const liveShape=bridge.claudeReport({limits:[{kind:'weekly_scoped',percent:99,scope:{model:{display_name:'Fable'}}}],
 cedar_ember:{eligible:true,grants:[{id:'fable',label:'Fable reset',resets_left:1,
  clears:['five_hour','seven_day_overage_included'],usable_now:true}]}});
const fable={...entry,report:liveShape},fableBefore=structuredClone(fable);
const fableType=resetTypes(fable)[0],fableOption=resetChoiceGroups([fable])[0].groups[0].options[0];
assert.equal(liveShape.windows[0].label,'Fable · Weekly');assert.equal(fableOption.label,'Fable reset');
assert.equal(fableType.id,'["model:overage_included","session"]');
assert.deepEqual(fableType.grants[0].covers,['model:overage_included','session']);
assert.equal(automaticCandidate(fable,prefs({automaticReset:true,resetSelections:[fableOption.key]})),null,
 'Matching display names do not infer coverage or authorize a previously inapplicable reset');
assert.deepEqual(fable,fableBefore);
assert.equal(types[0].id,'full');
assert.equal(types[2].id,'unknown:fable reset','Unknown consent identities stay raw and unchanged');
const unknown={...entry,sourceId:'codex',report:{status:'available',resetCredits:{applicable:1},windows:[{id:'weekly',usedPct:99}],
 codexResets:{groups:[{...codex.groups[2],name:'FUTURE_MODEL_reset'}]}}};
const unknownOption=resetChoiceGroups([unknown]).find(group=>group.id==='codex').groups[0].options[0];
assert.equal(unknownOption.label,'Future model reset');assert.equal(unknownOption.key,resetTypes(unknown)[0].key);
assert.equal(automaticCandidate(unknown,prefs({automaticReset:true,resetSelections:[unknownOption.key]})),null,'A humanized unknown type still has no applicability');
// The same Claude Full reset has appeared with different extra model limits.
const wide=['model:cowork','model:oauth_apps','model:overage_included','session','weekly'];
const narrow=wide.slice(2),oldIds=[wide,narrow].map(covers=>JSON.stringify(covers));
const oldKeys=oldIds.map(id=>resetSelectionKey(entry,id)),fullKey=resetSelectionKey(entry,'full');
const small={id:'small',resets_left:2,usable_now:true,clears:['five_hour','seven_day','seven_day_overage_included']};
const large={...small,id:'large',resets_left:1,clears:[...small.clears,'seven_day_cowork','seven_day_oauth_apps']};
const live=(...grants)=>({...entry,checkedAt:Date.now(),report:bridge.claudeReport({five_hour:{utilization:99},cedar_ember:{eligible:true,grants}})});
const both=live(large,small,small),full=both.report.claudeResets;
assert.deepEqual(full.groups.map(g=>[g.typeId,g.grantId,g.covers]),[['full','large',wide],['full','small',narrow]]);
assert.equal(full.available,3);
assert.deepEqual(resetTypes(both)[0].grants.map(g=>g.covers),[wide,narrow]);
const manual=live({...small,resets_left:1,ends_at:'2035-01-10T12:00:00Z'},{...large,ends_at:'2035-01-20T12:00:00Z'});
assert.deepEqual(manual.report.claudeResets.groups.map(g=>[g.grantId,g.left,g.endsAt]),[
 ['small',1,'2035-01-10T12:00:00.000Z'],['large',1,'2035-01-20T12:00:00.000Z']]);
const remembered=[{...entry,report:undefined,types:oldIds.map(id=>({id,label:'Full reset'}))}];
const row=(reports,keys=[])=>resetChoiceGroups(reports,remembered,keys)[0].groups[0].options;
assert.deepEqual(row([]),[{key:fullKey,label:'Full reset'}]);
const cached={...both,report:{...both.report,claudeResets:{available:3,inventory:remembered[0].types,
 groups:full.groups.map((g,i)=>({...g,typeId:oldIds[i]}))}}};
for(const [reading,count] of [[live(large),1],[live(small),2],[both,3],[cached,3],[live(),0]])
 assert.deepEqual(row([reading]),[{key:fullKey,label:'Full reset',trailing:`${count} available`}]);
const consentFor=resetSelections=>prefs({automaticReset:true,resetSelections});
for(const keys of [[],[oldKeys[0]],[oldKeys[1]],oldKeys]) {
 const migrated=consentFor(keys);
 assert.deepEqual(migrated.resetSelections,keys.length?[fullKey]:[]);
 assert.deepEqual(prefs(structuredClone(migrated)),migrated,'Saving other preferences preserves the old scopes');
 assert.deepEqual(row([both],keys),row([both]));
 if(keys.length)assert.deepEqual(resetChoiceGroups([],[],keys)[0].groups[0].options,row([]));
 for(const [i,grant] of [large,small].entries())
  assert.equal(Boolean(automaticCandidate(live(grant),migrated)),keys.includes(oldKeys[i]),'Migration cannot broaden a tick');
 assert.equal(automaticCandidate({...both,account:{...entry.account,organizationId:'other'}},migrated),null);
 assert.equal(automaticCandidate({...both,account:{...entry.account,id:'other'}},migrated),null);
 const off=prefs({...migrated,resetSelections:[]}),on=prefs({...off,resetSelections:[fullKey]});
 assert.equal(automaticCandidate(both,off),null);
 for(const grant of [large,small])assert.equal(automaticCandidate(live(grant),on).grant.grantId,grant.id);
}
// Equal coverage size and expiry: exact coverage sorts before grant ID.
const tied=(id,field)=>({...small,id,clears:[...small.clears,field],ends_at:'2035-01-10T12:00:00Z'});
const z=tied('z-cowork','seven_day_cowork'),a=tied('a-oauth','seven_day_oauth_apps');
const tiedKeys=['model:cowork','model:oauth_apps'].map(scope=>resetSelectionKey(entry,JSON.stringify([scope,...narrow])));
for(const reading of [live(a,z),live(z,a)])for(const keys of [tiedKeys,[fullKey]])
 assert.equal(automaticCandidate(reading,consentFor(keys)).grant.grantId,'z-cowork');
const cowork={...both,report:{...both.report,windows:[{id:'model:cowork',remainingPct:0}]}};
assert.equal(automaticCandidate(cowork,consentFor([fullKey])).grant.grantId,'large','Never combine grant coverage');
assert.equal(automaticCandidate(cowork,consentFor([oldKeys[1]])),null);
const otherKinds=live(large,{...small,id:'fable',clears:['five_hour','seven_day_overage_included']},
 {...small,id:'limited',clears:['five_hour']},{...small,id:'partial',gives_back_weekly:true},
 {...small,id:'unmapped',clears:[...small.clears,'unmapped']});
assert.deepEqual(resetTypes(otherKinds).map(t=>t.id),['full',fableType.id,'["session"]','unknown:overage_included reset','unknown:full reset']);
const unverified={key:resetSelectionKey(entry,'unknown:full reset'),label:'Unverified reset'};
assert.deepEqual(row([otherKinds]).at(-1),{...unverified,trailing:'0 available'});
assert.deepEqual(row([],[unverified.key]).at(-1),unverified);
assert.equal(automaticCandidate(otherKinds,consentFor([unverified.key])),null);
const unrelated=[resetSelectionKey({...entry,sourceId:'codex'},oldIds[0]),resetSelectionKey(entry,'["future","session","weekly"]'),
 resetSelectionKey(entry,'unknown:full reset'),fableOption.key,JSON.stringify([...JSON.parse(oldKeys[0]),null])];
assert.deepEqual(consentFor(unrelated).resetSelections,unrelated);
assert.equal(automaticCandidate(both,consentFor(unrelated)),null);
console.log('PASS: distinct Claude Full grants, remembered rows, exact saved scopes, fresh consent and separate reset kinds');

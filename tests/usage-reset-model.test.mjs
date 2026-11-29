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
assert.equal(types[0].id,'["session","weekly"]');
assert.equal(types[2].id,'unknown:fable reset','Unknown consent identities stay raw and unchanged');
const unknown={...entry,sourceId:'codex',report:{status:'available',resetCredits:{applicable:1},windows:[{id:'weekly',usedPct:99}],
 codexResets:{groups:[{...codex.groups[2],name:'FUTURE_MODEL_reset'}]}}};
const unknownOption=resetChoiceGroups([unknown]).find(group=>group.id==='codex').groups[0].options[0];
assert.equal(unknownOption.label,'Future model reset');assert.equal(unknownOption.key,resetTypes(unknown)[0].key);
assert.equal(automaticCandidate(unknown,prefs({automaticReset:true,resetSelections:[unknownOption.key]})),null,'A humanized unknown type still has no applicability');
console.log('PASS: reset metadata, exact-account consent, readable choice labels and unchanged reset authority');

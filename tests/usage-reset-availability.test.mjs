import assert from 'node:assert/strict';
import {resetAvailability,resetChoiceGroups,resetInventory,TTL} from '../src/plugins/usage/model.js';
const now=Date.now(),grant={typeId:'full',name:'Full reset',grantId:'one',left:1,usable:true,covers:['weekly']};
const entry={id:'fixture',sourceId:'codex',account:{id:'fixture'},checkedAt:now,report:{status:'available',resetCredits:{available:2,applicable:2},codexResets:{available:2,groups:[grant]}}};
const count=(patch={})=>resetAvailability({...entry,...patch},'full',now);
assert.equal(count(),1);
assert.equal(count({report:{...entry.report,codexResets:{available:2,groups:[grant,{...grant,grantId:'two'}]}}}),2);
assert.equal(count({report:{...entry.report,codexResets:{available:2,groups:[grant,grant]}}}),1,'Duplicate grant cannot inflate count');
for(const patch of [{left:0},{usable:false},{covers:[]},{endsAt:new Date(now-1).toISOString()},{cooldownUntil:new Date(now+10000).toISOString()}])
 assert.equal(count({report:{...entry.report,codexResets:{available:1,groups:[{...grant,...patch}]}}}),0);
for(const patch of [{checkedAt:now-TTL},{checkedAt:now+1},{resetPending:true},{report:{status:'error'}},{report:{status:'available'}},
 {report:{...entry.report,codexResets:{available:1,complete:false,groups:[grant]}}}])assert.equal(count(patch),undefined);
assert.equal(count({report:{...entry.report,codexResets:{available:0,groups:[]}}}),0);
assert.equal(count({report:{...entry.report,codexResets:{available:1,groups:[{...grant,left:undefined}]}}}),undefined);
const inventory=resetInventory([entry]);
for(const [list,text] of [[{available:0,groups:[]},'0 available'],[{available:1,groups:[grant]},'1 available'],[{available:2,groups:[grant,{...grant,grantId:'two'}]},'2 available'],[undefined,undefined]]) {
 const live={...entry,report:{...entry.report,codexResets:list}};
 const option=resetChoiceGroups([live],inventory,[],now)[1].groups[0].options[0];assert.equal(option.trailing,text);
}
const claude={...entry,sourceId:'claude',report:{status:'available',claudeResets:{available:2,groups:[{...grant,left:2}]}}};
assert.equal(resetAvailability(claude,'full',now),2);
console.log('PASS: availability counts, distinct grants, zero/unknown/stale, eligibility and exact row text');

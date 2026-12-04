import assert from 'node:assert/strict';
import {nodeRequirement} from '../src/plugins/node-requirement.js';
let result,seen;const definition=nodeRequirement({about:'Node on an explicit route.',probe:async cx=>{seen=cx;return result;}}),cx={machine:'captured'};
assert.equal(definition.id,'node');assert.equal(definition.versionTool,'node');assert.equal(definition.label,'Node.js');
for(const [value,status]of [[{missing:true},'missing'],[{code:0,stdout:'v18.0.0'},'missing'],[{code:0,stdout:'v20.0.0'},'ready'],[{code:0,stdout:'v24.21.0'},'ready'],[{code:0,stdout:'unknown'},'error'],[{code:1,stdout:''},'error']]){result=value;assert.equal((await definition.check(cx)).status,status);assert.equal(seen,cx);}
// Crew keeps its existing connection gate and formatter unchanged.
let calls=0;const original={status:'ready',detail:'existing version wording'};
const crew=nodeRequirement({about:'node on the core’s PATH; the crew tool is a Node program.',probe:async()=>{calls++;return result;},wrap:check=>cx=>cx.connected?check(cx):{status:'missing',detail:'Machine not connected.'},status:(value,options)=>{assert.equal(value,result);assert.equal(options.min,'20.0.0');return original;}});
assert.equal((await crew.check({connected:false})).status,'missing');assert.equal(calls,0);assert.equal(await crew.check({connected:true}),original);assert.equal(calls,1);
console.log('PASS shared Node identity/minimum/missing wording and preserved Crew route gate/version formatter');

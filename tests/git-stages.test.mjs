import assert from 'node:assert/strict';
import fs from 'node:fs';
import {rowHarness,t,words} from './support/git-row.mjs';
const {facts:f,panel}=await rowHarness();
const raw={number:7,state:'OPEN',headRefOid:'a',url:'https://github.com/owner/repo/pull/7'};
const table=[['build',['Build','Rework','Changes needed']],['review',['Review','Under review']],['approved',['Approved']],['ready',['Ready']]];
for(const [stage,names]of table)for(const name of names)for(const spelling of [name,name.toLowerCase(),name.toUpperCase()])for(const prefix of ['', '🤖 '])for(const whitespace of ['', ' \t'])for(const connection of [false,true]) {
  const assigned=whitespace+prefix+spelling+whitespace;
  const labels=[{name:assigned,color:'840479'}];
  const row=f.pullRow({...raw,labels:connection?{nodes:labels}:labels});
  assert.equal(row.stage,stage);assert.equal(row.labels[0].name,assigned);
  const caption={build:'Build',review:'Review',approved:'Approved',ready:'Ready'}[stage];
  assert.equal(f.stageLabels(row)[0].name,caption,'Stage captions come from the app, not the assigned label');
  assert.equal(f.stageLabels(row)[0].assignedName,assigned);
  assert.equal(words(panel.stageChip(t,row)).join(''),caption,'The rendered chip keeps its canonical capitalisation');
  const narrow=f.refreshPullFacts(row,{state:'OPEN',headRefOid:'b',checks:{state:'pending'},checkSummary:'pending'});
  assert.equal(narrow.stage,stage);assert.equal(narrow.labels,row.labels,'Narrow CI reads retain authoritative labels and stage');
  const retimed=f.retimePull({...row,createdAt:'2020-01-01T00:00:00Z'});
  assert.equal(retimed.stage,stage);
}
for(const labels of [null,undefined,[],{nodes:[]},[{name:'Not Approved'}],[{name:'🤖 Review extra'}],[{name:'rebuild-needed'}],[{name:'preview'}],[{name:'approved-later'}],[{name:' \t🤖  \n'}],[null,{}, {name:7}]])assert.equal(f.pullRow({...raw,labels}).stage,null);
const build=f.pullRow({...raw,labels:[{name:'🤖 Rework'}]});
assert.equal(f.pullRow({...raw,labels:[]}).stage,null,'Authoritative label removal clears stage');
assert.equal(f.pullRow({...raw,labels:[{name:'🤖 Approved'},{name:'Review'},{name:'Build'}]}).stage,'build');
assert.equal(f.pullRow({...raw,labels:[{name:'Approved'},{name:'Review'}]}).stage,'review');
for(const check of ['PENDING','SUCCESS','FAILURE'])assert.equal(f.pullRow({...raw,labels:[{name:'Approved'}],checkSummary:check,reviewDecision:'CHANGES_REQUESTED'}).stage,'approved');
assert.equal(f.pullRow({...raw,reviewDecision:'APPROVED'}).stage,null,'GitHub reviewDecision is not a managed stage');
for(const labels of [[],[{name:'Review'}],[{name:'Approved'}]])assert.notEqual(f.pullRow({...raw,labels}),build);
const mixed=f.pullRow({...raw,labels:[{name:'dependencies'},{name:'rebuild-needed'},{name:' 🤖 rEvIeW '},{name:'approved'},{name:'REVIEW'}]});
assert.equal(mixed.stage,'review');
assert.deepEqual(Array.from(f.stageLabels(mixed),label=>label.name),['Review'],'Only the winning managed stage is presented');
assert.deepEqual(Array.from(mixed.labels,label=>label.name),['dependencies','rebuild-needed',' 🤖 rEvIeW ','approved','REVIEW'],'Card filtering preserves authoritative raw labels');
assert.deepEqual(Array.from(f.stageLabels(f.pullRow({...raw,labels:[{name:'dependencies'},{name:'github_actions'}]}))),[],'Unmanaged-only assignments have no card labels');
panel.agentLinks={related:()=>({availability:'live',crew:{kind:'ship',round:1}})};
for(const round of [1,2,10,99])for(const name of ['build','Build','🤖 build',' \t🤖 BuIlD \n']) {
  panel.agentLinks.related=()=>({availability:'live',crew:{kind:'ship',round}});
  const row=f.pullRow({...raw,labels:[{name}]});
  assert.equal(words(panel.stageChip(t,row)).join(''),round===1?'Build':`Build ${round}`,'Label spelling never changes the current-round caption');
}
for(const name of table.flatMap(([,names])=>names))assert.ok(fs.readFileSync('README.md','utf8').includes(name),`Documented alias ${name}`);
assert.ok(f.pullListArgs('open').join(' ').includes('labels(first:100){nodes{name color}}'));
for(const stage of ['Build','Review','Approved','Ready'])for(const checkSummary of ['PENDING','SUCCESS','FAILURE'])for(const reviewDecision of ['APPROVED','CHANGES_REQUESTED',null]) {
  const row=f.pullRow({...raw,labels:[{name:stage,color:'a3be00'}],checkSummary,reviewDecision});
  assert.equal(row.stage,stage.toLowerCase(),'Only assigned labels determine the stage');
}
const assignments=[{name:'🤖 Rework',color:'111111'},{name:'build',color:'9a6700'},{name:'READY',color:'1a7f37'}];
for(const labels of [assignments,[...assignments].reverse()]) {
  const row=f.pullRow({...raw,labels});assert.equal(row.stage,'build');assert.equal(f.stageLabels(row)[0].color,'#9a6700');
}
for(const labels of [[{name:'Approved'},{name:'Ready'}],[{name:'Ready'},{name:'Approved'}]])assert.equal(f.pullRow({...raw,labels}).stage,'approved');
assert.equal(f.pullRow({...raw,labels:[{name:'Mergeable now',color:'1a7f37'}]}).stage,null,'An arbitrary rename is not inferred from colour');
console.log('PASS: case/whitespace/prefix-insensitive stages, canonical rendered captions, Build rounds, exact matching and raw label retention');

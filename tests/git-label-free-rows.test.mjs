import assert from 'node:assert/strict';
import {rowHarness,find,nodes,words,t} from './support/git-row.mjs';

// The real shared row with assigned stage aliases, ordinary labels and both
// GitHub review decisions: none of them may reach content, hover, accessibility
// or hidden measurement, and the bottom line keeps only tasks and checks.
const h=await rowHarness(),p=h.panel;
const LABELS=[{name:'review',color:'840479'},{name:'🤖 Approved',color:'7a9a01'},{name:'Ready',color:'1a7f37'},{name:'Build',color:'9a6700'},{name:'Changes needed'},{name:'dependencies',color:'0366d6'}];
const STAGE_TEXT=/^(?:Build(?: \d+)?|Review|Approved|Ready|Changes(?: requested)?|dependencies|review|🤖)$/;
let cases=0;
for(const zoom of [1,1.3])for(const width of [280,390,480])for(const mode of ['ordinary','pinned','held','coordinator','ghost'])for(const state of ['OPEN','CLOSED','DRAFT'])for(const review of ['APPROVED','CHANGES_REQUESTED',null]) {
  h.setZoom(zoom);
  p.context=mode==='coordinator'?'tasks:home':JSON.stringify(['/repo',null]);p.view=state==='CLOSED'?'closed':'open';
  const pr=h.facts.pullRow({number:201,title:'feat(git): label-free rows',url:'https://github.com/owner/repo/pull/201',state,isDraft:state==='DRAFT',
    body:'- [x] one\n- [ ] two',labels:LABELS,reviewDecision:review,statusCheckRollup:[{__typename:'CheckRun',name:'test',status:'COMPLETED',conclusion:'SUCCESS'}]});
  if(mode==='coordinator')Object.assign(pr,{key:'owner/repo#201',repo:'owner/repo'});
  const id=pr.key??pr.number,prefix=mode==='ghost'?'swap-':'';
  const rowContext=mode==='held'?{context:p.context,repository:{repo:p.repo}}:undefined;
  const build=()=>{
    if(mode==='pinned'){p.pulls[p.view]=[pr];p.agentPull=201;return p.renderPulls(t);}
    return p.pullRow(t,pr,mode==='ghost',rowContext);
  };
  const {tree,geometry}=h.settleChanged(build,width,zoom,mode==='pinned'?600:undefined),row=find(tree,`${prefix}pr-${id}`);
  assert.equal(geometry.get(row).height,74*zoom,'Row height is unchanged');
  for(const kind of ['stage','labels','review','label'])assert.equal(find(row,`${prefix}pr-${kind}-${id}`),undefined,`No ${kind} element`);
  assert.equal(find(row,`${prefix}pr-meta-${id}-right`),undefined,'No right-hand reservation');
  assert.equal(words(row).some(word=>STAGE_TEXT.test(word)),false,'No stage, label or verdict text, also in hidden probes');
  for(const node of nodes(row))for(const attr of ['tooltip','accessibility_label'])
    assert.doesNotMatch(String(node.attrs?.[attr]?.[0]??''),/Approved|Changes requested|Review|Ready|Build|dependencies|build agent|reviewer/,'No label semantics in hover or accessibility text');
  const meta=find(row,`${prefix}pr-meta-${id}`);
  assert.ok(find(meta,`${prefix}pr-tasks-${id}`),'Tasks stay');
  assert.ok(find(meta,`${prefix}pr-checks-${id}`),'Checks stay');
  cases++;
}
console.log(`PASS ${cases} label-free rows: stage aliases, ordinary labels and review decisions absent across ordinary/pinned/held/coordinator/ghost rows, Open/Closed/Draft, widths and 100/130% geometry; tasks and checks kept`);

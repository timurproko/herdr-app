import assert from 'node:assert/strict';
import {rowHarness,find,nodes,words,t} from './support/git-row.mjs';

const h=await rowHarness(),p=h.panel;
const unrelated=[{name:'dependencies',color:'0366d6'},{name:'github_actions',color:'000000'},
  {name:'repository-specific 🚀',color:'ffffff'},{name:'preview-not-review',color:'840479'}];
const roles=[['build','Build',['build','🤖 Rework','Changes needed']],['review','Review',['review','🤖 Under review']],
  ['approved','Approved',['approved','🤖 Approved']],['ready','Ready',['ready','🤖 Ready']]];
const owner={key:'builder',address:'builder',availability:'live',crew:{kind:'ship',round:2}};
p.agentLinks={related:()=>owner};
p.aggregate.stageTarget=()=>({terminal:'builder',task:'task',agent:owner});
const now=Date.parse('2026-11-20T14:00:00Z');
let cases=0;
function assertNoUnrelated(tree) {
  const content=[...words(tree),...nodes(tree).flatMap(node=>Object.values(node.attrs).flat().filter(value=>typeof value==='string'))].join('\n');
  for(const label of unrelated)assert.ok(!content.includes(label.name),`No visible, tooltip, accessibility or probe text for ${label.name}`);
  assert.ok(!nodes(tree).some(node=>/^(?:swap-)?pr-label-/.test(node.attrs.id?.[0]??'')),'No unmanaged pill elements, even in invisible probes');
}
for(const zoom of [1,1.3])for(const width of [280,390])for(const mode of ['ordinary','pinned','held','coordinator','ghost'])
for(const state of ['OPEN','DRAFT','CLOSED','MERGED'])for(const [role,caption,aliases] of roles)for(const alias of aliases) {
  h.setZoom(zoom);p.context=mode==='coordinator'?'tasks:home':JSON.stringify(['/repo',null]);
  p.view=['CLOSED','MERGED'].includes(state)?'closed':'open';
  const raw={number:66,title:'Workflow-only card',url:'https://github.com/owner/repo/pull/66',state:state==='DRAFT'?'OPEN':state,isDraft:state==='DRAFT',
    author:{login:'author'},createdAt:'2026-11-20T10:00:00Z',body:'- [x] first\n- [ ] second',reviewDecision:'APPROVED',
    statusCheckRollup:[{name:'CI',status:'COMPLETED',conclusion:'SUCCESS'}]};
  const pr=h.facts.pullRow({...raw,labels:[]},'owner',now);
  if(mode==='coordinator')Object.assign(pr,{key:'owner/repo#66',repo:'owner/repo'});
  const prefix=mode==='ghost'?'swap-':'',id=pr.key??pr.number;
  const rowContext=mode==='held'?{context:p.context,repository:{repo:p.repo}}:undefined;
  const build=()=>{
    if(mode==='pinned'){p.pulls[p.view]=[pr];p.agentPull=66;return p.renderPulls(t);}
    return p.pullRow(t,pr,mode==='ghost',rowContext);
  };
  const assignments=[...unrelated,{name:alias,color:'840479'}];
  const apply=labels=>{
    const next=h.facts.pullRow({...raw,labels},'owner',now);pr.labels=next.labels;pr.stage=next.stage;
    return h.settleChanged(build,width,zoom,mode==='pinned'?600:undefined);
  };
  // The same mounted IDs and mutable PR object exercise retained cache invalidation.
  const mixed=apply({nodes:assignments}),row=find(mixed.tree,`${prefix}pr-${id}`),stage=find(row,`${prefix}pr-stage-${id}`);
  assertNoUnrelated(mixed.tree);
  assert.equal(pr.stage,role);assert.equal(pr.labels.length,assignments.length,'All authoritative raw labels survive presentation');
  assert.deepEqual(Array.from(pr.labels,label=>label.name),assignments.map(label=>label.name));
  assert.ok(stage);assert.equal(words(stage).join(''),role==='build'?'Build 2':caption);
  assert.equal(stage.attrs.tooltip,undefined);assert.equal(stage.attrs.bg[0],t.raised);assert.equal(stage.attrs.px[0],6);
  assert.equal(Boolean(stage.attrs.on_click),mode!=='ghost','Existing stage actions remain; ghosts stay inert');
  assert.equal(mixed.geometry.get(row).height,74*zoom);
  const mixedFacts=['tasks','checks','review'].map(kind=>words(find(row,`${prefix}pr-${kind}-${id}`)).join(''));
  const stageShape=node=>JSON.stringify(node,(key,value)=>typeof value==='function'?'callback':value);
  const only=apply([{name:alias,color:'840479'}]);
  assert.equal(stageShape(find(only.tree,`${prefix}pr-stage-${id}`)),stageShape(stage),'Unrelated assignments cannot change stage caption, colour, geometry or action decoration');
  assert.deepEqual(['tasks','checks','review'].map(kind=>words(find(only.tree,`${prefix}pr-${kind}-${id}`)).join('')),mixedFacts);
  const stripped=apply(unrelated),without=find(stripped.tree,`${prefix}pr-${id}`);
  assertNoUnrelated(stripped.tree);
  for(const kind of ['stage','labels'])assert.equal(find(without,`${prefix}pr-${kind}-${id}`),undefined);
  assert.equal(find(without,`${prefix}pr-meta-${id}-right`),undefined,'Unmanaged-only labels reserve no right slot');
  assert.equal(stripped.geometry.get(without).height,74*zoom);
  assert.ok(find(without,`${prefix}pr-checks-${id}`),'Checks remain after stage removal');
  assert.ok(find(without,`${prefix}pr-tasks-${id}`),'Tasks remain after stage removal');
  assert.ok(find(without,`${prefix}pr-review-${id}`),'Separate review decisions are not label-filtered');
  const restored=apply(assignments);assertNoUnrelated(restored.tree);
  assert.equal(words(find(restored.tree,`${prefix}pr-stage-${id}`)).join(''),role==='build'?'Build 2':caption);
  cases++;
}
console.log(`PASS ${cases} workflow-only card cases: raw labels retained, mixed/unmanaged-only/cache transitions, all roles/aliases/states, ordinary/pinned/held/coordinator/ghost, 280/390px and 100/130%`);

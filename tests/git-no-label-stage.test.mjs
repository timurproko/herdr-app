import assert from 'node:assert/strict';
import {stageColor} from '../src/plugins/git/mod/label-colors.js';
import {rowHarness,find,nodes,words,t} from './support/git-row.mjs';

// Exercise the real shared row and its retained presentation/measurement caches.
const h=await rowHarness(),p=h.panel;
let live=true,round=1;
const owner=()=>live?{key:'builder',address:'builder',availability:'live',crew:{kind:'ship',round}}:null;
p.agentLinks={related:()=>owner()};
p.aggregate.target=()=>live?{terminal:'builder',task:'task'}:null;
p.aggregate.stageTarget=()=>live?{terminal:'builder',task:'task',agent:owner()}:null;
let cases=0;
for(const zoom of [1,1.3])for(const width of [280,390,480])for(const mode of ['ordinary','pinned','held','coordinator','ghost'])for(const state of ['OPEN','CLOSED','MERGED','DRAFT'])for(const agent of [false,true]) {
 h.setZoom(zoom);live=agent;round=7;
 p.context=mode==='coordinator'?'tasks:home':JSON.stringify(['/repo',null]);p.view=['CLOSED','MERGED'].includes(state)?'closed':'open';
 const pr=h.facts.pullRow({number:166,title:'fix(git): show stages only for managed labels',url:'https://github.com/owner/repo/pull/166',state:state==='DRAFT'?'OPEN':state,isDraft:state==='DRAFT',body:'- [ ] stage task',labels:[]});
 if(mode==='coordinator')Object.assign(pr,{key:'owner/repo#166',repo:'owner/repo'});
 const id=pr.key??pr.number,prefix=mode==='ghost'?'swap-':'';
 const rowContext=mode==='held'?{context:p.context,repository:{repo:p.repo}}:undefined;
 const build=()=>{
  if(mode==='pinned'){p.pulls[p.view]=[pr];p.agentPull=166;return p.renderPulls(t);}
  return p.pullRow(t,pr,mode==='ghost',rowContext);
 };
 // Same object and same mounted IDs: stage removal must invalidate cached facts
 // even when the native host sends no new size event for the metadata container.
 for(const labels of [[{name:'Build',color:'9a6700'}],null,[],[{name:'ordinary',color:'0969da'}],[{name:'Ready',color:'not-a-colour'}],[],[{name:'Review'}]]) {
  const facts=h.facts.pullRow({number:166,state:'OPEN',labels});pr.stage=facts.stage;pr.labels=facts.labels;
  const {tree,geometry}=h.settleChanged(build,width,zoom,mode==='pinned'?600:undefined),row=find(tree,`${prefix}pr-${id}`);
  const stage=find(row,`${prefix}pr-stage-${id}`),strip=find(row,`${prefix}pr-labels-${id}`),block=geometry.get(row);
  assert.equal(Boolean(stage),Boolean(pr.stage),'Only assigned managed labels create a chip');
  assert.equal(block.height,74*zoom);
  const robot=find(row,`${prefix}pr-agent-${id}`),wantsRobot=agent&&!pr.stage&&['OPEN','DRAFT'].includes(state);
  assert.equal(Boolean(robot),wantsRobot);assert.equal(Boolean(find(row,`${prefix}pr-agent-slot-${id}`)),wantsRobot);
  if(!pr.stage){
   assert.equal(words(row).some(word=>/^Build(?: \d+)?$|^Ready$|^Review$/.test(word)),false,'No invented round or stage text');
   for(const node of nodes(row))for(const attr of ['tooltip','accessibility_label'])assert.doesNotMatch(node.attrs?.[attr]?.[0]??'',/Open build agent|build agent unavailable|^Build(?: \d+)?$/,'No stale stage semantics');
   assert.equal(Boolean(strip),Boolean(pr.labels.length),'Empty labels have no trailing group or placeholder');
   if(strip){const box=geometry.get(strip);assert.ok(Math.abs(box.x+box.width-12*zoom-(block.x+block.width-13*zoom))<1e-6,'Ordinary-only pills keep the icon-axis edge');}
  } else {
   assert.equal(robot,undefined);assert.equal(stage.attrs.text_color[0],stageColor(t,pr.labels[0].color),'Missing/invalid managed colour retains the neutral fallback');
   const box=geometry.get(stage);assert.ok(Math.abs(box.x+box.width-(block.x+block.width-6.5*zoom))<1e-6,'Assigned stages retain their reduced gap');
   if(mode==='ghost')assert.equal(stage.attrs.on_click,undefined);
  }
  cases++;
 }
}
console.log(`PASS ${cases} label-only stage/cache transitions across states, live owners, held/pinned/coordinator/ghost rows, widths and 100/130% geometry`);

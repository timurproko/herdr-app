import assert from 'node:assert/strict';
import {rowHarness,find,t} from './support/git-row.mjs';
const near=(a,b,message)=>assert.ok(Math.abs(a-b)<1e-5,`${message}: ${a} != ${b}`),right=box=>box.x+box.width,centre=box=>box.x+box.width/2,no=()=>{};
const h=await rowHarness({modules:{'panel-kit.js':'src/ui/panel-kit.js'}}),p=h.panel;
for(const method of ['syncAgent','loadRelatedPull','syncWebhooks','syncChecksFallback','syncMotionPreference','scheduleDiscovery'])p[method]=no;
p.pullsDue=()=>false;p.agentLinks.refresh=no;p.notices={sync:no,presentation:no};p.enrollmentPicker={render:no,stop:no};p.enrollmentPresentation=no;p.headerHovered=true;p.sectionEntry=true;
let comparisons=0;
for(const width of [280,390,480])for(const zoom of [1,1.3])for(const mode of ['ordinary','coordinator','pinned','ghost'])for(const stage of ['Build','Review','Approved','Ready']) {
 h.setZoom(zoom);p.context=mode==='coordinator'?'tasks:home':JSON.stringify(['/repo',null]);p.foldedRepositories=new Set();p.view='open';
 const pr=h.facts.pullRow({number:1,title:'Stage gap',state:'OPEN',labels:[{name:'keep',color:'aabbcc'},{name:stage,color:'840479'}],headRefName:'feature'}),rows=[pr,{...pr,number:2}];
 if(mode==='coordinator')for(const row of rows)Object.assign(row,{repo:'owner/repo',key:`owner/repo#${row.number}`});
 p.pulls.open=rows;p.pulls.closed=[];p.agentPull=mode==='pinned'?1:null;p.agentResolved=JSON.stringify(h.place);p.commitRepository();
 p.aggregate={context:{scope:'home'},repositories:()=>['owner/repo'],rows:()=>rows,readNotice:no,counts:()=>({open:2,closed:0}),
  entries:new Map(rows.map(row=>[row.key,{pr:row,link:{repo:'owner/repo'}}])),currentContext:()=>({scope:'home'}),target:no};p.syncAggregate=()=>mode==='coordinator';
 p.pinMotion=mode==='ghost'?{current:{id:'gap',phase:'moving',snapshot:{rows,pinned:pr},cards:rows.map((row,i)=>({pr:row,from:i*76,to:(1-i)*76}))},active:no,resolve:no,settled:()=>true}:null;
 p.selectionOwner().commit(p.selectionInput());p.publishedEntryIdentity=p.captureInput().entryIdentity;
 const {tree,geometry}=h.settle(()=>p.render(h.cx),width,zoom,600),prefix=mode==='ghost'?'swap-':'',id=pr.key??pr.number;
 const block=find(tree,`${prefix}pr-${id}`),chip=find(block,`${prefix}pr-stage-${id}`);
 // Before this change the complete row gap was 1px row inset + 12px strip
 // padding = 13 logical pixels, independent of chip width or panel width.
 near(right(geometry.get(block))-right(geometry.get(chip)),6.5*zoom,'Stage-to-row-edge gap is exactly half the 13px baseline');
 near(geometry.get(chip).width,p.stageBoxWidth()*zoom,'One measured common chip width is retained');near(geometry.get(block).height,74*zoom,'Row height');
 for(const control of ['git-close','git-disclosure'])near(centre(geometry.get(find(tree,control))),(width-21)*zoom,'Header icon axis stays unchanged');
 const header=find(tree,'task-repo-header-owner/repo');if(header)near(centre(geometry.get(header.kids.at(-1))),(width-21)*zoom,'Repository chevron stays unchanged');
 comparisons++;
}
console.log(`PASS ${comparisons} full-panel stage gaps across ordinary/coordinator/pinned/ghost rows, normal widths and 100%/130% zoom; unchanged header axes and chip widths`);

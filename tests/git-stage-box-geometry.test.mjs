import assert from 'node:assert/strict';
import {rowHarness,find,nodes,t,rowGeometry} from './support/git-row.mjs';
const near=(a,b,m)=>assert.ok(Math.abs(a-b)<1e-5,`${m}: ${a} != ${b}`);
const h=await rowHarness(),{panel,facts}=h;let round=1;
const agent=()=>({key:'a',address:'t2',availability:'live',crew:{kind:'fix',round}});
panel.agentLinks.related=()=>agent();panel.aggregate.stagePresentation=()=>({agent:agent()});
const source={number:17,title:'Long title '.repeat(30),url:'https://github.com/owner/repo/pull/17',state:'OPEN',author:{login:'fixture'},createdAt:'2026-11-20T10:00:00Z'};
function measure(p,cx,zoom,width){const probe=p.stageBoxProbe();if(!probe)return;const node=nodes(probe).find(n=>String(n.attrs.id?.[0]).startsWith('pr-stage-box-measure-'));node.attrs.on_size_change[0]({width:width??rowGeometry(probe,700,zoom).get(node).width},cx);}
for(const zoom of [1,1.3])for(const coordinator of [false,true])for(const ghost of [false,true]){
 h.setZoom(zoom);panel.context=coordinator?'tasks:home':JSON.stringify(['/repo',null]);measure(panel,h.cx,zoom);
 const common=panel.stageBoxWidth();assert.ok(common>0&&common<100);assert.equal(panel.stageBoxProbe(),null);
 const prefix=ghost?'swap-':'';let widest=0;
 for(const [name,n]of [['Build',1],...Array.from({length:98},(_,i)=>['Build',i+2]),['Review',1],['Approved',1],['Ready',1]]){
  round=n;const pr=facts.pullRow({...source,labels:[{name,color:'840479'}]});if(coordinator)Object.assign(pr,{key:'owner/repo#17',repo:'owner/repo'});
  for(const width of [280,390,700]){
   const {tree,geometry}=h.settle(()=>panel.pullRow(t,pr,ghost),width,zoom),chip=find(tree,`${prefix}pr-stage-${pr.key??17}`),box=geometry.get(chip);
   near(box.width,common*zoom,'Fixed stage width never fills space');near(box.height,18*zoom,'Height');assert.equal(chip.attrs.px[0],6);
   const line=geometry.visibleTextLines.find(l=>l.ancestors.includes(chip));widest=Math.max(widest,line.naturalWidth/zoom);assert.ok(box.width+0.01>=line.naturalWidth+12*zoom);
   near(line.x+line.naturalWidth/2,box.x+box.width/2,'Centred');assert.equal(chip.attrs.tooltip,undefined);near(geometry.get(tree).height,74*zoom,'Row');
  }
 }
 near(common,widest+12,'Exactly widest finite caption plus padding');
 round=8888888888888888;const pr=facts.pullRow({...source,labels:[{name:'Build'}]});if(coordinator)Object.assign(pr,{key:'owner/repo#17',repo:'owner/repo'});
 let row=h.settle(()=>panel.pullRow(t,pr,ghost),700,zoom),chip=find(row.tree,`${prefix}pr-stage-${pr.key??17}`),text=chip.kids[0];
 near(row.geometry.get(chip).width,common*zoom,'Large round cannot widen stage');
 text.attrs.on_size_change[0](row.geometry.get(text),h.cx);
 row=h.settle(()=>panel.pullRow(t,pr,ghost),700,zoom);chip=find(row.tree,`${prefix}pr-stage-${pr.key??17}`);assert.equal(chip.attrs.tooltip[0],'Build 8888888888888888');
 const mixed={...pr,labels:[{name:'An unrelated label that must clip',color:'840479'},...pr.labels]};
 const mixedRow=h.settle(()=>panel.pullRow(t,mixed,ghost),180,zoom),mixedChip=find(mixedRow.tree,`${prefix}pr-stage-${mixed.key??17}`);assert.match(mixedChip.attrs.tooltip?.[0]??'',/Build 8888888888888888/,'A clipped-label summary cannot replace the full long-round hint');
 const verdict=facts.pullRow({...source,state:'CLOSED',reviewDecision:'CHANGES_REQUESTED',labels:[]});if(coordinator)Object.assign(verdict,{key:'owner/repo#17',repo:'owner/repo'});
 row=h.settle(()=>panel.pullRow(t,verdict,ghost),700,zoom);const v=find(row.tree,`${prefix}pr-review-${verdict.key??17}`),line=row.geometry.visibleTextLines.find(l=>l.ancestors.includes(v));near(row.geometry.get(v).width,line.naturalWidth+12*zoom,'Verdict owns only its natural width');assert.equal(line.text,'Changes');assert.equal(v.attrs.tooltip[0],'Changes requested');if(!ghost)assert.match(v.attrs.accessibility_label[0],/^Changes requested\./);near(panel.stageBoxWidth(),common,'Verdict cannot change stage width');
}
let reads=0,look={zoom:1,ui_font_family:'Narrow'};
const framed=await rowHarness({host:{settings:()=>{reads++;return look;}}}),p=framed.panel;
p.agentPresentation={settings:look};measure(p,framed.cx,1,60);const before=reads;
for(let i=0;i<60;i++){assert.equal(p.stageBoxWidth(),60);assert.equal(p.stageBoxProbe(),null);}assert.equal(reads,before,'No per-row native settings reads');
look={zoom:1,ui_font_family:'Wide'};p.agentPresentation={settings:look};assert.equal(p.stageBoxWidth(),0);const pending=p.stageBoxProbe(),node=nodes(pending).find(n=>String(n.attrs.id?.[0]).startsWith('pr-stage-box-measure-'));
measure(p,framed.cx,1,85);assert.equal(p.stageBoxWidth(),85,'Same zoom wider font gets a fresh native width');
look={zoom:1,ui_font_family:'Narrow'};p.agentPresentation=null;node.attrs.on_size_change[0]({width:200},framed.cx);assert.equal(p.stageBoxWidth(),60,'Retired font callback rejected; narrower font restores only exact-signature data');
console.log('PASS finite fixed stages, independent verdict, long-round tooltip, font/zoom identity and retained row geometry');

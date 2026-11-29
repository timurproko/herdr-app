import assert from 'node:assert/strict';
import fs from 'node:fs';
import {realUi} from './support/panel-kit.mjs';
import {rowHarness,element,svg,find,nodes,rowGeometry,t} from './support/git-row.mjs';
const source=fs.readFileSync(new URL('../src/ui/ui.js',import.meta.url),'utf8');
const near=(a,b,m)=>assert.ok(Math.abs(a-b)<1e-5,`${m}: ${a} != ${b}`),centre=b=>b.x+b.width/2,right=b=>b.x+b.width;
const uiFor=(inset,gap)=>realUi(element,source.replace('slot:24, inset:8, gap:4',`slot:24, inset:${inset}, gap:${gap}`));
const no=()=>{};
async function git(ui,zoom,coordinator){
 const h=await rowHarness({modules:{'ui.js':ui,'panel-kit.js':'src/ui/panel-kit.js','panel-pin.js':'src/ui/panel-pin.js',
  'panel-state.js':{changePanel:no,panelTab:()=>({tab:'tab'}),panelPinned:()=>false,togglePanelPin:no},
  'gpui-base':{h_flex:()=>element().flex(),v_flex:()=>element().flex().flex_col(),Popover:{},Input:{},Toggle:{new:id=>element().id(id)}}}}),p=h.panel;
 h.setZoom(zoom);p.context=coordinator?'tasks:home':JSON.stringify(['/repo',null]);p.headerHovered=true;p.sectionEntry=true;p.motionPreference={reduced:true};
 for(const method of ['syncAgent','loadRelatedPull','syncWebhooks','syncChecksFallback','syncMotionPreference','scheduleDiscovery'])p[method]=no;
 p.pullsDue=()=>false;p.agentLinks.refresh=no;p.notices={sync:no,presentation:no};p.enrollmentPresentation=no;p.enrollmentPicker={render:no,stop:no};
 const pr=h.facts.pullRow({number:17,title:'A PR',state:'OPEN',labels:[{name:'Build'}],author:{login:'fixture'}});
 if(coordinator)Object.assign(pr,{key:'owner/repo#17',repo:'owner/repo'});
 const rows=[pr,{...pr,number:18,...(coordinator?{key:'owner/repo#18'}:{})}];p.pulls.open=rows;p.pulls.closed=[];p.agentResolved=JSON.stringify(h.place);
 p.aggregate={context:{scope:'home',tasks:[]},currentContext:()=>({scope:'home',tasks:[]}),repositories:()=>['owner/repo'],rows:()=>rows,readNotice:no,
  counts:()=>({open:2,closed:0}),entries:new Map(rows.map(pr=>[pr.key,{pr,link:{repo:'owner/repo'}}])),target:no};
 p.syncAggregate=()=>coordinator;
 const {tree,geometry}=h.settle(()=>p.render(h.cx),320,zoom,600),edge=right(geometry.get(tree))-zoom,axis=edge-ui.trailingCentre()*zoom;
 const close=find(tree,'git-close'),bulk=find(tree,'git-disclosure'),pin=find(tree,'git-pin'),refresh=find(tree,'git-refresh');
 for(const control of [close,bulk]){assert.ok(control);near(centre(geometry.get(control)),axis,'Git header/strip centre');near(geometry.get(control).width,24*zoom,'Target retained');}
 near(centre(geometry.get(close))-centre(geometry.get(pin)),(24+ui.TRAILING.gap)*zoom,'Pin/Close spacing');
 near(centre(geometry.get(pin))-centre(geometry.get(refresh)),(24+ui.TRAILING.gap)*zoom,'Refresh/Pin spacing');
 const header=find(tree,coordinator?'task-repo-header-owner/repo':'repo-header-owner/repo')??nodes(tree).find(n=>String(n.attrs.id?.[0]).startsWith('task-repo-header-'));
 assert.ok(header,'Actual repository header mounted');near(centre(geometry.get(header.kids.at(-1))),axis,'Repository chevron centre');
 for(const pr of rows)near(right(geometry.get(find(tree,`pr-stage-${pr.key??pr.number}`))),axis,'Stage right edge equals icon centre');
 return axis;
}
for(const zoom of [1,1.3]){
 const baseline=uiFor(8,4),changed=uiFor(11,7);
 for(const ui of [baseline,changed]){
  const root=element().w_full().relative().h(40).child(ui.headerTools().child(ui.iconButton(t,{id:'x',icon:'x',label:'Close',onClick:no}))),g=rowGeometry(root,320,zoom);
  near(centre(g.get(find(root,'x'))),320*zoom-ui.trailingCentre()*zoom,'Shared header helper');
  for(const target of [24,28])near(ui.trailingInset(target)+target/2,ui.trailingCentre(),'Different hit targets share axis');
 }
 for(const coordinator of [false,true])near(await git(baseline,zoom,coordinator)-await git(changed,zoom,coordinator),3*zoom,'Only shared inset moves every Git consumer');
}
console.log('PASS complete Git header/tab/repository/stage rail, preserved targets, even tool spacing and shared-only inset/gap mutation at 100/130%');

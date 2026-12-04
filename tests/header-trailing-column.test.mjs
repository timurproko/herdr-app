import assert from 'node:assert/strict';
import fs from 'node:fs';
import {realUi} from './support/panel-kit.mjs';
import {loadMod} from '../tools/plugin-harness.mjs';
import {Popover} from './support/choice-menu.mjs';
import {spacesGeometryHarness} from './support/spaces-geometry.mjs';
import {rowHarness,element,svg,find,nodes,rowGeometry,t} from './support/git-row.mjs';
const source=fs.readFileSync(new URL('../src/ui/ui.js',import.meta.url),'utf8');
const near=(a,b,m)=>assert.ok(Math.abs(a-b)<1e-5,`${m}: ${a} != ${b}`),centre=b=>b.x+b.width/2,right=b=>b.x+b.width;
const uiFor=(inset,gap)=>realUi(element,source.replace('slot:24, inset:8, gap:4',`slot:24, inset:${inset}, gap:${gap}`));
const no=()=>{};
async function git(ui,zoom,coordinator){
 const h=await rowHarness({modules:{'ui.js':ui,'panel-kit.js':'src/ui/panel-kit.js','panel-pin.js':'src/ui/panel-pin.js',
  'panel-state.js':{changePanel:no,panelTab:()=>({tab:'tab'}),panelPinned:()=>false,togglePanelPin:no},
  'gpui-base':{h_flex:()=>element().flex(),v_flex:()=>element().flex().flex_col(),Popover,Input:{},Toggle:{new:id=>element().id(id)}}}}),p=h.panel;
 h.place.space='fixture-space';h.setZoom(zoom);p.context=coordinator?'tasks:home':JSON.stringify(['/repo',null]);p.headerHovered=true;p.sectionEntry=true;p.motionPreference={reduced:true};
 for(const method of ['syncAgent','loadRelatedPull','syncWebhooks','syncChecksFallback','syncMotionPreference','scheduleDiscovery'])p[method]=no;
 p.pullsDue=()=>false;p.agentLinks.refresh=no;p.notices={sync:no,presentation:no};p.enrollmentPresentation=no;p.enrollmentPicker={render:no,stop:no};
 const pr=h.facts.pullRow({number:17,title:'A PR',state:'OPEN',labels:[{name:'Build'}],author:{login:'fixture'}});
 if(coordinator)Object.assign(pr,{key:'owner/repo#17',repo:'owner/repo'});
 const rows=[pr,{...pr,number:18,...(coordinator?{key:'owner/repo#18'}:{})}];p.pulls.open=rows;p.pulls.closed=[];p.agentResolved=JSON.stringify(h.place);
 p.aggregate={context:{scope:'home',tasks:[]},currentContext:()=>({scope:'home',tasks:[]}),repositories:()=>['owner/repo'],rows:()=>rows,readNotice:no,
  counts:()=>({open:2,closed:0}),entries:new Map(rows.map(pr=>[pr.key,{pr,link:{repo:'owner/repo'}}])),target:no};
 p.syncAggregate=()=>coordinator;
 p.commitRepository();p.selectionOwner().commit(p.selectionInput());p.publishedEntryIdentity=p.captureInput().entryIdentity;
 const {tree,geometry}=h.settle(()=>p.render(h.cx),320,zoom,600),edge=right(geometry.get(tree))-zoom,axis=edge-ui.trailingCentre()*zoom;
 const close=find(tree,'git-close'),bulk=find(tree,'git-disclosure'),pin=find(tree,'git-pin'),refresh=find(tree,'git-refresh');
 for(const control of [close,bulk]){assert.ok(control);near(centre(geometry.get(control)),axis,'Git header/strip centre');near(geometry.get(control).width,(control===bulk?28:24)*zoom,'Existing heading-menu / inset-tool target retained');}
 near(centre(geometry.get(close))-centre(geometry.get(pin)),(24+ui.TRAILING.gap)*zoom,'Pin/Close spacing');
 near(centre(geometry.get(pin))-centre(geometry.get(refresh)),(24+ui.TRAILING.gap)*zoom,'Refresh/Pin spacing');
 const header=find(tree,coordinator?'task-repo-header-owner/repo':'repo-header-owner/repo')??nodes(tree).find(n=>String(n.attrs.id?.[0]).startsWith('task-repo-header-'));
 assert.ok(header,'Actual repository header mounted');near(centre(geometry.get(header.kids.at(-1))),axis,'Repository chevron centre');
 for(const pr of rows){const id=pr.key??pr.number,row=geometry.get(find(tree,`pr-${id}`)),stage=geometry.get(find(tree,`pr-stage-${id}`));near(right(row)-right(stage),(ui.trailingInset(ui.U.insetControl,7)+ui.TRAILING.slot/2)/2*zoom,'Stage alone derives half the former complete trailing gap');}
 if(ui.TRAILING.inset===8){const paint=geometry.get(find(tree,'git-disclosure-hover'));near(right(paint),right(geometry.get(header)),'Git options paint ends at repository row hover edge');near(paint.width,ui.ICON_HOVER.size*zoom,'Git uses universal paint size');}
 return axis;
}
async function otherSurfaces(ui,zoom,compact,folded){
 const width=compact?44:320,expected=(width-ui.trailingCentre())*zoom,positions={};
 const check=(tree,id,w=width,height=600,border=0)=>{const control=find(tree,id);assert.ok(control,`Mounted ${id}`);const g=rowGeometry(tree,w,zoom,height),axis=centre(g.get(control));near(axis,(w-border-ui.trailingCentre())*zoom,`${id} shared centre`);positions[id]=axis;return g;};
 // The collapsed rail centres its controls on the rail, independent of the trailing inset.
 const railCheck=(tree,id,height=600)=>{const control=find(tree,id);assert.ok(control,`Mounted ${id}`);const axis=centre(rowGeometry(tree,width,zoom,height).get(control));near(axis,width/2*zoom,`Compact ${id} centres on the rail`);positions[`rail:${id}`]=axis;};
 const spaces=await spacesGeometryHarness({ui,width,compact});spaces.panel.machines=[{name:'pc2',state:'connected'}];spaces.panel.folded=new Set();spaces.panel.rebuilt=()=>false;
 if(folded)spaces.panel.connectedFolds().add(spaces.panel.parentKey(spaces.panel.ordered()[0]));
 let tree=spaces.render();
 if(!compact){check(tree,'spaces-options');if(ui.TRAILING.inset===8){const g=rowGeometry(tree,width,zoom,600);near(right(g.get(find(tree,'spaces-options-hover'))),right(g.get(find(tree,'space-coordinator'))),'Spaces options paint ends at space row hover edge');}const g=check(tree,'space-fold-coordinator');near(centre(g.get(find(tree,'space-count-coordinator'))),expected-(24+ui.TRAILING.gap)*zoom,'Space count shares adjacent plus column');check(tree,'machine-fold-local');const m=rowGeometry(tree,width,zoom,600);near(centre(m.get(find(tree,'machine-add-local'))),expected-(24+ui.TRAILING.gap)*zoom,'Machine plus shares adjacent count column');
  for(const id of ['space-fold-coordinator','machine-fold-local']){
   const control=find(tree,id),hover=element();assert.equal(control.attrs.role[0],'button');assert.ok(control.attrs.on_click);find(control,`${id}-hover`).attrs.hover[0](hover);assert.equal(hover.attrs.bg[0],ui.subtleActionFill(t),'Spaces retains its separate shared inset hover');near(g.get(control).width,24*zoom,'Spaces control width unchanged');near(g.get(control).height,24*zoom,'Spaces control height unchanged');
  }
  let stops=0,notifies=0,saves=0;const clicks=[],cx={stop_propagation(){stops++;},notify(){notifies++;}};
  spaces.panel.drop=id=>clicks.push(id);spaces.panel.saveConnectedFolds=()=>saves++;
  const key=spaces.panel.parentKey(spaces.panel.ordered()[0]);
  find(tree,'space-coordinator').attrs.on_mouse_up[1]({},cx);assert.deepEqual(clicks,['coordinator'],'Space row retains its native selection/drop route');assert.equal(spaces.panel.connectedFolds().has(key),folded,'Row selection does not fold children');
  find(tree,'space-fold-coordinator').attrs.on_click[0]({},cx);assert.equal(spaces.panel.connectedFolds().has(key),!folded);assert.equal(saves,1);assert.equal(notifies,1);assert.equal(stops,2,'Separate fold stops propagation to row');assert.deepEqual(clicks,['coordinator'],'Chevron never selects the space');
 }
 else {const g=rowGeometry(tree,width,zoom,600),machine=find(tree,'machine-local'),rail=width/2*zoom;near(centre(g.get(machine)),rail,'Compact machine header centres on the rail');positions['rail:compactMachine']=centre(g.get(machine));near(centre(g.get(find(tree,'machine-new-local'))),rail,'Compact New space plus shares the machine/header rail axis');assert.equal(find(tree,'space-fold-coordinator'),undefined,'Compact does not fabricate disclosure');}
 const baseModules={'ui.js':ui,'gpui-kit':{View:class{},div:element,svg,image:element},'gpui-base':{h_flex:()=>element().flex(),v_flex:()=>element().flex().flex_col(),Popover,Input:{}},'program-icon.js':{programIcon:()=>element().size(16)},'directory.js':{paneDirectory:()=>({cwd:'/fixture',name:'fixture'}),spaceDirectory:()=>({name:'fixture'})}};
 const host={props:()=>({}),theme:()=>t,settings:()=>({zoom}),layout:()=>({id:'sidebar',size:{px:width}}),window:()=>({platform:'windows'}),home:()=>'/fixture',run:no,openOverlay:no,closeOverlay:no,spaces:()=>[{id:'s',name:'Fixture',named:true}],terminals:()=>[],panes:()=>[],focused:()=>null,shared:()=> 'grouped',setShared:no,setAgentOrder:no};
 const {Main:Agents}=await loadMod({mod:'custom-agents',host:{...host,agents:()=>['blocked','working','done','idle'].map((status,i)=>({address:'t'+i,space:'s',space_name:'Fixture',pane:'p'+i,title:'Agent',program:{key:'a1',name:'A1'},seq:i,status}))},globals:{localStorage:{getItem:()=>null,setItem:no,removeItem:no}},modules:{...baseModules,'main.js':'src/features/agents/main.js','sidebar-scroll.js':'src/ui/sidebar-scroll.js','plugins.js':{pluginWorkspaceLinks:()=>[],pluginMenuItems:()=>[]}},entry:'export {default as Main} from "./main.js";'});
 const agents=new Agents();agents.init({}, {focus_handle:()=>({focus:no}),timer:{every:no}});tree=agents.render({});if(folded&&!compact){const fold=nodes(tree).find(n=>String(n.attrs.id?.[0]).startsWith('agent-group-fold-'));agents.groupFolds.add(fold.attrs.id[0].slice('agent-group-fold-'.length));tree=agents.render({});}if(compact)railCheck(tree,'ag-sort');else check(tree,'ag-sort');
 const ag=rowGeometry(tree,width,zoom,600),panelBox=ag.get(tree),buttonBox=ag.get(find(tree,'ag-sort')),headingBox=ag.get(find(tree,'ag-header'));
 near(buttonBox.y-panelBox.y,right(panelBox)-right(buttonBox),'Agents hover box clear top gap equals its existing right inset');
 if(!compact&&ui.TRAILING.inset===8)near(right(ag.get(find(tree,'ag-sort-hover'))),(width-8)*zoom,'Agents options painted right edge equals group/agent row edge');
 near(headingBox.height,32*zoom,'Agents heading stays 32px');near(buttonBox.width,28*zoom,'Options width unchanged');near(buttonBox.height,28*zoom,'Options height unchanged');
 near(buttonBox.y+buttonBox.height/2,headingBox.y+headingBox.height/2,'Options and title remain centred in the unchanged header');
 assert.equal(tree.attrs.border_t[0],1,'Divider remains unchanged');
 if(!compact){const disclosure=nodes(tree).find(n=>String(n.attrs.id?.[0]).startsWith('agent-group-fold-'));assert.ok(disclosure);const g=check(tree,disclosure.attrs.id[0]),count=nodes(tree).find(n=>String(n.attrs.id?.[0]).startsWith('agent-count-'));near(centre(g.get(count)),expected-(24+ui.TRAILING.gap)*zoom,'Agent count shares adjacent control column');
  if(folded){const status=find(tree,'agent-group-status-sp-Fixture'),meta=find(tree,'agent-group-meta-sp-Fixture');assert.equal(status.kids.length,1,'Mixtures never add a second indicator');assert.equal(meta.kids.length,3);near(meta.attrs.gap[0],ui.TRAILING.gap,'Original trailing gap follows shared mutation');near(g.get(status).width,16*zoom,'Original single fixed status slot');near(centre(g.get(status)),centre(g.get(count))-((24+16)/2+ui.TRAILING.gap)*zoom,'Single indicator retains original column under shared-gap mutation');}
  const header=find(tree,disclosure.attrs.id[0].slice('agent-group-fold-'.length)),children=nodes(header);
  assert.equal(header.attrs.role[0],'button');assert.equal(header.attrs.tab_index[0],0);assert.match(header.attrs.accessibility_label[0],new RegExp(`${folded?'collapsed':'expanded'}$`));
  assert.deepEqual(children.filter(n=>n.attrs.on_click),[header]);assert.deepEqual(children.filter(n=>n.attrs.tab_index),[header]);
  const hover=element();header.attrs.hover[0](hover);assert.equal(hover.attrs.bg[0],t.hover,'Agents retains only its whole-row hover');
  for(const child of children.slice(1))for(const attr of ['hover','focus','active','pressed','on_click','on_key_down','on_mouse_down','tab_index','cursor_pointer'])assert.equal(child.attrs[attr],undefined,`Passive header child: ${attr}`);
 }
 for(const kind of ['shell','agent','start','file'])for(const split of [false,true]){
  const pane={pane:'p',tab:'tab',terminal:'t',title:'Title',...(kind==='start'?{mod:'custom-space-start'}:kind==='file'?{mod:'custom-files'}:{program:{name:'Agent',shell:kind==='shell',agent:kind==='agent'}})};
  const {Main:Pane}=await loadMod({mod:'custom-pane',host:{...host,props:()=>({pane:'p'}),panes:()=>[pane,...(split?[{...pane,pane:'other'}]:[])],spaces:()=>[{id:'s',tabs:[{id:'tab'}]}],hc:no},modules:{...baseModules,'main.js':'src/features/pane/main.js','file-icons.js':{fileIconAsset:()=> 'file'},'file-header.js':{fileHeader:()=> 'File',fileReloadPending:()=>false,requestFileReload:no},'close-space.js':{closeWithConfirmation:no},'shell-switch.js':{ShellSwitch:class{}}},entry:'export {default as Main} from "./main.js";'});
  const p=new Pane();p.hovered=true;tree=p.render({});const g=check(tree,'ph-x-p',width,32);for(const [i,id]of ['ph-z-p','ph-d-p','ph-r-p'].entries())near(centre(g.get(find(tree,id))),expected-(i+1)*(24+ui.TRAILING.gap)*zoom,'Pane adjacent tools');positions[`pane-${kind}-${split}`]=centre(g.get(find(tree,'ph-x-p')));
 }
 const {Main:Workspace}=await loadMod({mod:'custom-workspace-chrome',host:{...host,props:()=>({}),updates:()=>({app:{ready:false}})},modules:{...baseModules,'main.js':'src/features/workspace-chrome/main.js','settings-dialog.js':{openSettings:no},'sidebar-footer.js':{FOOTER_ITEMS:[],footerItems:()=>[],footerVisible:()=>false,moveFooter:no},'look.js':{enterCustom:no},'startup.js':{restoreFrames:no},'palette-startup.js':{initPalettePolicy:no},'plugins.js':{pluginEvent:no},'reorder.js':{reorder:()=>({}),groupedInsertion:no},'customization-updates.js':{initCustomizationUpdates:no,customizationUpdateAvailable:()=>false,observeCustomizationUpdates:no,invalidateCustomizationUpdates:no},'plugins-updates.js':{refreshPluginUpdates:no,pluginUpdateAvailable:()=>false}},entry:'export {default as Main} from "./main.js";'});
 tree=new Workspace().render({});if(compact)railCheck(tree,'sidebar-toggle',32);else check(tree,'sidebar-toggle',width,32);
 const {Main:Files}=await loadMod({mod:'custom-files',host:{...host,nextCommand:no},modules:{...baseModules,'main.js':'src/plugins/files/mod/main.js','panel-kit.js':'src/ui/panel-kit.js','sidebar-title.js':{sidebarTitle:element},'panel-pin.js':'src/ui/panel-pin.js','panel-state.js':{changePanel:no,panelTab:()=>null,panelPinned:()=>false,togglePanelPin:no},'location.js':{location:()=>({})},'preview-font.js':{previewFont:()=>({})},'plugins.js':{runPluginHook:no,sidebarPanelEnabled:()=>true},'delete-entry.js':{deleteEntry:no},'file-icons.js':{fileIconAsset:()=> 'file'},'file-header.js':Object.fromEntries(['fullFilePath','fileHeader','publishFileHeader','fileViewerRoute','beginFileViewerOpen','cancelFileViewerOpen','acknowledgeFileViewers','fileReloadStamp','finishFileReload'].map(k=>[k,no])),'gpui-base':{...baseModules['gpui-base'],Editor:{},EditorState:{},Toggle:{new:id=>element().id(id)}}},entry:'export {default as Main} from "./main.js";'});
 const files=new Files();files.sync=no;files.headerHovered=true;files.entries=new Map();files.root='/fixture';files.folders=new Set();files.marks={};tree=files.render({});const fg=check(tree,'files-close',320,600,1);near(centre(fg.get(find(tree,'files-close')))-centre(fg.get(find(tree,'files-pin'))),(24+ui.TRAILING.gap)*zoom,'Files Pin/Close spacing');near(centre(fg.get(find(tree,'files-pin')))-centre(fg.get(find(tree,'files-refresh'))),(24+ui.TRAILING.gap)*zoom,'Files Refresh/Pin spacing');
 const modal=ui.dialogHeader(t,'Modal',no);// The dialog close keeps even space above, below and right (10px), 4px inside the shared column.
 {const g=rowGeometry(modal,320,zoom,48),box=g.get(find(modal,'dialog-close'));near(320*zoom-right(box),10*zoom,'dialog-close right space');near(box.y,10*zoom,'dialog-close top space');}
 return positions;
}
for(const zoom of [1,1.3]){
 const baseline=uiFor(8,4),changed=uiFor(11,7);
 for(const ui of [baseline,changed]){
  const root=element().w_full().relative().h(40).child(ui.headerTools().child(ui.iconButton(t,{id:'x',icon:'x',label:'Close',onClick:no}))),g=rowGeometry(root,320,zoom);
  near(centre(g.get(find(root,'x'))),320*zoom-ui.trailingCentre()*zoom,'Shared header helper');
  for(const target of [24,28])near(ui.trailingInset(target)+target/2,ui.trailingCentre(),'Different hit targets share axis');
 }
 for(const coordinator of [false,true])near(await git(baseline,zoom,coordinator)-await git(changed,zoom,coordinator),3*zoom,'Only shared inset moves every Git consumer');
 for(const compact of [false,true])for(const folded of [false,true]){const a=await otherSurfaces(baseline,zoom,compact,folded),b=await otherSurfaces(changed,zoom,compact,folded);assert.deepEqual(Object.keys(a),Object.keys(b));for(const id of Object.keys(a))near(a[id]-b[id],id.startsWith('rail:')?0:3*zoom,id.startsWith('rail:')?`${id} stays on the rail centre, independent of the trailing inset`:`${id} follows only shared inset`);}
}
console.log('PASS complete Git/Files, Spaces/Agents, pane/workspace/modal header rails, preserved targets, even adjacent columns and shared-only inset/gap mutation at 100/130%, compact/expanded and folded/open');

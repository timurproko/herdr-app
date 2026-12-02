import assert from 'node:assert/strict';
import {loadMod} from '../tools/plugin-harness.mjs';
import {Popover} from './support/choice-menu.mjs';
import {spacesGeometryHarness} from './support/spaces-geometry.mjs';
import {element,svg,find,rowGeometry,t} from './support/git-row.mjs';
const no=()=>{},calls=[];
for(const zoom of [1,1.3])for(const width of [44,76,120])for(const selected of [true,false]) {
 const spaces=await spacesGeometryHarness({compact:true,width});spaces.panel.folded=new Set();
 const tree=spaces.render(),space=find(tree,'space-ordinary');
 const {Main}=await loadMod({mod:'custom-agents',host:{agents:()=>Array.from({length:12},(_,i)=>({address:`t${i}`,pane:`p${i}`,title:'Agent',status:'idle',seq:i,focused:selected})),
  terminals:()=>[],panes:()=>[],spaces:()=>[],focused:()=>null,theme:()=>t,settings:()=>({zoom}),shared:()=>null,props:()=>({}),layout:()=>({id:'sidebar',size:{px:width}}),window:()=>({platform:'windows'}),run:(...a)=>calls.push(a),setAgentOrder:no,setShared:no,openOverlay:no,closeOverlay:no},
  modules:{'main.js':'src/features/agents/main.js','ui.js':'src/ui/ui.js','gpui-kit':{View:class{},div:element,svg,image:element},
   'gpui-base':{h_flex:()=>element().flex(),v_flex:()=>element().flex().flex_col(),Popover,Input:{}},
   'program-icon.js':{programIcon:element},'directory.js':{paneDirectory:()=>({})},'plugins.js':{pluginWorkspaceLinks:()=>[],pluginMenuItems:()=>[]},
   'sidebar-scroll.js':'src/ui/sidebar-scroll.js'},entry:'export {default as Main} from "./main.js";'});
 const agents=new Main();agents.folded=new Set();agents.changed={};agents.pendingPins=[];agents.migratingPins=new Set();agents.track=no;
 const agentTree=agents.render({});
 const sg=rowGeometry(tree,width,zoom,600),ag=rowGeometry(agentTree,width,zoom,600);
 const button=ag.get(find(agentTree,'ag-sort')),header=ag.get(find(agentTree,'ag-header')),panel=ag.get(agentTree);
 // The fixture omits border_t from layout, matching native content-box event bounds.
 const top=button.y-panel.y,right=panel.x+panel.width-button.x-button.width;
 assert.ok(Math.abs(top-right)<1e-5,`Compact options clear top/right gaps match at ${width}px/${zoom}`);
 assert.equal(header.height,32*zoom);assert.equal(button.height,28*zoom);assert.equal(button.width,28*zoom);
 assert.equal(find(agentTree,'ag-header').attrs.mt[0],(width-28)/2-2,'Only header margin fills the existing gap deficit');
 for(const i of [0,9,11]) {
  const agent=find(agentTree,`ag-t${i}`);assert.ok(agent);
  const a=ag.get(agent),s=sg.get(space);
  for(const prop of ['x','width','height'])assert.equal(a[prop],s[prop],`Actual full-panel ${prop} matches at ${zoom}`);
  assert.deepEqual(agent.attrs.rounded,space.attrs.rounded);
  assert.equal(agent.attrs.self_center?.length,0,'Compact agent centres on the rail axis');assert.equal(space.attrs.self_center?.length,0,'Compact space centres on the rail axis');
  assert.equal(agent.attrs.mr,undefined,'No right-hand offset pushes rail items off centre');assert.equal(space.attrs.mr,undefined);
  // The concrete shared palette exercises itemHover's existing 94% selected /
  // 6% foreground blend; the selected idle fill itself must remain unchanged.
  const hovered=element();agent.attrs.hover[0](hovered);assert.equal(hovered.attrs.bg[0],selected?'#5e5e5e':t.hover,'Selected hover lightens the selection; ordinary hover retains the chrome token');
  if(selected){assert.equal(agent.attrs.bg[0],t.selected);assert.notEqual(hovered.attrs.bg[0],t.selected);}
  const before=calls.length;agent.attrs.on_click[0]();assert.equal(calls.length,before+1);assert.equal(calls.at(-1)[1].pane,`p${i}`);
 }
}
console.log('PASS compact options equal top/right gaps at 44/76/120px and 100/130%, unchanged agent/space highlights, 28px controls, 32px header, 1/2 digits and captured focus');

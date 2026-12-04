import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {realUi} from './support/panel-kit.mjs';
import {element,svg,find,rowGeometry,t} from './support/git-row.mjs';
const source=fs.readFileSync('src/features/tabs/main.js','utf8');
const uiSource=fs.readFileSync('src/ui/ui.js','utf8');
const layout=JSON.parse(fs.readFileSync('src/appearance/layouts/Custom.json','utf8'));
const no=()=>{},near=(a,b,message)=>assert.ok(Math.abs(a-b)<1e-5,`${message}: ${a} != ${b}`);
async function render({zoom=1,maximized=false,buttons=true,platform='windows',ui=realUi(element),code=source}={}){
 const calls=[],context=vm.createContext({console}),api={
  'gpui-kit':{View:class{},div:element,svg,image:element},'gpui-base':{h_flex:()=>element().flex(),Popup:{}},'./ui.js':ui,
  './host.js':{spaces:()=>[],panes:()=>[],shared:no,run:(...args)=>calls.push(args),openOverlay:no,theme:()=>t,window:()=>({platform,buttons,maximized,titlebar:'none'}),layout:()=>layout,settings:()=>({zoom})},
  './file-icons.js':{fileIconAsset:no},'./program-icon.js':{programIcon:no},'./directory.js':{tabDirectory:no},
  './profile-warm.js':{startProfileWarm:no},'./profile-launches.js':{startProfileLaunches:no},
  './tab-rename.js':{tabTitle:no,beginTabRename:no,cancelTabRename:no,saveTabRename:no,syncTabRename:no},'./rename-keys.js':{startRenameKeys:no},
  './close-space.js':{closeWithConfirmation:no},'./space-lifecycle.js':{startSpaceLifecycle:no,workTabs:()=>[]},
  './panel-state.js':{contextualPanel:()=>null,syncPanelState:no,panelAvailable:()=>true,panelTab:()=>({id:'tab'}),panelSnapshot:()=>({open:true}),changePanel:no},
  './plugins.js':{sidebarPanels:()=>['files','git']},'./space-creation.js':{startSpaceCreations:no},'./new-tab-menu.js':{default:class{}},
 };
 // Use the real drag controller and panel toggle, not lookalike controls.
 api['gpui-base'].Toggle={new:id=>element().id(id)};
 const cache=new Map(Object.entries(api).map(([name,value])=>[name,new vm.SyntheticModule(Object.keys(value),function(){for(const[k,v]of Object.entries(value))this.setExport(k,v);},{context})]));
 for(const [name,file]of [['./reorder.js','src/ui/reorder.js'],['./panel-toggle.js','src/ui/panel-toggle.js'],['./browser-title-model.js','src/ui/browser-title-model.js']])cache.set(name,new vm.SourceTextModule(fs.readFileSync(file,'utf8'),{context}));
 const main=new vm.SourceTextModule(code,{context});await main.link(name=>cache.get(name));await main.evaluate();
 const panel=new main.namespace.default(),tree=panel.render({});return {tree,calls,ui};
}
function geometry({tree,ui},width,zoom){
 const boxes=rowGeometry(tree,width,zoom,40),close=find(tree,'close-window'),right=b=>b.x+b.width;
 const ids=['panel-files','minimize','maximize','close-window'];
 for(const id of ids){const b=boxes.get(find(tree,id));near(b.width,28*zoom,`${id} hit width`);near(b.height,28*zoom,`${id} hit height`);}
 for(let i=1;i<ids.length;i++)near(boxes.get(find(tree,ids[i])).x-right(boxes.get(find(tree,ids[i-1]))),4*zoom,'Existing inter-control gap');
 near(width*zoom-right(boxes.get(close)),ui.trailingInset(28)*zoom,'Close hit inset');
 near(width*zoom-(boxes.get(close).x+boxes.get(close).width/2),ui.trailingCentre()*zoom,'Shared surface-relative icon axis');
 near(width*zoom-right(boxes.get(close.kids.find(node=>node.attrs.asset))),(ui.trailingInset(28)+6)*zoom,'Centred unchanged 16px glyph box');
 near(boxes.get(find(tree,'tab-scroll')).x,10*zoom,'Leading traffic-light/tab inset untouched');
 assert.ok(boxes.get(find(tree,'tab-scroll')).width>0,'Flexible draggable strip remains available');
}
for(const zoom of [1,1.3])for(const maximized of [false,true]){
 const fixture=await render({zoom,maximized});
 for(const width of [680,1280,1920])geometry(fixture,width,zoom);
 const stop={stop_propagation(){this.count++;},count:0};
 for(const [id,command]of [['minimize','window.minimize'],['maximize','window.maximize'],['close-window','window.close']]){
  const button=find(fixture.tree,id);button.mouse.left({click_count:2},stop);button.attrs.on_click[0]({},stop);assert.equal(fixture.calls.at(-1)[0],command);
 }
 assert.equal(stop.count,3,'Every window press stays out of native title-bar dragging');
 const maximize=find(fixture.tree,'maximize').kids.find(node=>node.attrs.asset);assert.equal(maximize.attrs.asset[0],`mods/custom-tabs/${maximized?'win-restore':'win-max'}.svg`);
 const changed=realUi(element,uiSource.replace('slot:24, inset:8, gap:4','slot:24, inset:11, gap:4'));
 geometry(await render({zoom,maximized,ui:changed}),1280,zoom);
 const old=await render({zoom,maximized,code:source.replace('.pr(trailingInset(U.control))','.pr(U.gutter)')});
 assert.throws(()=>geometry(old,1280,zoom),/Close hit inset/,'The original 12px gap fails the geometry oracle');
}
const mac=await render({platform:'macos',buttons:false});assert.equal(find(mac.tree,'close-window'),undefined,'Native traffic-light platforms gain no custom controls');
assert.equal(layout.titlebar,'none');
assert.equal(layout.children.find(n=>n.id==='work').children.find(n=>n.id==='tabs').window_drag,true,'Native drag ownership unchanged');
console.log('PASS window controls: shared right inset, 28px targets, 4px gaps, unchanged glyphs/actions/drag layout, 100/130%, windowed/maximized, three widths, shared-inset and original-gap mutations');

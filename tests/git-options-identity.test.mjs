// Native reproduction: coordinator captureInput omits cwd, event-time location
// includes it. Keep the real location adapter; constant-place mocks miss this.
import assert from 'node:assert/strict';
import {rowHarness,find,t} from './support/git-row.mjs';
import {RepositoryDisclosure} from '../src/shared/group-disclosure.js';
let cwd='/coordinator',space='coordinator',terminal='owner',generation=0,shown=true;
const h=await rowHarness({host:{
  spaces:()=>[{id:space,active:true,machine:null,tabs:[{id:'tab',active:true}]}],
  panes:()=>[{pane:'pane',tab:'tab',terminal,cwd,app:'shell'}],
  terminals:()=>[{address:terminal,state:'live',labels:{}}],
  focused:()=>({space,tab:'tab',terminal,pane:'pane',cwd}),machines:()=>[],home:()=>'/home/fixture',
  shared:key=>key==='custom.git.presentation-generation'?generation:null,
},modules:{
  'location.js':'src/plugins/git/mod/location.js',
  'directory.js':'src/ui/directory.js','terminal-labels.js':'src/integration/herdr/terminal-labels.js',
  'integration/agent-context/context.js':'src/integration/agent-context/context.js',
  'integration/agent-context/providers.js':'src/integration/agent-context/providers.js',
  'integration/agent-context/validation.js':'src/integration/agent-context/validation.js',
  'integration/agent-context/providers/a1.js':'src/integration/agent-context/providers/a1.js',
  'integration/agent-context/providers/claude-code.js':'src/integration/agent-context/providers/claude-code.js',
  'panel-state.js':{changePanel(){},panelSource:()=>null},
  'plugins.js':{sidebarPanelEnabled:()=>true,pluginPullContext:()=>null},
}});
const p=h.panel;p.shown=()=>shown;p.optionsFocus={};p.pullScope={value:'tasks',sync(){return false;}};
p.context='tasks:home';p.aggregate.context={scope:'home',parent:space,links:[]};
p.disclosureCold=()=>false;p.invalidateDisclosure=()=>{};
const data=new Map();p.foldedRepositories=new RepositoryDisclosure({getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)});
const frame=()=>p.captureInput(),paint=()=>h.render(()=>p.disclosureButton(t,frame()));
const open=()=>{find(paint(),'git-options-popup').attrs.on_open_change[0](true,h.cx);return paint();};
assert.equal(frame().place.cwd,null,'Real coordinator frame intentionally skips directory lookup');
assert.equal(JSON.parse(p.optionsKey())[2].cwd,null,'Live guards normalize the irrelevant coordinator directory');
assert.equal(p.optionsKey(frame()),p.optionsKey(),'Render and click use one coordinator identity');
let tree=open();assert.ok(find(tree,'git-options-menu'),'Native Popover opener is not refused');
cwd='/another-shell-directory';tree=paint();assert.ok(find(tree,'git-options-menu'),'Coordinator shell cwd is not menu scope');
find(tree,'git-options-disclosure').attrs.on_click[0]({},h.cx);assert.equal(p.foldedRepositories.collapsed,true);
assert.equal(p.gitOptions,null);

for(const change of [()=>{space='replacement';},()=>{terminal='replacement';},()=>{generation++;},()=>{p.view='closed';},()=>{p.pullScope.value='all';},()=>{shown=false;},()=>{p.context='tasks:replacement';}]){
  const prior={cwd,space,terminal,generation,view:p.view,scope:p.pullScope.value,shown,context:p.context};
  const stale=find(open(),'git-options-disclosure');assert.ok(stale);
  change();stale.attrs.on_click[0]({},h.cx);
  assert.equal(p.foldedRepositories.collapsed,true,'Retired menu choices still cannot mutate a new source');
  ({cwd,space,terminal,generation,shown}=prior);p.view=prior.view;p.pullScope.value=prior.scope;p.context=prior.context;
}
p.context=JSON.stringify([cwd,null]);assert.equal(frame().place.cwd,cwd,'Ordinary frame keeps cwd');
assert.equal(p.optionsKey(frame()),p.optionsKey());
const stale=find(open(),'git-options-disclosure');cwd='/different-repository';stale.attrs.on_click[0]({},h.cx);
assert.equal(p.foldedRepositories.collapsed,true,'Ordinary menus still reject a changed folder');
console.log('PASS real coordinator frame/live identity, native opener callback, cwd independence and retained source/tab/generation/scope/visibility guards');

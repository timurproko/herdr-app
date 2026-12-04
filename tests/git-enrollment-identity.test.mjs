// Real frame/live location adapter: constant-location mocks miss coordinator cwd rejection.
import assert from 'node:assert/strict';
import {rowHarness,find,nodes,t} from './support/git-row.mjs';
import {loadMod} from '../tools/plugin-harness.mjs';
import {choiceModules} from './support/choice-menu.mjs';
let cwd='/coordinator',space='coordinator',terminal='owner',generation=0,shown=true,enabled=true,revision=1,choices=['owner/repo'];
let heldSource=null;
const settings=[],context={scope:'home',parent:'coordinator',links:[],stale:false};
const h=await rowHarness({host:{
 spaces:()=>[{id:space,active:true,machine:null,tabs:[{id:'tab',active:true}]}],
 panes:()=>[{pane:'pane',tab:'tab',terminal,cwd,app:'shell'}],terminals:()=>[{address:terminal,state:'live',labels:{}}],
 focused:()=>({space,tab:'tab',terminal,pane:'pane',cwd}),machines:()=>[],home:()=>'/home/fixture',
 shared:key=>key==='custom.git.presentation-generation'?generation:null,
},modules:{
 'location.js':'src/plugins/git/mod/location.js','directory.js':'src/ui/directory.js','terminal-labels.js':'src/integration/herdr/terminal-labels.js',
 'integration/agent-context/context.js':'src/integration/agent-context/context.js',
 'integration/agent-context/providers.js':'src/integration/agent-context/providers.js',
 'integration/agent-context/validation.js':'src/integration/agent-context/validation.js',
 'integration/agent-context/providers/a1.js':'src/integration/agent-context/providers/a1.js',
 'integration/agent-context/providers/claude-code.js':'src/integration/agent-context/providers/claude-code.js',
 'panel-state.js':{changePanel(){},panelSource:()=>heldSource},'plugins.js':{sidebarPanelEnabled:()=>enabled,pluginPullContext:()=>null},
 'settings-dialog.js':{openSettings:props=>settings.push(props)},
}});
let menuFocus=0,triggerFocus=0;const deferred=[];h.cx.timer={after(ms,fn){assert.equal(ms,0);deferred.push(fn);}};
const flush=()=>{while(deferred.length)deferred.shift()();};
const p=h.panel;p.shown=()=>shown&&enabled;p.context='tasks:home';p.enrollmentFocus={focus(){menuFocus++;}};p.enrollmentTriggerFocus={focus(){triggerFocus++;}};
p.aggregate.context=context;p.aggregate.frameContext=()=>context;p.aggregate.repositories=()=>['owner/repo','owner/second'];
p.notices={presentation:()=>({choices,key:JSON.stringify([revision,choices])})};
const {EnrollmentPicker}=await loadMod({modules:{...choiceModules,'enrollment-picker.js':'src/plugins/git/mod/enrollment-picker.js'},entry:'export * from "./enrollment-picker.js";'});
let bindings;EnrollmentPicker.bindKeys({bind_keys:keys=>{bindings=keys;}});assert.deepEqual(Array.from(bindings,b=>b.keystroke),['enter','up','down','escape']);assert.ok(bindings.every(b=>b.context==='CustomGitEnrollment'));
p.enrollmentPicker=new EnrollmentPicker({focus:p.enrollmentFocus,triggerFocus:p.enrollmentTriggerFocus,current:()=>p.enrollmentPresentation(),onChoose:repository=>settings.push({section:'plugins',plugin:'git',pluginSection:'repository',pluginSearch:repository})});
const paint=()=>h.render(()=>p.enrollmentPicker.render(t,p.enrollmentPresentation(p.captureInput())));
const open=()=>{const tree=paint();find(tree,'git-enrollment').attrs.on_key_down[0]({key:'enter'},h.cx);return paint();};
const choose=tree=>find(tree,'git-enrollment-choice-0').attrs.on_click[0]({},h.cx);
assert.equal(p.captureInput().place.cwd,null,'Real coordinator frame intentionally skips directory lookup');
assert.equal(p.enrollmentPresentation(p.captureInput()).key,p.enrollmentPresentation().key,'Render and event identities agree');
let tree=open();assert.ok(find(tree,'git-enrollment-choice-0'),'Full-row Enter opens even one choice');
assert.equal(find(tree,'git-enrollment').attrs.track_focus[0],p.enrollmentTriggerFocus);
assert.equal(find(tree,'git-enrollment').mouse.left,undefined,'Native Popover owns the full-row left press');
assert.equal(menuFocus,0,'Keyboard opening waits for mounted native menu content');flush();assert.equal(menuFocus,0);
const mountedMenu=find(tree,'git-enrollment-popup').attrs.content[0].kids[0];mountedMenu.attrs.on_size_change[0]({},h.cx);assert.equal(menuFocus,1,'First native layout requests mounted content focus');mountedMenu.attrs.on_size_change[0]({},h.cx);assert.equal(menuFocus,1,'Repeated layout cannot start a focus loop');
cwd='/irrelevant-shell-change';tree=paint();choose(tree);
assert.deepEqual(settings.at(-1),{section:'plugins',plugin:'git',pluginSection:'repository',pluginSearch:'owner/repo'});
for(const key of ['space',' ']){tree=paint();find(tree,'git-enrollment').attrs.on_key_down[0]({key},h.cx);assert.ok(find(paint(),'git-enrollment-choice-0'));p.enrollmentPicker.stop();}
for(const change of [()=>{space='replacement';},()=>{terminal='replacement';},()=>{generation++;},()=>{p.view='closed';},()=>{shown=false;},()=>{enabled=false;},()=>{context.scope='replacement';},()=>{context.stale=true;},()=>{revision++;},()=>{choices=[];}] ){
 const prior={space,terminal,generation,view:p.view,shown,enabled,scope:context.scope,stale:context.stale,revision,choices};
 tree=open();const stale=find(tree,'git-enrollment-choice-0'),at=settings.length;assert.ok(stale);
 change();stale.attrs.on_click[0]({},h.cx);assert.equal(settings.length,at,'Retired captured coordinator cannot navigate');
 ({space,terminal,generation,shown,enabled,revision,choices}=prior);p.view=prior.view;context.scope=prior.scope;context.stale=prior.stale;
}
tree=open();flush();const beforeRestore=triggerFocus;find(tree,'git-enrollment-popup').attrs.content[0].kids[0].attrs.on_key_down[0]({key:'escape'},h.cx);flush();assert.equal(triggerFocus,beforeRestore+1,'Escape returns keyboard focus on one native turn');
choices=['owner/repo','owner/second'];tree=open();
const nativeMenu=find(tree,'git-enrollment-popup').attrs.content[0].kids[0];assert.equal(nativeMenu.attrs.key_context[0],'CustomGitEnrollment');
nativeMenu.actions['custom-changes.enrollment.next']({},h.cx);assert.equal(p.enrollmentPicker.index,1,'Native Down action reaches the same index owner');
nativeMenu.actions['custom-changes.enrollment.choose']({},h.cx);assert.equal(settings.at(-1).pluginSearch,'owner/second');
const consumed=settings.length;nativeMenu.actions['custom-changes.enrollment.choose']({},h.cx);assert.equal(settings.length,consumed,'Native action callbacks are single-use too');
// Ordinary row uses the same native location adapter but must still guard its cwd.
p.context=JSON.stringify([cwd,null]);p.repo={name:'Owner/Repo'};choices=['owner/repo'];
const ordinary=()=>h.render(()=>p.liveCIInfo(t,'repository'));
for(const key of ['enter','space',' ']){const row=find(ordinary(),'git-live-ci-title'),at=settings.length;assert.equal(row.attrs.tab_index[0],0);row.attrs.on_key_down[0]({key},h.cx);assert.equal(settings.length,at+1);assert.equal(settings.at(-1).pluginSearch,'Owner/Repo','Keep canonical display casing in search');}
const row=find(ordinary(),'git-live-ci-title');assert.equal(row.kids.length,2,'Only plus and label, no separate nested link');
row.attrs.on_click[0]({},h.cx);assert.equal(settings.at(-1).pluginSection,'repository');
assert.equal(nodes(row).filter(n=>n.attrs.on_click).length,1,'One full-row activation owner covers icon, label and padding');
for(const change of [()=>{cwd='/other-folder';},()=>{terminal='replacement';},()=>{generation++;},()=>{shown=false;},()=>{enabled=false;},()=>{revision++;},()=>{choices=[];},()=>{p.repo={name:'owner/other'};}] ){
 const prior={cwd,terminal,generation,shown,enabled,revision,choices,repo:p.repo},stale=find(ordinary(),'git-live-ci-title'),at=settings.length;
 change();stale.attrs.on_click[0]({},h.cx);assert.equal(settings.length,at,'Retired ordinary row cannot navigate');
 ({cwd,terminal,generation,shown,enabled,revision,choices}=prior);p.repo=prior.repo;
}
heldSource={cwd:'/held',on:'pc2',terminal:'pc2/held',space:'held-space',tab:'held-tab',pullNumber:null,app:'shell'};p.context=JSON.stringify(['/held','pc2']);
const heldRow=find(ordinary(),'git-live-ci-title'),beforeHeld=settings.length;cwd='/unrelated-live-folder';space='unrelated-live-space';
heldRow.attrs.on_click[0]({},h.cx);assert.equal(settings.length,beforeHeld+1,'A held source still navigates its own repository after live selection changes');assert.equal(settings.at(-1).pluginSearch,'Owner/Repo');
heldSource={...heldSource,cwd:'/replacement-held-folder'};heldRow.attrs.on_click[0]({},h.cx);assert.equal(settings.length,beforeHeld+1,'A replacement hold cannot borrow the previous callback');
console.log('PASS real-location enrollment pointer/Tab targets, Enter/Space, one/many coordinator choices, canonical Settings destination and stale/held source/configuration/membership guards');

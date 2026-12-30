// Helpers for the opt-in disposable git-loading-native --sidebar proof.
// Real packaged renderers with synthetic content, never the person's live home.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {temporaryMod} from '../../tools/temporary-mod.mjs';

// Own the diagnostic mod until the caller has stopped its App/Core, including
// setup failures and rejected runs. Never adopt an existing mod or its data.
export async function withSidebarProof(options,run) {
 const {home}=options;
 const dispose=temporaryMod(home,'custom-proof-note');
 try {
  installSidebarProof(options);
  return await run();
 } finally { dispose(); }
}

function installSidebarProof({home,put,baseline,control}) {
 const mod=name=>path.join(home,'mods',name);
 const replace=(name,file,needle,replacement)=>{
  const target=path.join(mod(name),file),source=fs.readFileSync(target,'utf8');
  assert.ok(source.includes(needle),`${name}/${file}: ${needle}`);fs.writeFileSync(target,source.replace(needle,replacement));
 };
 const observe=(name,file,needle,key)=>replace(name,file,needle,needle+`.on_mouse_move(e=>__anchor(${JSON.stringify(key)},{...e.bounds,at:Date.now()}))`);
 const anchorImport=name=>{const file=path.join(mod(name),'ui.js');fs.writeFileSync(file,`import {setShared as __anchor} from './host.js';\n`+fs.readFileSync(file,'utf8'));};
 put('layouts/GitLoadingFixture.json',{id:'root',type:'row',theme:'Custom',titlebar:'system',children:[{id:'note',type:'block',content:{mod:'custom-proof-note'}},{id:'sidebar',type:'block',size:{px:460},content:{mod:'custom-changes'}},{id:'files-proof',type:'block',size:{px:280},content:{mod:'custom-files'}}]});
 fs.cpSync(mod('custom-settings'),mod('custom-proof-note'),{recursive:true});put('mods/custom-proof-note/mod.json',{place:'none'});
 put('mods/custom-proof-note/main.js',`import {View,div} from 'gpui-kit';import {workingStatus} from './settings-kit.js';import {theme,setShared} from './host.js';
export default class Note extends View{render(){const row=workingStatus(theme());return div().p(24).text_color(theme().foreground).child(div().mb(12).child('Plugins reference · ${baseline?'before':'after'}')).child(row).child(div().mt(16).child('Synthetic Git and Files · no live reads'));}}`);
 // Retain Checking's exact production tree; only observe the native child boxes.
 replace('custom-proof-note','settings-kit.js',"import { settings } from './host.js';","import { settings, setShared as __anchor } from './host.js';");
 observe('custom-proof-note','settings-kit.js','spinner(t.working)','fixture.checking-dot');
 replace('custom-proof-note','settings-kit.js',".text_size(11.5).child(text)",".text_size(11.5).child(text).on_mouse_move(e=>__anchor('fixture.checking-label',{...e.bounds,contentInset:(U.statusSize+WORKING_STATUS.gap)*(settings().zoom??1),at:Date.now()}))");
 // Files runs the actual renderer/rows without listing or opening any filesystem.
 if(baseline)for(const [file,source]of [['main.js','src/plugins/files/mod/main.js'],['panel-kit.js','src/ui/panel-kit.js'],['ui.js','src/ui/ui.js']])put('mods/custom-files/'+file,execFileSync('git',['show',`${baseline}:${source}`],{encoding:'utf8'}));
 fs.renameSync(path.join(mod('custom-files'),'main.js'),path.join(mod('custom-files'),'native-main.js'));
 put('mods/custom-files/main.js',`import Files from './native-main.js';import {readTextFile} from './host.js';
export default class Fixture extends Files{init(p,cx){this.entries=new Map();this.folders=new Set();this.pending=new Set();this.marks={};this.root='/fixture';this.context={key:'fixture',cwd:'/fixture',on:null};this.phase='';cx.timer.every(40,cx=>cx.spawn(async view=>{const phase=await readTextFile(${JSON.stringify(control)});if(phase===this.phase)return;this.phase=phase;this.loading=phase.includes('cold');this.entries.set('',this.loading?[]:[{name:'src',dir:true,hasContent:true},{name:'fixture.txt',dir:false}]);view.notify();}));}sync(){}freshen(){}shown(){return true;}}`);
 for(const name of ['custom-files','custom-changes']){
  const prefix=name==='custom-files'?'files':'git',file=path.join(mod(name),'panel-kit.js');
  fs.writeFileSync(file,`import {setShared as __anchor} from './host.js';\n`+fs.readFileSync(file,'utf8'));
  observe(name,'panel-kit.js','div().id(`${id}-text`)',`fixture.${prefix}-label`);
  observe(name,'panel-kit.js',baseline?'h_flex().id(id)':'div().id(id).flex_none().w_full().px(8)',`fixture.${prefix}-loading-row`);
  if(baseline){anchorImport(name);observe(name,'ui.js','.rounded_full().bg(color)',`fixture.${prefix}-dot`);}
 }
 // The historical Git baseline bypasses ui.spinner.
 if(baseline){
  const file=path.join(mod('custom-changes'),'native-main.js');fs.writeFileSync(file,`import {setShared as __anchor} from './host.js';\n`+fs.readFileSync(file,'utf8'));
  observe('custom-changes','native-main.js','const dot=div().size(U.statusSize).flex_none().rounded_full().bg(t.working)','fixture.git-dot');
 }
 const file=path.join(mod('custom-files'),'native-main.js');fs.writeFileSync(file,`import {setShared as __anchor} from './host.js';\n`+fs.readFileSync(file,'utf8'));
 observe('custom-files','native-main.js','div().flex_1().min_w(0).truncate().child(entry.name)','fixture.files-name');
 observe('custom-files','native-main.js','h_flex().id(`file-${path}`)','fixture.files-row');
}

export async function measureSidebarProof({phase,home,zoom,baseline,point,sleep,receipt}) {
 const shared=()=>JSON.parse(fs.readFileSync(path.join(home,'shared.json'))),viewport=point(5,5);
 const read=async(key,xs,ys)=>{
  const since=Date.now();
  for(const y of ys)for(const x of xs){point(x,y);await sleep(80);const box=shared()[key];if(box?.at>=since)return box;}
  throw Error(`Missing native bounds ${phase} ${key}`);
 };
 receipt.sidebar??={};const boxes=receipt.sidebar[phase]={};
 const cold=phase.includes('cold');
 const nativeRow=key=>{const box=shared()[key];assert.ok(box,`Native row bounds ${key}`);return box;};
 if(!cold){
  boxes.gitHeader=await read('fixture.header-label',[viewport.width-740*zoom+80*zoom],[32+90*zoom,...Array.from({length:22},(_,i)=>32+(32+4*i)*zoom)]);
  boxes.gitRow=nativeRow('fixture.git-row');
  boxes.filesName=await read('fixture.files-name',[viewport.width-280*zoom+90*zoom],[32+51*zoom,...Array.from({length:16},(_,i)=>32+(32+4*i)*zoom)]);
  boxes.filesRow=nativeRow('fixture.files-row');
 }else{
  const loaded=receipt.sidebar[phase.startsWith('ordinary')?'ordinary-open':'coordinator-open'];
  for(const [name,anchor]of [['git',loaded.gitHeader],['files',loaded.filesName]]){
   boxes[name+'Label']=await read(`fixture.${name}-label`,[anchor.x+20*zoom],[anchor.y+anchor.height/2]);
   const label=boxes[name+'Label'],row=boxes[name+'Row']=nativeRow(`fixture.${name}-loading-row`);
   if(name==='git')for(const axis of ['y','height'])assert.ok(Math.abs(label[axis]-anchor[axis])<0.6,`${name} label ${axis}`);
   assert.ok(Math.abs(row.height-loaded[name+'Row'].height)<0.6,`${name} replacement row height`);
   if(baseline){
    const dotX=name==='git'?viewport.width-280*zoom-21*zoom:viewport.width-20*zoom;
    boxes[name+'Dot']=await read(`fixture.${name}-dot`,[dotX,dotX+3*zoom,dotX-3*zoom],[anchor.y+anchor.height/2]);
   }else{
    const expected=name==='git'?anchor.x:loaded.filesRow.x+8*zoom;
    assert.ok(Math.abs(label.x-expected)<0.6,`${name} muted message starts at the empty row inset`);
    assert.ok(Math.abs(label.y+label.height/2-row.y-row.height/2)<0.6,`${name} message is vertically centred`);
   }
  }
 }
 // Checking sits beneath the reference heading (21px line + 12px margin).
 boxes.checkingDot=await read('fixture.checking-dot',[27*zoom],[32+72*zoom,...Array.from({length:18},(_,i)=>32+(40+3*i)*zoom)]);
 boxes.checkingLabel=await read('fixture.checking-label',[45*zoom],[boxes.checkingDot.y+boxes.checkingDot.height/2]);
 // The production label's bounds include its left padding. Compare content,
 // not that containing box, to the sidebar's unpadded text box.
 boxes.checkingContent={...boxes.checkingLabel,x:boxes.checkingLabel.x+boxes.checkingLabel.contentInset,
  width:boxes.checkingLabel.width-boxes.checkingLabel.contentInset};
 assert.ok(Math.abs(boxes.checkingDot.width-7*zoom)<0.6,'Settings Checking keeps its dot');
 assert.ok(Math.abs(boxes.checkingContent.x-boxes.checkingDot.x-boxes.checkingDot.width-4*zoom)<0.6,'Settings Checking gap');
}

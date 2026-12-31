// Custom + menu: selected-machine profiles; detection never starts an agent.
import { View, div, svg, image } from 'gpui-kit';
import { h_flex, v_flex } from 'gpui-base';
import { U, MENU, menuSurface, menuFootprint, menuRow, hotkey, menuHeading } from './ui.js';
import { theme, spaces, run, openOverlay, closeOverlay, props, keys, readTextFile } from './host.js';
import { launchSpaceProfile, launchCoordinator, coordinatorKey, pendingSpaceProfile } from './profile-actions.js';
import { requestSpaceStart } from './space-actions.js';
import { openSettings } from './settings-dialog.js';
import { divider } from './modal-layout.js';
import { cachedProfiles, composeProfiles, loadProfiles, plainProfile, launchList } from './profiles.js';
import { pluginGateReady, pluginMenuItems } from './plugins.js';
import { spaceDirectory, warmSpaceStartFolder } from './directory.js';
import { ShellSwitch } from './shell-switch.js';
import { PanelSwitch } from './panel-switch.js';
function shortcut(name){return hotkey(keys().find(k=>k.section==='global'&&k.action===name)?.keys);}
export default class NewMenu extends View {
 init(_props,cx){
  this.menuProps=this.onDismiss?_props:props();
  if(this.menuProps?.switchPane){this.switcher=new ShellSwitch();this.switcher.init(this.menuProps,cx);return;}
  if(this.menuProps?.panelSwitch){this.switcher=new PanelSwitch();this.switcher.init(this.menuProps,cx);return;}
  const space=spaces().find(s=>s.active);this.space=space?.id;this.machine=space?.machine??null;
  // Where a launch from here starts: a worker copy's primary checkout is read while the menu is open.
  warmSpaceStartFolder(space,readTextFile).catch(()=>{});
  this.pluginRows=pluginMenuItems('new-tab',{space:this.space,machine:this.machine});
  this.items=cachedProfiles(this.machine);this.loading=!this.items.length;
  if(this.loading)this.items=composeProfiles(this.machine,[]);
  const visible=launchList(this.items);
  this.coordinator=pluginGateReady('crew.coordinator');
  // Freeze the popup footprint and membership for this opening. Background
  // discoveries are visible on the next click, never by moving rows under it.
  // Fixed parts: shared frame and heading, two 17px compact dividers, Edit profiles + 3 action rows,
  // and U.rowGap between every child; the profile list holds at least one row (its placeholder).
  const rows=visible.length+(visible.some(p=>p.key!=='terminal')?0:1)+Number(this.coordinator);
  this.menuHeight=this.loading?356:Math.min(512,menuFootprint(4+rows+this.pluginRows.length,{headings:1,gaps:6+rows+this.pluginRows.length})+2*17+(this.pluginRows.length?17+U.rowGap:0));
  this.handle=cx.focus_handle();this.handle.focus();
  if(!this.loading)return;
  // First installation only: retain a fixed viewport while the initial catalog loads.
  cx.spawn(async cx=>{try{this.items=await loadProfiles(this.machine);}catch{this.failed=true;}finally{this.loading=false;}cx.notify();});
 }
 canCoordinate(){return this.coordinator&&pluginGateReady('crew.coordinator')&&Boolean(this.activeSpace())&&!pendingSpaceProfile(this.space,this.machine,true);}
 activeSpace(){return spaces().find(s=>s.active&&s.id===this.space&&(s.machine??null)===this.machine);}
 scopeValid(){return this.space?Boolean(this.activeSpace()):!spaces().some(s=>s.active);}
 launch(profile){
  if(this.scopeValid())launchSpaceProfile(profile,this.space,this.machine);
 }
 dismiss(cx){if(this.onDismiss)this.onDismiss(cx);else closeOverlay(this.menuProps?.overlay);}
 // The shared popup-menu row (ui.js), like every menu in the app.
 row(id,icon,name,action,hint='',enabled=true,keyboard=false){const t=theme();return menuRow(t,{id,icon,label:name,hint:hint||null,enabled,keyboard,onClick:(_e,cx)=>{this.dismiss(cx);action();}}).text_color(t.foreground);}
 render(){if(this.switcher)return this.switcher.render();const t=theme(),space=this.activeSpace(),visible=launchList(this.items),terminal=visible[0]?.key==='terminal'?visible[0]:null,profiles=visible.filter(p=>p!==terminal);
  const currentPluginRows=new Set(pluginMenuItems('new-tab',{space:this.space,machine:this.machine}).map(item=>item.id));
  // Number keys start the rows as themselves, in the order shown.
  const available=profiles.filter(p=>p.available===true);
  const glyph=p=>p.icon?(p.tint?svg(p.icon).size(U.icon).text_color(t.foreground):image(p.icon).size(U.icon)):svg('icons/shell.svg').size(U.icon);
  const hint=p=>p.key==='terminal'?(p.run?'':shortcut('tab.new')):p.available===true?(available.indexOf(p)<9?String(available.indexOf(p)+1):''):p.available===false?'not found':'not checked';
  const coordinate=()=>{if(this.canCoordinate())launchCoordinator(this.space,this.machine);};
  const profileRow=(id,p)=>this.row(id,glyph(p),p.name,()=>this.launch(plainProfile(p)),hint(p),this.scopeValid()&&p.available===true);
  return menuSurface(t,v_flex()).id('new-menu').p(4).gap(U.rowGap).min_h(0).w_full().h(this.menuHeight).track_focus(this.handle)
   .on_key_down((e,cx)=>{
     if(coordinatorKey(e)&&this.canCoordinate()){cx.stop_propagation();this.dismiss(cx);coordinate();return;}
     if(e.modifiers.control||e.modifiers.platform||e.modifiers.alt)return;const profile=/^[1-9]$/.test(e.key)?available[Number(e.key)-1]:null;if(!profile||!this.scopeValid())return;cx.stop_propagation();this.dismiss(cx);this.launch(plainProfile(profile));})
   .when(this.coordinator&&pluginGateReady('crew.coordinator'),el=>el.child(this.row('new-menu-coordinator',svg('mods/custom-settings/agent.svg').size(U.icon).text_color(t.foreground),'Coordinator',coordinate,'C',this.canCoordinate(),true)))
   .when(Boolean(terminal),el=>el.child(this.row('terminal',glyph(terminal),terminal.name,()=>this.launch(terminal),terminal.run?'':shortcut('tab.new'),this.scopeValid()&&terminal.available===true)))
   .child(menuHeading(t,'Profiles').id('new-menu-agent-heading').h(MENU.heading).flex_none().px(8).pt(8).pb(4))
   .child(v_flex().flex_1().min_h(0).gap(U.rowGap).overflow_y_scrollbar().children(profiles.map(p=>profileRow(p.key,p)))
    .when(!profiles.length,el=>el.child(div().px(9).py(6).text_color(t.dim).child(this.loading?'Checking profiles…':this.failed?'Could not load profiles':'No visible profiles. Use Edit profiles.'))))
   .child(divider(t,{compact:true,inset:4}))
   .child(this.row('edit-profiles',svg('mods/custom-settings/pencil.svg').size(U.smallIcon),'Edit profiles',()=>openSettings({section:'profiles',profilesMachine:this.machine},{height:620})))
   .child(divider(t,{compact:true,inset:4}))
   .child(this.row('space',svg('mods/custom-workspace-chrome/plus.svg').size(U.smallIcon),'New space',()=>{if(this.scopeValid())requestSpaceStart({machine:this.machine??''});},shortcut('space.new')))
   .child(this.row('worktree',svg('mods/custom-workspace-chrome/branch.svg').size(U.smallIcon),'New worktree…',()=>{if(this.activeSpace())openOverlay({mod:'custom-worktree',kind:'dialog',frame:'none',width:460,height:300,props:{space:this.space,folder:spaceDirectory(this.activeSpace()).cwd,action:'new'}});},'',Boolean(space)))
   .child(this.row('worktree-open',svg('mods/custom-workspace-chrome/branch.svg').size(U.smallIcon),'Open worktree…',()=>{if(this.activeSpace())openOverlay({mod:'custom-worktree',kind:'dialog',frame:'none',width:560,height:480,props:{space:this.space,folder:spaceDirectory(this.activeSpace()).cwd,action:'open'}});},'',Boolean(space)))
   .when((this.pluginRows??[]).some(item=>currentPluginRows.has(item.id)), el=>el.child(divider(t,{compact:true,inset:4})))
   .children((this.pluginRows??[]).filter(item=>currentPluginRows.has(item.id)).map(item=>this.row(`plugin-${item.id}`,svg(item.icon).size(U.smallIcon),item.label,()=>item.run(),'',this.scopeValid())));
 }
}

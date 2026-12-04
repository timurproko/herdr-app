// Browser-owned contextual sidebar. Registry/panel-state owns layout projection;
// this view owns only bookmark presentation and explicit collection actions.
import {View,div,svg} from 'gpui-kit';
import {v_flex,h_flex,InputState,Input} from 'gpui-base';
import {theme,props,shared,checking,openOverlay,closeOverlay,settings,commands,run,setShared} from './host.js';
import {pluginIsEnabled} from './plugins.js';
import {activePanelContext,contextualPanel,panelSnapshot,panelTab,changePanel,projectPanelChoice} from './panel-state.js';
import {bookmarkStore} from './plugins/browser/bookmark-store.js';
import {BookmarkBridge,BOOKMARK_PAGES} from './plugins/browser/bookmark-bridge.js';
import {bookmarkSections,bookmarkTitle,bookmarkUrl} from './plugins/browser/bookmark-model.js';
import {U,PANEL_STRIP,panelStrip,panelOptionsSlot,panelTitle,panelHeaderTools,reveal,sidebarSectionHeader,sidebarNumericSlot,emptyState,button,refreshButton,dialogSurface,dialogHeader,dialogBody,menuFootprint,menuRow} from './ui.js';
import {headerTool,optionsPopover,optionsMenu,contextMenu,panelMessage} from './panel-kit.js';
const MOD='custom-browser-bookmarks',GLOBE='mods/custom-browser/browser.svg',STAR='mods/custom-workspace-chrome/star.svg';
const scopeKey=value=>JSON.stringify([value?.generation??null,value?.tab?['id','space','pin','pane','context','session'].map(key=>value.tab[key]??null):null]);
const same=(a,b)=>scopeKey(a)===scopeKey(b);
const PENCIL='mods/custom-settings/pencil.svg',TRASH='mods/custom-workspace-chrome/trash.svg',FOLDER='mods/custom-workspace-chrome/folder.svg',NEW_FOLDER='mods/custom-workspace-chrome/folder-plus.svg';
const BOOKMARK_MENU=[{id:'tab',label:'Open in new tab',icon:'mods/custom-workspace-chrome/tab-plus.svg'},{id:'split',label:'Open in split view',icon:'mods/custom-pane/split-right.svg'},{id:'rename',label:'Rename',icon:PENCIL},{id:'move',label:'Move to folder',icon:FOLDER},{id:'delete',label:'Delete',icon:TRASH}];
const FOLDER_MENU=[{id:'rename-folder',label:'Rename',icon:PENCIL},{id:'delete-folder',label:'Delete',icon:TRASH}];
export {BOOKMARK_MENU,FOLDER_MENU};
export default class Bookmarks extends View {
  init(_p,cx){
    this.cx=cx;this.popup=props()?.bookmarkMenu;this.form=props()?.bookmarkForm;
    cx.bind_keys?.([{keystroke:'enter',action:'custom-browser-bookmarks.menu.choose',context:'CustomBookmarksMenu'},{keystroke:'enter',action:'custom-browser-bookmarks.options.choose',context:'CustomBookmarksOptions'}]);
    this.focus=cx.focus_handle();this.triggerFocus=cx.focus_handle();this.folds=new Set();
    this.search=InputState.new({placeholder:'Search bookmarks'});this.name=InputState.new({placeholder:'Name'});
    this.search.on('change',(_e,cx)=>cx.notify());this.name.on('submit',(_event,cx)=>this.scheduleSubmit(cx));
    if(this.popup){this.focus.focus();cx.timer.after(0,()=>{if(!this.closed)this.focus.focus();});}
    if(this.form){this.name.set_value(this.form.title??'');cx.timer.after(0,()=>this.name.focus());}
    this.client=bookmarkStore(()=>this.live());
    this.bridge=new BookmarkBridge({read:()=>shared(BOOKMARK_PAGES),write:value=>setShared(BOOKMARK_PAGES,value),send:command=>run('custom-browser.'+command)});
  }
  scope(){return {tab:panelTab(),generation:shared('custom.browser.generation')};}
  live(scope=this.popup?.scope??this.form?.scope){
    if(this.closed||checking()||!pluginIsEnabled('browser')||contextualPanel()?.id!=='bookmarks')return false;
    // Native popup/dialog contexts expose their own layout, not the sidebar's
    // panel tree. Recheck projected intent plus exact captured native identity.
    const panel=this.popup||this.form?projectPanelChoice({open:true,view:'bookmarks'}):panelSnapshot();
    if(!panel?.open||panel.view!=='bookmarks')return false;
    return !scope||same(scope,this.scope());
  }
  close(){this.closed=true;this.client?.retired?.();}
  dismiss(){const overlay=props()?.overlay;if(overlay)closeOverlay(overlay);}
  scheduleSubmit(cx){
    if(this.submitting)return;this.submitting=true;
    cx.spawn(async task=>{await task.sleep(0);try{await this.submit(task);}finally{this.submitting=false;task.notify();}});
  }
  scheduleChoose(item,cx){
    if(this.choosing)return;this.choosing=true;
    cx.spawn(async task=>{await task.sleep(0);try{await this.choose(item,task);}finally{this.choosing=false;task.notify();}});
  }
  load(cx,force=false){
    if(!this.live()||this.loading)return;
    const scope=this.scope(),key=JSON.stringify([scope,this.client.stamp()]);
    if(!force&&this.loaded===key)return;
    this.loaded=null;this.loading=true;
    cx.spawn(async cx=>{
      try{await cx.sleep(0);if(!this.live(scope))return;await this.client.read();if(this.live(scope)){this.loaded=key;this.error=null;}}
      // Cache a visible current failure until Refresh, never a canceled scope.
      catch(e){if(this.live(scope)){this.loaded=key;this.error=e.message;}}
      finally{this.loading=false;cx.notify();}
    });
  }
  async edit(change,cx=this.cx){
    if(!this.live()||this.client.busy)return false;
    try{await this.client.mutate(change);this.error=null;cx.notify();return true;}catch(error){this.error=error.message;cx.notify();return false;}
  }
  target(){return {scope:this.scope()};}
  showMenu(kind,id,cx,scope=this.scope()){
    if(!this.live(scope)||!this.client.collection)return;
    const menu={...this.target(),kind,id};
    openOverlay({mod:MOD,kind:'popup',frame:'none',width:240,height:menuFootprint(kind==='folder'?2:5),props:{bookmarkMenu:menu}});
    cx.stop_propagation();
  }
  showForm(op,{id,title=''}={},cx=this.cx){
    if(!this.live())return;
    const form={...this.target(),op,id,title};
    if(this.popup)this.dismiss();
    openOverlay({mod:MOD,kind:'dialog',frame:'none',width:380,height:240,props:{bookmarkForm:form}});
    cx.notify();
  }
  menuItems(){
    if(this.popup?.kind==='move')return [{id:'top',label:'Top level',icon:FOLDER},...(this.client.collection?.folders??[]).map(f=>({id:`folder-${f.id}`,label:f.title,folderId:f.id,icon:FOLDER})),{id:'new-folder',label:'New folder',icon:NEW_FOLDER}];
    return this.popup?.kind==='folder'?FOLDER_MENU:BOOKMARK_MENU;
  }
  async choose(item,cx){
    if(!this.live()||this.client.busy)return;
    const target=this.popup;if(!target)return;
    let collection=this.client.collection;
    if(!collection){try{collection=await this.client.read();}catch(error){this.error=error.message;cx.notify();return;}if(!this.live())return;}
    const row=(target.kind==='folder'?collection.folders:collection.bookmarks).find(r=>r.id===target.id);
    if(!row){this.error='Bookmark or folder no longer exists.';cx.notify();return;}
    if(item.id==='rename'||item.id==='rename-folder'){this.showForm(item.id,row,cx);return;}
    if(item.id==='move'){
      this.dismiss();openOverlay({mod:MOD,kind:'popup',frame:'none',width:240,height:Math.min(440,menuFootprint(collection.folders.length+2)),props:{bookmarkMenu:{...target,kind:'move'}}});return;
    }
    if(item.id==='new-folder'){this.showForm('move-new',{id:row.id},cx);return;}
    if(item.id==='tab'||item.id==='split'){if(this.navigate(item.id,row,cx)!==false)this.dismiss();return;}
    const change=item.id==='top'?{op:'move',id:row.id,folderId:null}:item.folderId?{op:'move',id:row.id,folderId:item.folderId}:{op:item.id,id:row.id};
    if(await this.edit(change,cx))this.dismiss();
  }
  async submit(cx){
    if(!this.form||!this.live()||this.client.busy||!this.client.collection)return;
    const title=bookmarkTitle(this.name.value());if(!title){this.error='Enter a name.';cx.notify();return;}
    if(await this.edit({op:this.form.op,id:this.form.id,title},cx))this.dismiss();
  }
  navigate(mode,row,cx,scope=this.popup?.scope??this.scope()){
    if(!this.live(scope))return false;
    const target=activePanelContext(),url=bookmarkUrl(row.url);
    if(!url||!target.pane||target.pane.mod!=='custom-browser')return false;
    if(mode==='current'){
      const accepted=this.bridge.request({pane:target.pane.pane,tab:target.tab.id,space:target.space.id,generation:scope.generation,id:row.id});
      // Browser owns launch/navigation failures; readiness is not a sidebar error.
      this.error=null;
      cx.notify();return accepted;
    }
    const command=mode==='split'?'pane.split':'tab.new';
    const capability=commands().find(c=>c?.name===command),required=mode==='split'?['direction','pane','mod','props']:['space','mod','props'];
    const advertised=new Set(Array.isArray(capability?.args)?capability.args.map(arg=>typeof arg==='string'?arg:arg.name):[]);
    if(!required.every(arg=>advertised.has(arg))){this.error='This Herdr version cannot open the requested Browser view.';cx.notify();return false;}
    const page={mod:'custom-browser',props:{url,key:`bookmark-${Date.now()}-${Math.random()}`}};
    run(command,mode==='split'?{...page,pane:target.pane.pane,direction:'right'}:{...page,space:target.space.id});return true;
  }
  renderForm(t,cx){
    const title=this.form.op==='new-folder'||this.form.op==='move-new'?'New folder':'Rename';
    return dialogSurface(t,v_flex()).id('bookmark-form').track_focus(this.focus)
      .on_key_down((e,cx)=>{if(e.key==='escape'){cx.stop_propagation();this.dismiss();}})
      .child(dialogHeader(t,title,()=>this.dismiss()))
      .child(dialogBody(v_flex()).gap(8).child(Input.new(this.name).id('bookmark-name').h(U.field).w_full().accessibility_label(title))
        .when(Boolean(this.error),el=>el.child(div().text_size(U.meta).text_color(t.dim).child(this.error))))
      .child(h_flex().p(16).gap(8).justify_end()
        .child(button(t,'bookmark-cancel','Cancel',()=>this.dismiss()).w(80))
        .child(button(t,'bookmark-save',this.form.op==='new-folder'||this.form.op==='move-new'?'Create':'Save',(_e,cx)=>this.scheduleSubmit(cx),{primary:true,enabled:!this.loading&&!this.client.busy&&Boolean(this.client.collection)}).w(80)));
  }
  row(t,row){const scope=this.scope();return menuRow(t,{id:`bookmark-${row.id}`,icon:svg(GLOBE).size(U.icon).text_color(t.dim),label:row.title,onClick:(_e,cx)=>this.navigate('current',row,cx,scope)})
    .tab_index(0).tooltip(`${row.title}\n${row.url}`)
    .on_key_down((e,cx)=>{if(e.key==='enter'||e.key===' '){cx.stop_propagation();this.navigate('current',row,cx,scope);}})
    .on_mouse_down('right',(_e,cx)=>this.showMenu('bookmark',row.id,cx,scope));}
  section(t,section){
    if(section.id===null)return section.rows.map(row=>this.row(t,row));
    const scope=this.scope(),toggle=cx=>{if(!this.live(scope))return;if(this.folds.has(section.id))this.folds.delete(section.id);else this.folds.add(section.id);cx.notify();};
    return [sidebarSectionHeader(t,{id:`bookmark-folder-${section.id}`,label:section.title,open:!section.collapsed,gutter:7,children:[div().flex_1().min_w(0).truncate().child(section.title),sidebarNumericSlot(t,`bookmark-count-${section.id}`,section.count,{centered:true})]})
      .cursor_pointer().tab_index(0).hover(s=>s.bg(t.hover)).on_click((_e,cx)=>toggle(cx))
      .on_key_down((e,cx)=>{if(e.key==='enter'||e.key===' '){cx.stop_propagation();toggle(cx);}})
      .on_mouse_down('right',(_e,cx)=>this.showMenu('folder',section.id,cx,scope)),...(!section.collapsed?section.rows.map(row=>this.row(t,row)):[])];
  }
  render(cx){
    const t=theme();this.load(cx);
    if(!this.live())return div();
    if(this.form)return this.renderForm(t,cx);
    // Keep the focus-tracked shared menu mounted from its very first frame.
    // Swapping a loading/scroll wrapper for the menu drops native keyboard focus.
    if(this.popup)return contextMenu(t,{id:'bookmarks-context',prefix:'bookmark-action',focus:this.focus,state:this,items:this.menuItems(),onChoose:(item,cx)=>this.scheduleChoose(item,cx),onClose:()=>this.dismiss()})
      .key_context('CustomBookmarksMenu').on_action('custom-browser-bookmarks.menu.choose',(_event,cx)=>{cx.stop_propagation();const item=this.menuItems()[this.menuAt??0];if(item)this.scheduleChoose(item,cx);})
      .when(this.popup.kind==='move',el=>el.max_h(440).overflow_y_scrollbar())
      .when(Boolean(this.error),el=>el.child(panelMessage(t,'bookmarks-menu-error',{text:this.error})));
    const scope=this.scope(),collection=this.client.collection,query=this.search.value();
    const sections=collection?bookmarkSections(collection,query,this.folds):[];
    const empty=collection&&!sections.some(s=>s.id!==null||s.rows.length);
    return v_flex().id('bookmarks-panel').size_full().min_h(0).rounded(8).overflow_hidden().bg(t.background).border_1().border_color(t.input).text_color(t.foreground).text_size(U.font)
      .child(h_flex().id('bookmarks-header').relative().bg(t.surface).h(U.section).flex_none().pl(4).pr(U.gutter).gap(U.gap).items_center().border_b(1).border_color(t.border)
        .on_hover((hovered,cx)=>{this.headerHovered=hovered;cx.notify();})
        .child(panelTitle(t,{id:'bookmarks-title',icon:STAR,label:'Bookmarks'}))
        // Contextual Bookmarks follows the active Browser; holding a terminal source
        // has no useful meaning here, so deliberately omit Pin rather than fake it.
        .child(panelHeaderTools(h_flex().id('bookmarks-actions').bg(t.surface),{
          refresh:reveal(refreshButton(t,{id:'bookmarks-refresh',icon:'mods/custom-settings/refresh.svg',label:'Refresh bookmarks',busy:this.loading||this.client.busy,owner:this,scope:JSON.stringify(scope),enabled:this.headerHovered,size:U.insetControl,iconSize:U.tinyIcon,radius:U.insetRadius,onClick:(_e,cx)=>{if(same(scope,this.scope())){this.error=null;this.load(cx,true);}}}),this.headerHovered),
          close:reveal(headerTool(t,{id:'bookmarks-close',icon:'mods/custom-pane/close.svg',label:'Close Bookmarks panel',enabled:this.headerHovered,onClick:()=>changePanel({open:false},scope.tab)}),this.headerHovered)})))
      .child(panelStrip(t,h_flex().id('bookmarks-search-strip'))
        .child(Input.new(this.search).id('bookmarks-search').flex_1().min_w(0).ml(PANEL_STRIP.labelInset).h(U.field).accessibility_label('Search bookmarks'))
        .child(panelOptionsSlot(div().id('bookmarks-options-slot')).child(optionsPopover(t,{id:'bookmarks-options',triggerId:'bookmarks-more',label:'Bookmark options',focus:this.focus,triggerFocus:this.triggerFocus,state:this,key:JSON.stringify(scope),currentKey:()=>JSON.stringify(this.scope()),canOpen:()=>this.live(),rows:[{id:'new-folder',label:'New folder',icon:NEW_FOLDER}],onChoose:(_item,cx)=>this.showForm('new-folder',{},cx),zoom:settings().zoom,renderContent:config=>optionsMenu(t,config).key_context('CustomBookmarksOptions').on_action('custom-browser-bookmarks.options.choose',(_event,cx)=>config.onKeyDown({key:'enter'},cx))}))))
      .when(!collection,el=>el.child(panelMessage(t,'bookmarks-loading',{loading:this.loading,text:this.error})))
      .when(empty,el=>el.child(emptyState(t,{id:'bookmarks-empty',title:query.trim()?'No matching bookmarks':'No bookmarks',icon:STAR})))
      .child(v_flex().id('bookmarks-list').flex_1().min_h(0).overflow_y_scrollbar().px(7).py(4).children(sections.flatMap(section=>this.section(t,section))))
      .when(Boolean(this.error)&&Boolean(collection),el=>el.child(panelMessage(t,'bookmarks-error',{text:this.error})));
  }
}

import assert from 'node:assert/strict';import {loadMod} from '../tools/plugin-harness.mjs';import {emptyBookmarks,mutateBookmarks} from '../src/plugins/browser/bookmark-model.js';import {BookmarkBridge,BOOKMARK_PAGES} from '../src/plugins/browser/bookmark-bridge.js';import {BookmarkClient} from '../src/plugins/browser/bookmark-client.js';
function element(){const node={kids:[],attrs:{}};let p;return p=new Proxy(node,{get:(n,k)=>k in n?n[k]:k==='when'?(yes,fn)=>yes?fn(p):p:k==='child'?c=>{n.kids.push(c);return p;}:k==='children'?c=>{n.kids.push(...c);return p;}:(...args)=>{n.attrs[k]=args;return p;}});}
const nodes=n=>n&&typeof n==='object'?[n,...(n.kids??[]).flatMap(nodes)]:[];
const find=(tree,id)=>nodes(tree).find(n=>n.attrs?.id?.[0]===id);
const words=tree=>nodes(tree).flatMap(n=>(n.kids??[]).filter(k=>typeof k==='string'));
let nativeProps={},generation=1,enabled=true,panelMounted=true,pane='p',overlay=0,sequence=0,collection=emptyBookmarks();const overlays=[],closes=[],writes=[],runs=[];const fullCatalog=[{name:'tab.new',args:['space','mod','props'].map(name=>({name}))},{name:'pane.split',args:['direction','pane','mod','props'].map(name=>({name}))}];let catalog=fullCatalog;
const add=r=>collection=mutateBookmarks(collection,{...r,revision:collection.revision},()=>`id${++sequence}`);
add({op:'add',url:'https://example.com/top',title:'Top',folderId:null});add({op:'new-folder',title:'Work'});const folder=collection.folders[0];add({op:'add',url:'https://example.com/hidden',title:'Inside',folderId:folder.id});const inside=collection.bookmarks[1];add({op:'new-folder',title:'Empty'});
const memory=new Map(),storage={getItem:k=>memory.get(k)??null,setItem:(k,v)=>memory.set(k,v),removeItem:k=>memory.delete(k)};
let records={};const bridge=new BookmarkBridge({read:()=>records,write:v=>records=v});bridge.publish({pane:'p',tab:'tab',generation:1,instance:'browser-instance',url:'https://example.com/',title:'Example',ready:true});
const tab=()=>({id:'tab',space:'s',pane,context:'bookmarks'});
const bindings=[];const cx={bind_keys:keys=>bindings.push(...keys),notify(){},stop_propagation(){},focus_handle:()=>({focus(){}}),timer:{after:(_ms,fn)=>{fn();return {cancel(){}};}},spawn:fn=>Promise.resolve(fn(cx)),sleep:async()=>{}};
const module=await loadMod({mod:'custom-browser-bookmarks',globals:{sessionStorage:storage},host:{checking:()=>false,shared:k=>k===BOOKMARK_PAGES?records:k==='custom.browser.generation'?generation:0,setShared:(k,v)=>{if(k===BOOKMARK_PAGES)records=v;},props:()=>nativeProps,theme:()=>({chrome:'#111111',background:'#111111',foreground:'#eeeeee',muted:'#999999',dim:'#888888',hover:'#222222',input:'#333333',surface:'#181818',border:'#333333'}),settings:()=>({zoom:1}),openOverlay:p=>overlays.push(p),closeOverlay:id=>closes.push(id),commands:()=>catalog,run:(...a)=>runs.push(a)},modules:{'gpui-kit':{View:class{},div:element,svg:element},'gpui-base':{h_flex:element,v_flex:element,Input:{new:()=>element()},InputState:{new:()=>{let value='';return {value:()=>value,set_value:v=>value=v,on(){},focus(){}};}}},'plugins.js':{pluginIsEnabled:()=>enabled},'panel-state.js':{panelTab:tab,activePanelContext:()=>({space:{id:'s'},tab:{id:'tab'},pane:{pane,tab:'tab',mod:'custom-browser'}}),contextualPanel:()=>enabled?{id:'bookmarks'}:null,panelSnapshot:()=>panelMounted?{open:true,view:'bookmarks'}:null,projectPanelChoice:()=>({open:true,view:'bookmarks'}),changePanel(){}}},entry:"export {default as Bookmarks,BOOKMARK_MENU,FOLDER_MENU} from './main.js';"});
function view(props={}){nativeProps={overlay:++overlay,...props};const v=new module.Bookmarks();v.init({},cx);v.load=()=>{};v.client={collection,busy:false,stamp:()=>'',mutate:async r=>{writes.push(r);collection=mutateBookmarks(collection,{...r,revision:collection.revision},()=>`id${++sequence}`);v.client.collection=collection;return collection;}};return v;}
let v=view(),tree=v.render(cx);assert.ok(find(tree,'bookmarks-header'));assert.ok(find(tree,'bookmarks-search'));assert.ok(find(tree,`bookmark-folder-${folder.id}`));assert.equal(find(tree,`bookmark-count-${folder.id}`).kids[0].kids[0],1);assert.ok(words(tree).includes('Top'));assert.ok(words(tree).includes('Empty'));
find(tree,`bookmark-folder-${folder.id}`).attrs.on_click[0]({},cx);tree=v.render(cx);assert.equal(find(tree,`bookmark-${inside.id}`),undefined);v.search.set_value('HIDDEN');tree=v.render(cx);assert.ok(find(tree,`bookmark-${inside.id}`));assert.ok(!words(tree).includes('Empty'));v.search.set_value('');assert.equal(find(v.render(cx),`bookmark-${inside.id}`),undefined,'Clearing search restores fold');
v.search.set_value('does-not-exist');assert.ok(find(v.render(cx),'bookmarks-empty'));assert.ok(words(v.render(cx)).includes('No matching bookmarks'));v.search.set_value('');
find(v.render(cx),`bookmark-${collection.bookmarks[0].id}`).attrs.on_mouse_down[1]({},cx);assert.equal(overlays.at(-1).props.bookmarkMenu.id,collection.bookmarks[0].id);
assert.deepEqual(Array.from(module.BOOKMARK_MENU,r=>r.label),['Open in new tab','Open in split view','Rename','Move to folder','Delete']);assert.deepEqual(Array.from(module.FOLDER_MENU,r=>r.label),['Rename','Delete']);
const scope=v.scope();panelMounted=false;const reordered={generation:scope.generation,tab:Object.fromEntries(Object.entries(scope.tab).reverse())};v=view({bookmarkMenu:{scope:reordered,kind:'bookmark',id:inside.id}});tree=v.render(cx);assert.ok(find(tree,'bookmarks-context'));assert.ok(find(tree,'bookmark-action-split'));assert.equal(v.live(),true,'Overlay-local layout and reordered serialized scope do not hide a valid menu');assert.equal(find(tree,'bookmarks-context').attrs.key_context[0],'CustomBookmarksMenu');assert.equal(find(tree,'bookmarks-context').attrs.on_action[0],'custom-browser-bookmarks.menu.choose');assert.ok(bindings.some(k=>k.keystroke==='enter'&&k.context==='CustomBookmarksMenu'));panelMounted=true;find(tree,'bookmarks-context').attrs.on_key_down[0]({key:'escape'},cx);assert.ok(closes.length);
await v.choose({id:'move'},cx);assert.equal(overlays.at(-1).props.bookmarkMenu.kind,'move');v=view({bookmarkMenu:{scope,kind:'move',id:inside.id}});assert.ok(v.menuItems().some(r=>r.id==='top'));assert.ok(v.menuItems().some(r=>r.id==='new-folder'));
await v.choose({id:'new-folder'},cx);assert.equal(overlays.at(-1).props.bookmarkForm.op,'move-new');v=view({bookmarkForm:{scope,op:'move-new',id:inside.id,title:''}});v.name.set_value('Moved');await v.submit(cx);assert.equal(collection.folders.at(-1).title,'Moved');assert.equal(collection.bookmarks.find(b=>b.id===inside.id).folderId,collection.folders.at(-1).id);
const moved=collection.folders.at(-1),before=collection.bookmarks.map(b=>b.id);v=view({bookmarkMenu:{scope,kind:'folder',id:moved.id}});await v.choose({id:'delete-folder'},cx);assert.deepEqual(collection.bookmarks.map(b=>b.id),before);assert.equal(collection.bookmarks.find(b=>b.id===inside.id).folderId,null);
v=view({bookmarkForm:{scope,op:'rename',id:inside.id,title:'Inside'}});v.name.set_value('  ');let count=writes.length;await v.submit(cx);assert.equal(writes.length,count);v.name.set_value('Renamed');await v.submit(cx);assert.equal(collection.bookmarks.find(b=>b.id===inside.id).title,'Renamed');
v=view({bookmarkForm:{scope,op:'rename',id:inside.id,title:'Stale'}});generation++;await v.submit(cx);assert.equal(writes.length,count+1,'Stale generation callback cannot write');generation--;pane='other';await v.submit(cx);assert.equal(writes.length,count+1,'Stale pane callback cannot write');pane='p';
v=view();const top=collection.bookmarks[0];const clickable=v.row({},top);clickable.attrs.on_click[0]({},cx);assert.ok(runs.at(-1)[0].startsWith('custom-browser.bookmark-open:'));assert.equal(bridge.consume(runs.at(-1)[0].slice('custom-browser.'.length),{pane:'p',tab:'tab',space:'s',generation:1,instance:'browser-instance',active:true},id=>assert.equal(id,top.id)),true);const countBefore=runs.length;pane='other';clickable.attrs.on_click[0]({},cx);assert.equal(runs.length,countBefore,'Old row cannot target a newly selected pane');pane='p';v.navigate('tab',top,cx);assert.equal(runs.at(-1)[0],'tab.new');assert.equal(runs.at(-1)[1].space,'s');v.navigate('split',top,cx);assert.equal(runs.at(-1)[0],'pane.split');assert.equal(runs.at(-1)[1].pane,'p');assert.equal(runs.at(-1)[1].mod,'custom-browser');
v=view({bookmarkMenu:{scope:v.scope(),kind:'bookmark',id:top.id}});catalog=[];count=closes.length;await v.choose({id:'split'},cx);assert.equal(closes.length,count,'Unsupported action keeps visible refusal instead of silently dismissing');assert.match(v.error,/Herdr version/);catalog=[{name:'pane.split',args:[{name:'direction'},{name:'pane'}]}];assert.equal(v.navigate('split',top,cx),false,'A terminal-only splitter must not receive mod creation');catalog=fullCatalog;
count=closes.length;v.close();assert.equal(closes.length,count,'Native View.close never calls closeOverlay with a missing ID');assert.equal(v.live(),false);
const cold=view({bookmarkMenu:{scope,kind:'bookmark',id:top.id}});cold.client.collection=null;cold.client.read=async()=>collection;assert.ok(find(cold.render(cx),'bookmarks-context'),'First loading frame keeps the native focus root mounted');await cold.choose({id:'tab'},cx);assert.equal(runs.at(-1)[0],'tab.new','An explicit early choice waits for the private read and rechecks scope');
// Exercise the real load() and client with controlled task turns, rather than
// the presentation-only view() helper's load stub. No private worker is launched.
function loadingView(){
  nativeProps={overlay:++overlay};const queued=[],task={...cx,spawn:fn=>queued.push(fn)};
  const root=new module.Bookmarks();root.init({},task);
  let reads=0,request=async()=>({ok:true,collection});
  root.client=new BookmarkClient({storage,current:()=>root.live(),request:payload=>{reads++;return request(payload);}});
  return {root,task,queued,flush:()=>queued.shift()(task),reads:()=>reads,request:fn=>request=fn};
}
for(const exit of ['terminal','other-browser','generation']){
  const h=loadingView();h.root.render(h.task);assert.equal(h.queued.length,1);assert.equal(h.root.loading,true);
  if(exit==='terminal')panelMounted=false;if(exit==='other-browser')pane='other';if(exit==='generation')generation++;
  await h.flush();assert.equal(h.reads(),0,exit+' cancels the captured read before admission');assert.equal(h.root.loading,false);
  panelMounted=true;pane='p';if(exit==='generation')generation--;
  h.root.render(h.task);assert.equal(h.queued.length,1,exit+' return automatically retries the canceled cold load');
  await h.flush();assert.equal(h.reads(),1);assert.ok(h.root.client.collection);assert.equal(h.root.error,null);
  h.root.render(h.task);assert.equal(h.queued.length,0,'A completed current load stays cached');h.root.close();
}
{
  const h=loadingView();let finish;h.request(()=>new Promise(resolve=>finish=resolve));h.root.render(h.task);
  const flight=h.flush();for(let turn=0;typeof finish!=='function'&&turn<30;turn++)await Promise.resolve();assert.equal(typeof finish,'function');panelMounted=false;
  finish({ok:true,collection});await flight;assert.equal(h.root.client.collection,undefined);assert.equal(h.root.loading,false);
  panelMounted=true;h.request(async()=>({ok:true,collection}));h.root.render(h.task);
  assert.equal(h.queued.length,1,'Retirement during the private read also permits retry on return');await h.flush();
  assert.equal(h.reads(),2);assert.ok(h.root.client.collection);assert.equal(h.root.error,null);h.root.close();
}
{
  const h=loadingView();h.request(async()=>{throw Error('Controlled read refusal');});h.root.render(h.task);await h.flush();
  assert.match(h.root.error,/Controlled read refusal/);h.root.render(h.task);assert.equal(h.queued.length,0,'A visible current error waits for explicit Refresh, not a render retry loop');
  h.request(async()=>({ok:true,collection}));h.root.load(h.task,true);await h.flush();assert.equal(h.root.error,null);assert.ok(h.root.client.collection);h.root.close();
}
enabled=false;assert.equal(v.live(),false);assert.equal(find(v.render(cx),'bookmarks-panel'),undefined);
console.log('PASS real shared Bookmarks panel, search/folds/counts, context menus, forms/cancellation/stale guards, non-destructive moves/deletes and native new/split command targets');

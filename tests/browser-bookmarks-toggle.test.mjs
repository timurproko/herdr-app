import assert from 'node:assert/strict';import {browserView} from './support/browser-view.mjs';import {emptyBookmarks,mutateBookmarks} from '../src/plugins/browser/bookmark-model.js';import {element,svg,Popover,find,words,nodes} from './support/choice-menu.mjs';
let collection=emptyBookmarks(),seq=0;const {browser:b,cx}=await browserView({}, {}, {'gpui-kit':{View:class{},div:element,svg,image:element},'gpui-base':{h_flex:()=>element().flex(),v_flex:()=>element().flex().flex_col(),Popover,Input:{new:element},InputState:{new:()=>({on(){},set_value(){},focus(){}})}}});
b.pane='p';b.url='https://example.com/';b.loadEpoch=3;b.documentTitle='Example';b.capture={};
b.bookmarks={collection,mutate:async change=>{collection=mutateBookmarks(collection,{...change,revision:collection.revision},()=>`id${++seq}`);b.bookmarks.collection=collection;}};
const opening=()=>({pane:b.pane,gen:b.gen,url:b.url,epoch:b.loadEpoch});const t={foreground:'#fff',dim:'#888',hover:'#333',selected:'#444'},render=()=>b.displayMenu(t);
nodes(render()).find(node=>node.attrs.on_open_change).attrs.on_open_change[0](true,cx);let tree=render();assert.ok(words(find(tree,'browser-bookmark')).includes('Add bookmark'));const menu=find(tree,'browser-options-menu');assert.ok(menu.kids.findIndex(n=>words(n).join('')==='Other')<menu.kids.indexOf(find(tree,'browser-bookmark')));
assert.equal(await b.toggleBookmark(opening(),{bookmarkId:null},cx),true);assert.equal(collection.bookmarks.length,1);assert.equal(collection.bookmarks[0].title,'Example');const id=collection.bookmarks[0].id;
collection=mutateBookmarks(collection,{op:'new-folder',title:'Work',revision:collection.revision},()=>`id${++seq}`);collection=mutateBookmarks(collection,{op:'move',id,folderId:collection.folders[0].id,revision:collection.revision},()=>`id${++seq}`);b.bookmarks.collection=collection;
assert.ok(words(find(render(),'browser-bookmark')).includes('Remove bookmark'),'URL lookup includes every folder');
for(const stale of [{...opening(),url:'https://other.example/'},{...opening(),gen:b.gen-1},{...opening(),pane:'other'},{...opening(),epoch:2}])assert.equal(await b.toggleBookmark(stale,{bookmarkId:id},cx),false);
assert.equal(await b.toggleBookmark(opening(),{bookmarkId:null},cx),false,'A stale Add choice never silently becomes Delete');assert.equal(collection.bookmarks.length,1);
assert.equal(await b.toggleBookmark(opening(),{bookmarkId:id},cx),true);assert.equal(collection.bookmarks.length,0);
for(const url of ['about:blank','file:///private','https://user:pass@example.com/']){b.url=url;assert.equal(await b.toggleBookmark(opening(),{},cx),false);}
b.url='https://example.com/';b.pageLoading=true;assert.equal(await b.toggleBookmark(opening(),{},cx),false);b.pageLoading=false;
const jobs=[];cx.spawn=fn=>jobs.push(fn({...cx,sleep:async()=>{}}));b.error='Genuine page failure';b.bookmarkError='Old bookmark notice';
find(render(),'browser-bookmark').attrs.on_click[0]({},cx);assert.equal(jobs.length,1,'Async bookmark mutation has an owned native task');await Promise.all(jobs);assert.equal(collection.bookmarks.length,1);assert.equal(b.error,'Genuine page failure','Bookmark success does not erase real page failure');assert.equal(b.bookmarkError,null);
console.log('PASS Other Add/Remove bookmark, all-folder identity, plain titles, stale URL/pane/epoch/generation/choice refusal and unsupported/loading guards');

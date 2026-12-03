import assert from 'node:assert/strict';
import fs from 'node:fs';
import {loadMod} from '../../../tools/plugin-harness.mjs';
import {toUrl,keyToCdp,fit,toPage} from './mod/input.js';
let enabled=true,active='s1',calls=[],generation=0,paneList=[];
const host={shared:key=>key==='custom.plugins'?{browser:{enabled}}:key==='custom.browser.generation'?generation:null,setShared:()=>{},spaces:()=>active?[{id:active,active:true}]:[],run:(...args)=>calls.push(args),panes:()=>paneList,checking:()=>true,settings:()=>({zoom:1}),window:()=>({platform:'windows'}),theme:()=>({background:'#000000',foreground:'#ffffff',dim:'#888888',border:'#222222'}),props:()=>({url:'https://example.com'})};
const m=await loadMod({host,entry:"export {pluginMenuItems} from './plugins.js';export {closeBrowserTabs} from './plugins/browser/open.js';"});
const items=m.pluginMenuItems('palette');assert.equal(items.length,1);assert.equal(items[0].label,'Open Browser');items[0].run();items[0].run();
assert.equal(calls.length,2);assert.equal(calls[0][0],'tab.new');assert.equal(calls[0][1].mod,'custom-browser');assert.equal(calls[0][1].space,'s1');assert.notEqual(calls[0][1].props.key,calls[1][1].props.key);
enabled=false;assert.equal(m.pluginMenuItems('palette').length,0);items[0].run();assert.equal(calls.length,2,'stale/Recent callbacks cannot open disabled plugin');
enabled=true;generation++;items[0].run();assert.equal(calls.length,2,'off/on ABA retires old callbacks');active='s2';items[0].run();assert.equal(calls.length,2,'captured destination not replaced');active=null;m.pluginMenuItems('new-tab')[0].run();assert.equal(calls.length,2);
paneList=[{mod:'custom-browser',pane:'p1',tab:'t1'},{mod:'custom-browser',pane:'p2',tab:'t2'},{mod:'terminal',pane:'p3',tab:'t2'}];m.closeBrowserTabs();assert.equal(calls[2][0],'tab.close');assert.equal(calls[3][0],'pane.close');assert.equal(calls[3][1].pane,'p2');paneList=[];
assert.equal(toUrl('3000'),'http://localhost:3000');assert.equal(toUrl('example.com'),'https://example.com');
for(const url of ['file:///private','data:text/html,test','javascript:alert(1)','99999'])assert.equal(toUrl(url),null);
assert.equal(toUrl('about:blank'),'about:blank');
assert.deepEqual(toPage({x:40,y:20},fit({width:400,height:300},{width:800,height:600})),{x:80,y:40});
assert.deepEqual(keyToCdp({key:'v',modifiers:{control:true}}),{paste:true});assert.deepEqual(keyToCdp({key:'c',modifiers:{control:true}}),{copy:true});
assert.equal(keyToCdp({key:'a',modifiers:{control:true}}).send[0].commands[0],'selectAll');assert.equal(keyToCdp({key:'a',key_char:'a'}).send[0].text,'a');
function element(){const n={kids:[],attrs:{}};let p;return p=new Proxy(n,{get:(n,k)=>k in n?n[k]:k==='when'?(yes,fn)=>yes?fn(p):p:k==='child'?x=>{n.kids.push(x);return p;}:k==='children'?xs=>{n.kids.push(...xs);return p;}:(...args)=>{n.attrs[k]=args;return p;}});}
const InputState={new:()=>({value:()=>'',set_value(){},on(){},focus(){}})};
const ui=await loadMod({mod:'custom-browser',host,modules:{'gpui-kit':{View:class{},div:element,svg:element,image:element},'gpui-base':{h_flex:element,v_flex:element,InputState,Input:{new:element},Popover:{new:element}}},entry:"export {default as Browser} from './main.js';"});
const browser=new ui.Browser();browser.init(null,{focus_handle:()=>({focus(){}})});assert.equal(browser.url,'https://example.com','url prop accepted without worker during native checking');
const tree=browser.render();const text=n=>typeof n==='string'?n:(n?.kids??[]).map(text).join(' ');enabled=false;assert.match(text(browser.render()),/Enable Browser/);
let actions=[];enabled=true;browser.state='ready';browser.send=async(op,args)=>{actions.push({op,args});return op==='copy'?{text:'selected'}:{};};browser.action=(op,args)=>actions.push({op,args});
const cx={stop_propagation(){},read_from_clipboard:()=>'$literal',write_to_clipboard:text=>actions.push({clipboard:text})};browser.key({key:'v',modifiers:{control:true}},cx);assert.equal(actions[0].op,'paste');assert.equal(actions[0].args.text,'$literal');
browser.key({key:'c',modifiers:{control:true}},cx);await Promise.resolve();assert.equal(actions.at(-1).clipboard,'selected');
const before=browser.fps.total;browser.present({path:'obsolete'}, {notify(){}},browser.gen-1);assert.equal(browser.fps.total,before,'retired generation cannot publish or count a frame');browser.fps.add('current');browser.setUrl('https://different.example');assert.equal(browser.fps.total,0,'navigation resets throughput');
assert.ok(tree);for(const file of ['src/features/palette/main.js','src/features/new-menu/main.js']){const source=fs.readFileSync(file,'utf8');assert.match(source,/pluginMenuItems/);assert.doesNotMatch(source,/plugins\/browser/);}
console.log('browser tabs: real registry/menu guards, native tab.new, URL props/gates, coordinates and input passed');

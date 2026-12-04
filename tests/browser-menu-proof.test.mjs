import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {browserView} from './support/browser-view.mjs';
import {element,svg,Popover,find,theme} from './support/choice-menu.mjs';
import {chooseBrowserMenuRow,browserMenuLeadingOffset} from './support/browser-menu-contract.mjs';
const shared=new Map();
const {browser:b,cx}=await browserView({shared:key=>key==='custom.plugins'?{browser:{enabled:true}}:shared.get(key),setShared:(key,value)=>shared.set(key,value)}, {timer:{after:(_ms,fn)=>{fn();return {cancel(){}};}}}, {
 'gpui-kit':{View:class{},div:element,svg,image:element},
 'gpui-base':{h_flex:()=>element().flex(),v_flex:()=>element().flex().flex_col(),Popover,Input:{new:element},InputState:{new:()=>({on(){},set_value(){},focus(){}})}}});
b.pane='p';b.url='https://fixture.example/';b.display={zoom:1,quality:'high'};b.capture={};
const native=fs.readFileSync(new URL('./features/browser-polish-native.mjs',import.meta.url),'utf8');
const template=native.match(/put\(browserDir\+'main\.js',`([\s\S]*?)`\);/);assert.ok(template);
const actions=[],pressed=[],original=b.menuKey;
class Production {menuKey(...args){return original.call(b,...args);}}
const generated=new vm.SourceTextModule(new Function('identity',`return \`${template[1]}\`;`)('stable'));
await generated.link(name=>{
 const bindings=name==='./production.js'?{default:Production}:{setShared:(key,value)=>shared.set(key,value),nextCommand(){},writeTextFile(){},appHome(){},theme:()=>theme};
 assert.ok(['./production.js','./host.js'].includes(name));
 return new vm.SyntheticModule(Object.keys(bindings),function(){for(const [key,value]of Object.entries(bindings))this.setExport(key,value);});
});await generated.evaluate();
const observer=new generated.namespace.default();Object.defineProperty(observer,'options',{get:()=>b.options});
b.menuKey=(...args)=>observer.menuKey(...args);
b.changeDisplay=patch=>{actions.push({...patch});b.display={...b.display,...patch};};b.openExternal=()=>actions.push('external');
const render=()=>b.displayMenu(theme),open=()=>render().attrs.on_open_change[0](true,cx);
const press=async code=>{pressed.push(code);const key={36:'home',40:'down',13:'enter'}[code];assert.ok(key);find(render(),'browser-options-menu').attrs.on_key_down[0]({key},cx);};
const driver={press,read:()=>shared.get('fixture.menuRows'),wait:async read=>{const value=read();assert.ok(value,'Home must refresh captured production row IDs');return value;}};
try{
 // Reproduce the old fixture bug against the real production composition.
 open();await press(36);for(let n=0;n<4;n++)await press(40);await press(13);
 assert.deepEqual(actions.pop(),{quality:'max'});assert.equal(b.preferences.showFps(),false,'Four Down presses no longer select Show FPS');
 b.display.quality='high';
 for(const expected of [true,false]){open();const row=await chooseBrowserMenuRow('show-fps',driver);assert.equal(row.ids[0],'bookmark');assert.equal(b.preferences.showFps(),expected);assert.equal(b.display.quality,'high','The native proof toggles FPS without selecting Max');assert.equal(b.options,null);}
 open();await chooseBrowserMenuRow('low',driver);assert.deepEqual(actions.pop(),{quality:'low'});
 open();await chooseBrowserMenuRow('external',driver);assert.equal(actions.pop(),'external');
 open();const before=pressed.length;await assert.rejects(chooseBrowserMenuRow('missing',driver),/row missing/);assert.deepEqual(pressed.slice(before),[36],'Unknown choices never press Enter on another action');
 for(const zoom of [1,1.3])assert.ok(Math.abs(browserMenuLeadingOffset({bookmark:28*zoom,divider:17*zoom,rowGap:2},zoom)-49*zoom)<1e-8,'Pointer actions account for native leading row/divider geometry');
 assert.throws(()=>browserMenuLeadingOffset({bookmark:0,divider:17,rowGap:2},1));
 // Execute the actual native geometry injector against in-memory production
 // files: missing replacement anchors or malformed generated modules are fatal.
 const staged=new Map();
 for(const mod of ['custom-browser','custom-spaces'])for(const name of ['ui.js','panel-kit.js'])staged.set(`/fixture/mods/${mod}/${name}`,fs.readFileSync(new URL(`../src/ui/${name}`,import.meta.url),'utf8'));
 staged.set('/fixture/mods/custom-browser/modal-layout.js',fs.readFileSync(new URL('../src/ui/modal-layout.js',import.meta.url),'utf8'));
 const inject=native.slice(native.indexOf('// Native geometry observers'),native.indexOf('const events=[];'));
 vm.runInNewContext(inject,{path:path.posix,home:'/fixture',browserDir:'mods/custom-browser/',fs:{readFileSync:file=>{assert.ok(staged.has(file));return staged.get(file);},writeFileSync:(file,text)=>staged.set(file,text)}});
 for(const source of staged.values())new vm.SourceTextModule(source);
 for(const [name,marker]of [['ui.js',"proofSet('fixture.bookmarkSize',size)"],['panel-kit.js','rowGap:U.rowGap'],['modal-layout.js',"proofSet('fixture.bookmarkDividerSize',size)"]])assert.ok(staged.get('/fixture/mods/custom-browser/'+name).includes(marker),`Native geometry observer must match production ${name}`);
 assert.equal((native.match(/await chooseMenu\('show-fps'\)/g)??[]).length,2,'Both native menu-polish toggle routes use row IDs');
 assert.ok(native.includes("await chooseMenu('low')"));assert.ok(native.includes('leading=await menuLeadingOffset()'),'Pointer assertions retain their measured leading-group adjustment');
}finally{await b.close();}
console.log('PASS production menu-order reproduction, ID-driven native Show FPS/Quality actions, safe missing rows and measured pointer offsets at 100/130%');

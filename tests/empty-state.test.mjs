// One shared visual component; no app, files outside source, or native changes.
import assert from 'node:assert/strict';import fs from 'node:fs';import vm from 'node:vm';
import {rowHarness,words,nodes,rowGeometry,t} from './support/git-row.mjs';
import {gitViewSource} from './support/git-scroll-modules.mjs';
function element(){const node={style:{},kids:[]};let proxy;return proxy=new Proxy(node,{get:(n,k)=>k in n?n[k]:k==='when'?(yes,fn)=>yes?fn(proxy):proxy:k==='child'?child=>{n.kids.push(child);return proxy;}:(...args)=>{n.style[k]=args;return proxy;}});}
const context={div:element,svg:path=>element().asset(path)};vm.runInNewContext(fs.readFileSync(new URL('../src/ui/ui.js',import.meta.url),'utf8').replace(/^import .*;\r?\n/gm,'').replace(/export /g,'')+'\nglobalThis.emptyState=emptyState;globalThis.shortcutHint=shortcutHint;globalThis.EMPTY_STATE=EMPTY_STATE;',context);
const theme={muted:'muted',dim:'dim',foreground:'foreground'};
for(const title of ['No results','No results.','No results...','No results. ']){
 const view=context.emptyState(theme,{id:'empty',title});assert.equal(view.style.id[0],'empty');assert.ok(view.style.justify_center);assert.ok(view.style.items_center);assert.ok(view.style.overflow_hidden,'Short sections clip instead of overlapping');assert.equal(view.style.gap[0],8);assert.equal(view.kids.length,2);
 const [icon,text]=view.kids,[label]=text.kids;assert.equal(text.kids.length,1,'No hint line without a hint');assert.equal(icon.style.asset[0],'mods/custom-workspace-chrome/search.svg');assert.equal(icon.style.size[0],24);assert.equal(icon.style.text_color[0],theme.dim);
 assert.equal(label.style.text_size[0],13);assert.ok(label.style.font_medium);assert.equal(label.style.text_color[0],theme.muted);assert.ok(label.style.whitespace_normal);assert.equal(label.kids[0],'No results');
}
assert.equal(context.emptyState(theme,{title:'No folders.',icon:'folder.svg'}).kids[0].style.asset[0],'folder.svg');
// One design in two sizes: identical colours and weights, only sizes and spacing differ.
{const sizes=Object.fromEntries(['compact','roomy'].map(size=>{const view=context.emptyState(theme,{title:'No space open',hint:'Press ctrl-shift-n to create a space.',size});const [icon,text]=view.kids,[title,hint]=text.kids;return [size,{view,icon,text,title,hint}];}));
 for(const {icon,title,hint} of Object.values(sizes)){assert.equal(icon.style.text_color[0],theme.dim);assert.equal(title.style.text_color[0],theme.muted);assert.ok(title.style.font_medium);assert.equal(hint.style.text_color[0],theme.dim);assert.ok(hint.style.font_normal);assert.equal(hint.kids[0],'Press ctrl-shift-n to create a space','Hints lose their final period too');}
 const E=context.EMPTY_STATE;
 for(const [size,{view,icon,text,title,hint}] of Object.entries(sizes)){assert.equal(icon.style.size[0],E[size].icon);assert.equal(title.style.text_size[0],E[size].title);assert.equal(hint.style.text_size[0],E[size].hint);assert.equal(view.style.gap[0],E[size].gap);assert.equal(text.style.gap[0],E[size].textGap);assert.equal(view.style.px[0],E[size].inset);}
 assert.ok(E.roomy.icon>E.compact.icon&&E.roomy.title>E.compact.title&&E.roomy.hint>E.compact.hint,'Roomy is the larger size of the same design');
 assert.equal(context.emptyState(theme,{title:'x',size:'unknown'}).kids[0].style.size[0],E.compact.icon,'Unknown sizes fall back to compact');
 assert.equal(context.emptyState(theme,{title:'x',hint:'  '}).kids[1].kids.length,1,'A blank hint draws no line');}
// Shortcut hints use the status bar's key format, and disappear without a binding.
assert.equal(context.shortcutHint('ctrl+shift+n','create a space'),'Press ctrl-shift-n to create a space');
assert.equal(context.shortcutHint('ctrl-N','create a space'),'Press ctrl-shift-n to create a space');
assert.equal(context.shortcutHint(null,'create a space'),null);assert.equal(context.shortcutHint('','create a space'),null);
for(const file of ['features/picker/main.js','features/worktree/main.js','features/agents/main.js','features/settings/main.js','features/settings/plugins-ui.js','features/settings/folder-browser.js','features/settings/terminals-ui.js','features/new-menu/shell-switch.js','plugins/usage/mod/main.js','features/spaces/main.js','shared/content-empty.js'])assert.match(fs.readFileSync(new URL('../src/'+file,import.meta.url),'utf8'),/emptyState\(t/,file+' reuses the shared component');
for(const file of ['plugins/files/mod/main.js','plugins/git/mod/main.js']){const source=file==='plugins/git/mod/main.js'?gitViewSource():fs.readFileSync(new URL('../src/'+file,import.meta.url),'utf8');assert.doesNotMatch(source,/emptyState\(t/,'Right sidebar status never gains the centered search illustration');if(file.startsWith('plugins/files/'))assert.match(source,/panelMessage\(t/,'Files retains panel-kit text and loading bulb');}
// Git uses header-position feedback with the shared Checking dot and a separate
// stationary warm breathing line. Exercise its actual builders.
const h=await rowHarness();
for(const zoom of [1,1.3])for(const error of [false,true]){
 const message=h.panel.bodyMessage(t,'feedback','Repository status',{error});
 assert.equal(words(message).join(' '),'Repository status');assert.equal(rowGeometry(message,390,zoom).get(message).height,28*zoom);
 assert.equal(message.attrs.px[0],8);assert.equal(message.attrs.text_color[0],error?t.ansi1:t.dim);assert.equal(nodes(message).some(n=>n.attrs.asset),false);
}
const loading=h.panel.loadingMessage(t,'loading'),line=h.panel.loadingLine(t);
assert.equal(words(loading).join(' '),'Loading');assert.equal(nodes(loading).some(n=>n.attrs.asset),false,'Cold Git loading uses a dot, not a bulb/spinner');
const dot=nodes(loading).find(n=>n.attrs.rounded_full&&n.attrs.size?.[0]===h.U.statusSize);
assert.ok(dot,'Loading retains its real status dot');
assert.equal(loading.kids[0],dot,'The real status dot leads the label');
assert.equal(loading.kids[1].attrs.id[0],'loading-text');assert.equal(loading.kids.length,2,'No trailing wrapper remains');
assert.equal(loading.attrs.gap[0],4,'Plugins Checking gap');
assert.equal(dot.attrs.loop[0],'opacity');assert.equal(line.attrs.h[0],1);assert.equal(line.attrs.left[0],0);assert.equal(line.attrs.right[0],0);assert.equal(line.kids[0].attrs.loop[1].period,2400,'Warm line keeps its own cadence');assert.equal(dot.attrs.loop[1].period,1100,'Cold dot matches Plugins Checking');assert.equal(line.kids[0].attrs.loop[1].to,0);assert.equal(dot.attrs.loop[1].from,0.25);assert.equal(dot.attrs.loop[1].to,1);
{const view=context.emptyState(theme,{title:'Loading…',icon:'refresh.svg',loading:true}),[icon]=view.kids;assert.equal(icon.style.size[0],20,'The loading glyph looks the size of the search glyph');assert.equal(icon.style.m[0],2,'It keeps the 24px footprint');
 {const roomy=context.emptyState(theme,{title:'Loading…',icon:'refresh.svg',loading:true,size:'roomy'}).kids[0];assert.equal(roomy.style.size[0]+2*roomy.style.m[0],32,'Roomy loading keeps its 32px footprint');}assert.equal(icon.style.spin[0],1000,'It turns while loading');
 assert.equal(context.emptyState(theme,{title:'x'}).kids[0].style.spin,undefined,'Ordinary empty states never spin');}
console.log('PASS: one empty-state design in compact and roomy sizes with shared colours, optional hint, status-bar shortcut hints, clipping, no trailing periods and shared list/panel consumers');

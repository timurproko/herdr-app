// Custom's "No space open" stack projection: which child the main stack shows,
// one yielded select per change, and the new-space key used in its hint.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
async function harness() {
  let now = 1000, phase = 'event';
  const stack = {id:'main-stack', type:'stack', active:'main', children:[{id:'main'}, {id:'main-empty'}]};
  const root = {id:'root', children:[{id:'work', children:[stack]}]};
  const state = {layout:'Custom', spaces:[], machines:[{name:null, layout:'ready'}], keys:[]};
  const calls = [], jobs = [];
  const host = {spaces:() => state.spaces, machines:() => state.machines, layout:() => root, shared:k => k === 'layout' ? state.layout : null,
    keys:() => state.keys, run:(name, args) => { assert.notEqual(phase, 'render', 'No layout command inside render'); calls.push([name, args]); if (name === 'layout.select') stack.active = args.child; }};
  const element = () => { const node = {style:{}, kids:[]}; let proxy; return proxy = new Proxy(node, {get:(n, k) => k in n ? n[k] : k === 'when' ? (yes, fn) => yes ? fn(proxy) : proxy : k === 'child' ? c => { n.kids.push(c); return proxy; } : (...a) => { n.style[k] = a; return proxy; }}); };
  const context = vm.createContext({Date:class extends Date { static now() { return now; } }});
  const ui = new vm.SourceTextModule(fs.readFileSync(new URL('../src/ui/ui.js', import.meta.url), 'utf8'), {context});
  const kit = {div:element, svg:p => element().asset(p)};
  const synthetic = exports => new vm.SyntheticModule(Object.keys(exports), function () { for (const [k, v] of Object.entries(exports)) this.setExport(k, v); }, {context});
  await ui.link(name => name === 'gpui-kit' ? synthetic(kit) : synthetic({Popover:{}, Input:{}}));
  const mod = new vm.SourceTextModule(fs.readFileSync(new URL('../src/shared/content-empty.js', import.meta.url), 'utf8'), {context});
  await mod.link(name => name === './ui.js' ? ui : name === 'gpui-kit' ? synthetic(kit) : synthetic(host));
  await mod.evaluate();
  const cx = {sleep:async () => {}, spawn:fn => jobs.push(fn)};
  const render = () => { phase = 'render'; try { return mod.namespace.syncContentEmpty(cx); } finally { phase = 'event'; } };
  const drain = async () => { while (jobs.length) await jobs.shift()(); };
  return {api:mod.namespace, stack, root, state, calls, jobs, render, drain, tick:ms => now += ms};
}

{ // No space and this computer read: the stack shows the empty block once, after a yield.
  const h = await harness();
  assert.equal(h.render(), true); assert.equal(h.calls.length, 0, 'Render only schedules');
  assert.equal(h.render(), false, 'A pending select is not scheduled twice');
  await h.drain(); assert.equal(JSON.stringify(h.calls), JSON.stringify([['layout.select', {stack:'main-stack', child:'main-empty'}]])); assert.equal(h.stack.active, 'main-empty');
  assert.equal(h.render(), false, 'Settled: nothing to do');
  // A space opens: the tab block returns.
  h.state.spaces = [{id:'s1', active:true}]; h.render(); await h.drain();
  assert.equal(h.stack.active, 'main'); assert.equal(h.calls.length, 2);
}
{ // A space appearing during the yield cancels the now-wrong select.
  const h = await harness();
  h.render(); h.state.spaces = [{id:'s1', active:true}]; await h.drain();
  assert.equal(h.calls.length, 0); assert.equal(h.stack.active, 'main');
}
{ // Startup: until this computer's layout is read, the stack keeps what it shows.
  const h = await harness();
  h.state.machines = [{name:null, layout:'loading'}];
  assert.equal(h.render(), false); assert.equal(h.stack.active, 'main');
  h.stack.active = 'main-empty'; h.state.spaces = [{id:'s1', active:true}];
  h.render(); await h.drain(); assert.equal(h.stack.active, 'main', 'A shown space always wins, even before the layout read');
}
{ // Not Custom, or a personal layout without the stack: never driven.
  const h = await harness();
  h.state.layout = 'main'; assert.equal(h.render(), false);
  h.state.layout = 'Custom'; h.root.children[0].children = [{id:'main'}]; assert.equal(h.render(), false);
  assert.equal(h.api.contentChild(), null); assert.equal(h.calls.length, 0);
}
{ // A lost acknowledgement is retried after its window, not on every render.
  const h = await harness();
  h.render(); h.jobs.length = 0; // the yielded job never ran
  assert.equal(h.render(), false); h.tick(2000); assert.equal(h.render(), true); await h.drain(); assert.equal(h.stack.active, 'main-empty');
}
{ // New-space key: Custom's routed binding first, then Herdr's own, else no hint.
  const h = await harness();
  assert.equal(h.api.newSpaceKeys([{section:'global', action:'space.new', keys:'ctrl-N'}]), 'ctrl-N');
  assert.equal(h.api.newSpaceKeys([{section:'global', action:'space.new', keys:'ctrl-N'}, {section:'layout:Custom', action:'custom-tabs.new-space', keys:'alt-n'}]), 'alt-n');
  assert.equal(h.api.newSpaceKeys([]), null);
  const t = {background:'bg', border:'border', dim:'dim', muted:'muted'};
  const view = h.api.contentEmptyView(t, 'Press ctrl-shift-n to create a space');
  assert.equal(view.style.id[0], 'content-empty'); assert.equal(view.style.bg[0], 'bg'); assert.equal(view.style.border_color[0], 'border'); assert.equal(view.style.rounded[0], 8, 'Drawn like a pane card');
  const state = view.kids[0], [icon, text] = state.kids;
  assert.equal(icon.style.asset[0], 'mods/custom-workspace-chrome/layers.svg'); assert.equal(icon.style.size[0], 32, 'Roomy size');
  assert.equal(JSON.stringify(text.kids.map(k => k.kids[0])), JSON.stringify(['No space open', 'Press ctrl-shift-n to create a space']));
  h.state.keys = [];
  assert.equal(h.api.contentEmptyView(t).kids[0].kids[1].kids.length, 1, 'Unbound: title only, no wrong shortcut');
  h.state.keys = [{section:'global', action:'space.new', keys:'ctrl-N'}];
  assert.equal(h.api.contentEmptyView(t).kids[0].kids[1].kids[1].kids[0], 'Press ctrl-shift-n to create a space');
}
// The shipped layout keeps the tab block and the empty block in one stack, tab block first.
{ const layout = JSON.parse(fs.readFileSync(new URL('../src/appearance/layouts/Custom.json', import.meta.url), 'utf8'));
  const find = (n, id) => n?.id === id ? n : (n?.children ?? []).map(c => find(c, id)).find(Boolean);
  const stack = find(layout, 'main-stack');
  assert.equal(stack.type, 'stack'); assert.equal(stack.active, 'main'); assert.deepEqual(stack.children.map(c => c.id), ['main', 'main-empty']);
  assert.equal(stack.children[0].content.tab, 'active'); assert.deepEqual(stack.children[1].content, {mod:'custom-workspace-chrome', props:{empty:true}});
  assert.ok(stack.floating?.some(f => f.id === 'copy-toast'), 'The copy toast still floats over the main area'); }
console.log('PASS: Custom No space open stack projection, yielded selects, startup guard, retries, new-space hint and layout shape');

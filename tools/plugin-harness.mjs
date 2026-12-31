// Test loader: runs mod code the way it is packaged (plugins in mods/<mod>/plugins/...),
// in a node:vm context with fake modules for the host. No Herdr, cores or network.
// Uses tools/plugins.mjs, so tests and the build agree on where every plugin file goes.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { project } from './build.mjs';
import { withKitUi } from '../tests/support/panel-kit.mjs';
import { pluginLayout, indexSource, whereSource } from './plugins.mjs';

export { element } from '../tests/support/panel-kit.mjs';

// host: the fake ./host.js exports. modules: other mod files, { 'name.js': exportsObject
// | 'src/path.js' }. entry: module source placed at the mod's root.
export async function loadMod({ host, modules = {}, entry, mod = 'custom-settings', globals = {}, root = project }) {
  const config = JSON.parse(fs.readFileSync(path.join(root, 'customization.json'), 'utf8'));
  const { ids, files, modFiles } = pluginLayout(root, config);
  const context = vm.createContext({ console, window:{paint_path:(shape,background)=>modules['gpui-kit'].div().native_path(shape).background(background)}, ...globals });
  const prefix = `mods/${mod}/`;
  const sources = new Map([...Object.entries(config.files ?? {}).filter(([dest])=>dest.startsWith(prefix)).map(([dest,source])=>[dest.slice(prefix.length),source]), ...files.map(f => [f.rel, f.source]),
    ...modFiles.filter(f=>f.dest.startsWith(prefix)).map(f=>[f.dest.slice(prefix.length),f.source])]
    .map(([rel,source])=>[rel,fs.readFileSync(path.join(root,source),'utf8')]));
  // Match the build-injected pure helper even when host.js itself is mocked.
  sources.set('exec-admission.js',fs.readFileSync(path.join(root,'src/integration/herdr/exec-admission.js'),'utf8'));
  sources.set('plugins/index.js', indexSource(ids));
  sources.set('plugins/where.js', whereSource(mod));
  const synthetic = values => new vm.SyntheticModule(Object.keys(values), function () {
    for (const [k, v] of Object.entries(values)) this.setExport(k, v);
  }, { context });
  // Host functions a test did not fake fail loudly if a plugin calls them.
  const stub = name => () => { throw Error(`host.${name} is not faked in this test`); };
  const HOST = ['exec', 'hc', 'window', 'spaces', 'panes', 'terminals', 'machines', 'shared', 'setShared', 'appHome', 'readTextFile', 'writeTextFile', 'notify', 'openOverlay', 'closeOverlay', 'layout', 'run', 'checking', 'nextCommand'];
  const cache = new Map([['host.js', synthetic({ ...Object.fromEntries(HOST.map(n => [n, stub(n)])), checking:()=>true, ...host })]]);
  cache.set('websocket', synthetic({ WebSocket:{ connect:stub('WebSocket.connect') } }));
  for (let [name, value] of Object.entries(modules)) {
    if (typeof value === 'string') sources.set(name, fs.readFileSync(path.join(root, value), 'utf8'));
    else {
      // Shared passive scroll decorations use these value builders. Individual
      // fixtures can override them when asserting native gradient/path details.
      if(name==='gpui-kit') {
        let pathBuilder;pathBuilder=new Proxy({},{get:(_o,key)=>key==='build'?()=>({}):()=>pathBuilder});
        value={Background:{linear_gradient:(angle,from,to)=>({angle,from,to,color_space(space){this.space=space;return this;}})},...value,
          PathBuilder:{fill:()=>pathBuilder,...value.PathBuilder}};
      }
      if(name==='ui.js') value=withKitUi(value,modules['gpui-kit']?.div);
      if(name==='gpui-base' && value.h_flex) value={
        HoverCard:{new:id=>value.h_flex().id(id)},Popup:{new:(id,trigger)=>value.h_flex().id(id).child(trigger)},
        Scrollbar:{vertical:id=>value.h_flex().target(id)},...value,
        Popover:value.Popover?.new?value.Popover:{new:id=>value.h_flex().id(id)}};
      cache.set(name, synthetic(value));
    }
  }
  const load = rel => {
    if (!cache.has(rel)) {
      if (!sources.has(rel)) throw Error(`Not packaged for the test: ${rel}`);
      cache.set(rel, new vm.SourceTextModule(sources.get(rel), { context, identifier: rel }));
    }
    return cache.get(rel);
  };
  const main = new vm.SourceTextModule(entry, { context, identifier: '__entry__.js' });
  await main.link((specifier, from) => load(specifier.startsWith('.') ? path.posix.normalize(path.posix.join(path.posix.dirname(from.identifier), specifier)) : specifier));
  await main.evaluate();
  return main.namespace;
}

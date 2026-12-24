// Guards the Git View split: main.js keeps lifecycle, owner adapters and
// one-line delegates; extracted modules are small, stateless, view-first
// functions that never reach the native host module directly.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {pluginLayout} from '../tools/plugins.mjs';
import {GIT_VIEW_MODULES} from './support/git-scroll-modules.mjs';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const dir=path.join(root,'src/plugins/git/mod');
const read=name=>fs.readFileSync(path.join(dir,name),'utf8');
const stats=name=>{const text=read(name);return {text,lines:text.split('\n').length,bytes:Buffer.byteLength(text)};};

const main=stats('main.js');
assert.ok(main.lines<=600&&main.bytes<=36*1024,`main.js stays lifecycle and delegates only (${main.lines} lines, ${main.bytes} bytes)`);

const onDisk=fs.readdirSync(dir).filter(name=>name.endsWith('.js'));
const config=JSON.parse(fs.readFileSync(path.join(root,'customization.json'),'utf8'));
const packaged=new Set(pluginLayout(root,config).modFiles.filter(f=>f.dest.startsWith('mods/custom-changes/')).map(f=>path.posix.basename(f.dest)));
let delegates=0;
for(const name of GIT_VIEW_MODULES) {
  assert.ok(onDisk.includes(name),`${name} exists`);
  assert.ok(packaged.has(name),`${name} is packaged into custom-changes`);
  const {text,lines,bytes}=stats(name);
  assert.ok(lines<=400&&bytes<=30*1024,`${name} stays focused (${lines} lines, ${bytes} bytes)`);
  assert.doesNotMatch(text,/from\s+['"]herdr['"]/,`${name} reaches the host only through ./host.js`);
  assert.doesNotMatch(text,/^(?:let|var)\s/m,`${name} keeps no module state; state stays on the View and its owners`);
  assert.doesNotMatch(text,/\bthis\b(?=[.,);}\]])/,`${name} takes the View explicitly, never through this`);
  if(name==='view-shared.js')continue;
  const alias=new RegExp(`^import \\* as (\\w+) from '\\./${name.replace('.','\\.')}';$`,'m').exec(main.text)?.[1];
  assert.ok(alias,`main.js imports ${name} as one namespace`);
  for(const [,fn] of text.matchAll(/^export (?:async )?function (\w+)\(self\b/gm)) {
    // The delegate keeps this.name(...) dispatch for callers and fixtures.
    assert.ok(main.text.includes(`  ${fn}(...a){return ${alias}.${fn}(this,...a);}`),`main.js delegates ${fn} to ${name}`);
    assert.ok(!new RegExp(`^  (?:async )?${fn}\\((?!\\.\\.\\.a\\))`,'m').test(main.text),`main.js has no second ${fn} implementation`);
    delegates++;
  }
  assert.doesNotMatch(text,/^export (?!(?:async )?function \w+\(self\b)/m,`${name} exports only view-first functions`);
}
assert.ok(delegates>=85,`every moved method is delegated (${delegates})`);
const shared=read('view-shared.js');
for(const symbol of ['CONTROLLER_CONTEXT','BASE_CONTEXT'])assert.match(shared,new RegExp(`export const ${symbol}=Symbol\\(`),`${symbol} has one shared identity`);
console.log(`PASS Git View modules: main.js ${main.lines} lines/${main.bytes} bytes, ${GIT_VIEW_MODULES.length} focused modules, ${delegates} delegates, no host or module state`);

// Opt-in native proof: Settings > Updates and Machines with made-up update state, in an
// isolated App/Core home (own HERDR_APP_HOME, app ID and Core session, stopped in finally).
// No real update can run: the Settings host is a fixture whose update worker, hc and update
// facts are synthetic; launch requests are answered without running anything.
// It never touches the person's running Herdr. Usage (Windows):
//   node tests/features/update-primary-native.mjs --run --output .artifacts/up/a
//   node tests/features/update-primary-native.mjs --run --output .artifacts/up/b --baseline <ref>
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {spawn, execFileSync} from 'node:child_process';
import {build, project} from '../../tools/build.mjs';
import {deploy} from '../../tools/deploy.mjs';
assert.ok(process.platform === 'win32' && process.argv.includes('--run'), 'Explicit Windows --run required');
const arg = (key, fallback) => { const i = process.argv.indexOf(key); return i < 0 ? fallback : process.argv[i + 1]; };
const output = path.resolve(arg('--output')), baseline = arg('--baseline', null);
const appBin = path.resolve(process.env.HERDR_APP_BIN || path.join(process.env.LOCALAPPDATA, 'Programs/herdr-app/herdr-app.exe'));
const coreBin = path.resolve(process.env.HERDR_CORE_BIN || path.join(process.env.LOCALAPPDATA, 'Programs/herdr-core/herdr-core.exe'));
fs.mkdirSync(output, {recursive: true});
const root = fs.mkdtempSync(path.join(output, 'r-')), home = path.join(root, 'h');
const session = `test-update-primary-${process.pid}-${Date.now()}`;
const env = {...process.env, HERDR_APP_HOME: home, USERPROFILE: home, LOCALAPPDATA: path.join(root, 'local'), APPDATA: path.join(root, 'roam'),
  XDG_STATE_HOME: path.join(root, 'state'), XDG_CONFIG_HOME: path.join(root, 'config'), HC_SESSION: session,
  HERDR_APP_ID: 'herdr-disposable-update-primary', HERDR_RELEASES_URL: 'http://127.0.0.1:1'};
for (const k of ['HC_TERMINAL_ID', 'HC_PARENT', 'HC_ADDRESS', 'HC_TERMINAL_SOCKET', 'HC_SCOPE', 'GH_TOKEN', 'GITHUB_TOKEN']) delete env[k];
for (const dir of [home, env.LOCALAPPDATA, env.APPDATA]) fs.mkdirSync(dir, {recursive: true});
const put = (rel, value) => { const file = path.join(home, rel); fs.mkdirSync(path.dirname(file), {recursive: true}); fs.writeFileSync(file, typeof value === 'string' ? value : JSON.stringify(value, null, 2)); };

let source = project;
if (baseline) {
  source = path.join(root, 'baseline'); fs.mkdirSync(source);
  const tar = path.join(root, 'baseline.tar');
  execFileSync('git', ['archive', '--format=tar', '-o', tar, baseline], {cwd: project});
  execFileSync(path.join(process.env.SystemRoot, 'System32/tar.exe'), ['-xf', tar, '-C', source]);
}
const {output: built} = build(source); deploy(built, home, {repair: false});
put('settings.json', {core: coreBin, telemetry: false, zoom: 1});
put('shared.json', {layout: 'Custom', 'frame.welcomed': 'skipped', 'custom.plugins': {git: {enabled: false}, files: {enabled: false}, usage: {enabled: false}, crew: {enabled: false}}});
const version = execFileSync(appBin, ['--version'], {encoding: 'utf8'}).trim();
const release = version.match(/\d+\.\d+\.\d+/)?.[0];
if (release) put('update-notes.json', {last_run: release, presented: [release]});

// Settings runs its real renderer over a fixture host: made-up update facts, frozen
// update snapshots, and a worker/hc that never run anything.
const dir = path.join(home, 'mods/custom-settings');
fs.renameSync(path.join(dir, 'host.js'), path.join(dir, 'native-host.js'));
fs.renameSync(path.join(dir, 'main.js'), path.join(dir, 'production.js'));
put('mods/custom-settings/host.js', `export * from './native-host.js';export {updates,shared,setShared,exec,hc,checking} from './fixture.js';`);
const now = Date.now(), sha = 'a1b2c3d'.padEnd(40, '0');
const scenarios = {
  available: {section: 'updates',
    updates: {app: {version: '0.1.21', updates: true, ready: '0.1.22'}, core: {version: '0.1.23', ready: '0.1.24'}},
    custom: {revision: sha, check: {checked: now, attempted: now, available: true}},
    plugins: {check: {checked: now, completed: now, known: true, machines: [null]}, rows: [{id: 'crew', name: 'Crew', machine: null, known: true, pending: true}]}},
  busy: {section: 'updates',
    updates: {app: {version: '0.1.21', updates: true}, core: {version: '0.1.23', updating: true}, checking: true},
    custom: {revision: sha, locked: true, job: {state: 'running', started: now, deadline: now + 3600000, token: 't'}, check: {checked: now, attempted: now, available: true}},
    plugins: {check: {checked: now, completed: now, known: true, machines: [null]}, rows: [{id: 'crew', name: 'Crew', machine: null, known: true, pending: true}], scan: {expires: now + 3600000}}},
  failed: {section: 'updates',
    updates: {app: {version: '0.1.21', updates: true}, core: {version: '0.1.23', error: 'download refused'}, checked: Math.floor(now / 1000)},
    custom: {revision: sha, job: {state: 'failed', error: 'merge refused', finished: now}, check: {checked: now - 10, attempted: now - 10, available: true}},
    plugins: {check: {checked: now, completed: now, known: true, machines: [null]}, rows: [{id: 'crew', name: 'Crew', machine: null, known: true, outcome: 'failed', failure: 'update'}]}},
  current: {section: 'updates',
    updates: {app: {version: '0.1.21', updates: true}, core: {version: '0.1.23'}, checked: Math.floor(now / 1000)},
    custom: {revision: sha, check: {checked: now, attempted: now, available: false}},
    plugins: {check: {checked: now, completed: now, known: true, machines: [null]}, rows: [{id: 'crew', name: 'Crew', machine: null, known: true}]}},
};
const machinesBase = {section: 'machines',
  updates: {app: {version: '0.1.21', updates: true}, core: {version: '0.1.23'}},
  custom: {revision: sha, check: {checked: now, attempted: now, available: false}},
  plugins: {check: {checked: now, completed: now, known: true, machines: [null]}, rows: []}};
scenarios.machines = machinesBase;
// Busy: pc2's Update is running (set on the view only; machineAction never runs).
scenarios['machines-busy'] = {...machinesBase, init: "this.machineBusy={pc2:'update'};"};
scenarios['machines-remove'] = {...machinesBase, init: "this.machineEdit={machine:'lab',action:'rm',name:'lab'};"};
const fixture = s => `import * as native from './native-host.js';
const F=${JSON.stringify(s)};
const frozen={'custom.customization-update':F.custom,'custom.plugin-updates':F.plugins};
export const updates=()=>({checks:true,checking:false,checked:null,...F.updates,app:{...F.updates.app},core:{...F.updates.core}});
export const shared=key=>key in frozen?frozen[key]:native.shared(key);
export const setShared=(key,value)=>{if(!(key in frozen))native.setShared(key,value);};
export const checking=()=>false;
// The update worker never runs: every request gets the frozen snapshot back.
export const exec=async()=>({code:0,stdout:JSON.stringify(F.custom),stderr:''});
export const hc=async args=>args[0]==='machine'&&args[1]==='ls'?{code:0,stdout:JSON.stringify({machines:[{name:'pc2',target:'pc2',state:'connected',version:'0.1.21'},{name:'lab',target:'lab',state:'connected',version:'0.1.23'}]}),stderr:''}:{code:1,stdout:'',stderr:'fixture'};`;
const app = args => execFileSync(appBin, args, {env, encoding: 'utf8', timeout: 20000}), sleep = ms => new Promise(r => setTimeout(r, ms));
const status = () => JSON.parse(app(['status']));
const receipt = {version, baseline, home, session, frames: [], errors: {}};
let child = null, log = null;
const launch = async name => {
  log = fs.openSync(path.join(root, `app-${name}.log`), 'w');
  child = spawn(appBin, [], {env, stdio: ['ignore', log, log]});
  for (let n = 0; n < 150; n++) { await sleep(200); assert.equal(child.exitCode, null, 'Disposable app exited'); try { if (status().layout) break; } catch {} }
  await sleep(2000);
};
const quit = async () => { try { app(['do', 'app.quit']); } catch {} await sleep(800); if (child && child.exitCode === null) { child.kill(); await sleep(500); } if (log != null) { fs.closeSync(log); log = null; } child = null; };
try {
  for (const [name, s] of Object.entries(scenarios)) {
    put('mods/custom-settings/fixture.js', fixture(s));
    put('mods/custom-settings/main.js', `import Production from './production.js';export default class Fixture extends Production{init(p,cx){super.init(p,cx);this.section=${JSON.stringify(s.section)};${s.init ?? ''}}}`);
    await launch(name);
    app(['do', 'mod.open', '--name', 'custom-settings']); await sleep(1800);
    const file = path.join(root, `${name}.png`); app(['shot', file]); receipt.frames.push(file);
    receipt.errors[name] = status().errors ?? [];
    await quit();
  }
} finally {
  await quit();
  try { receipt.coreStop = execFileSync(coreBin, ['server', 'stop'], {env, encoding: 'utf8', timeout: 10000}).trim(); } catch (e) { receipt.coreStop = String(e.status ?? e.message); }
  fs.writeFileSync(path.join(root, 'receipt.json'), JSON.stringify(receipt, null, 2));
}
console.log(JSON.stringify({root, frames: receipt.frames.map(f => path.basename(f)), errors: receipt.errors, coreStop: receipt.coreStop}, null, 2));

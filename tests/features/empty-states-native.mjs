// Opt-in native proof of Custom's empty states in an isolated App/Core home:
// its own HERDR_APP_HOME, app ID and Core session, stopped in finally. It never
// touches the person's running Herdr. Usage (Windows):
//   node tests/features/empty-states-native.mjs --run --output .artifacts/e/a   (keep it short: the app socket path is limited)
//   node tests/features/empty-states-native.mjs --run --output .artifacts/e/b --baseline <ref>
//   ... --machines   synthetic machine list for Spaces (real renderer, fixture host data)
//   ... --keep       leave one isolated window open for a person to look at; prints how to stop it
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {spawn, execFileSync} from 'node:child_process';
import {build, project} from '../../tools/build.mjs';
import {deploy} from '../../tools/deploy.mjs';
assert.ok(process.platform === 'win32' && process.argv.includes('--run'), 'Explicit Windows --run required');
const arg = (key, fallback) => { const i = process.argv.indexOf(key); return i < 0 ? fallback : process.argv[i + 1]; };
const output = path.resolve(arg('--output')), baseline = arg('--baseline', null), machinesFixture = process.argv.includes('--machines'), keep = process.argv.includes('--keep');
const appBin = path.resolve(process.env.HERDR_APP_BIN || path.join(process.env.LOCALAPPDATA, 'Programs/herdr-app/herdr-app.exe'));
const coreBin = path.resolve(process.env.HERDR_CORE_BIN || path.join(process.env.LOCALAPPDATA, 'Programs/herdr-core/herdr-core.exe'));
fs.mkdirSync(output, {recursive: true});
const root = fs.mkdtempSync(path.join(output, 'r-')), home = path.join(root, 'h'), control = path.join(root, 'control');
const session = `test-empty-states-${process.pid}-${Date.now()}`;
const env = {...process.env, HERDR_APP_HOME: home, USERPROFILE: home, LOCALAPPDATA: path.join(root, 'local'), APPDATA: path.join(root, 'roam'),
  XDG_STATE_HOME: path.join(root, 'state'), XDG_CONFIG_HOME: path.join(root, 'config'), HC_SESSION: session,
  HERDR_APP_ID: 'herdr-disposable-empty-states', HERDR_RELEASES_URL: 'http://127.0.0.1:1'};
for (const k of ['HC_TERMINAL_ID', 'HC_PARENT', 'HC_ADDRESS', 'HC_TERMINAL_SOCKET', 'HC_SCOPE', 'GH_TOKEN', 'GITHUB_TOKEN']) delete env[k];
for (const dir of [home, env.LOCALAPPDATA, env.APPDATA]) fs.mkdirSync(dir, {recursive: true});
fs.writeFileSync(control, 'expanded');
const put = (rel, value) => { const file = path.join(home, rel); fs.mkdirSync(path.dirname(file), {recursive: true}); fs.writeFileSync(file, typeof value === 'string' ? value : JSON.stringify(value, null, 2)); };

// The package under test: this checkout, or a baseline commit exported beside the run.
let source = project;
if (baseline) {
  source = path.join(root, 'baseline');fs.mkdirSync(source);
  const tar = path.join(root, 'baseline.tar');
  execFileSync('git', ['archive', '--format=tar', '-o', tar, baseline], {cwd: project});
  execFileSync(path.join(process.env.SystemRoot, 'System32/tar.exe'), ['-xf', tar, '-C', source]);
}
const {output: built} = build(source); deploy(built, home, {repair: false});
put('settings.json', {core: coreBin, telemetry: false, zoom: 1});
put('shared.json', {layout: 'Custom', 'frame.welcomed': 'skipped', 'custom.plugins': {git: {enabled: true}, files: {enabled: true}, usage: {enabled: false}, crew: {enabled: false}}});
const version = execFileSync(appBin, ['--version'], {encoding: 'utf8'}).trim();
const release = version.match(/\d+\.\d+\.\d+/)?.[0];
if (release) put('update-notes.json', {last_run: release, presented: [release]});

if (machinesFixture) {
  // Real Spaces renderer; only its host data is synthetic: three machines, no spaces.
  const dir = path.join(home, 'mods/custom-spaces');
  fs.renameSync(path.join(dir, 'host.js'), path.join(dir, 'native-host.js'));
  fs.renameSync(path.join(dir, 'main.js'), path.join(dir, 'spaces-view.js'));
  put('mods/custom-spaces/fixture.js', `export let phase='expanded';export const setPhase=p=>phase=p;
const remote=()=>[{name:'pc2',state:'connected'},{name:'lab',state:phase==='disconnected'?'unreachable':'connected'}];
export const machineList=()=>[{name:null,layout:'ready'},{name:'pc2',layout:'ready'},{name:'lab',layout:phase==='loading'?'loading':phase==='disconnected'?'unavailable':'ready'}];
export const machineLs=()=>({code:0,stdout:JSON.stringify({machines:remote()})});`);
  put('mods/custom-spaces/host.js', `export * from './native-host.js';import {machineList,machineLs} from './fixture.js';
export const spaces=()=>[];export const machines=machineList;export const hc=async args=>args[0]==='machine'?machineLs():{code:1,stdout:''};`);
  put('mods/custom-spaces/main.js', `import Spaces from './spaces-view.js';import {readTextFile,setShared} from './host.js';import {setPhase} from './fixture.js';
export default class Fixture extends Spaces{init(p,cx){super.init?.(p,cx);cx.timer.every(100,cx=>cx.spawn(async view=>{const phase=(await readTextFile(${JSON.stringify(control)})).trim();if(this.fixturePhase===phase)return;this.fixturePhase=phase;setPhase(phase);
 this.folded=new Set(phase==='collapsed'?[null,'pc2','lab']:phase==='mixed'?['pc2']:[]);this.refreshMachines(view);view.notify();setShared('fixture.spaces',{phase});}));}}`);
}

if (!machinesFixture) {
  const dir = path.join(home, 'mods/custom-empty-gallery');fs.mkdirSync(dir, {recursive: true});
  for (const f of ['ui.js', 'host.js', 'compatibility.js', 'exec-admission.js', 'exec-clock.js', 'identity.js']) if (fs.existsSync(path.join(home, 'mods/custom-settings', f))) fs.copyFileSync(path.join(home, 'mods/custom-settings', f), path.join(dir, f));
  put('mods/custom-empty-gallery/mod.json', {place: 'none', overlay: {width: 760, height: 420}});
  put('mods/custom-empty-gallery/main.js', `import {View,div} from 'gpui-kit';import {h_flex,v_flex} from 'gpui-base';import {theme} from './host.js';import * as ui from './ui.js';
const I=n=>'mods/custom-workspace-chrome/'+n+'.svg';
const items=[['No results','search'],['No folders','folder'],['No terminals enabled','terminal'],['No other machines','server'],['No usage accounts',null,'mods/custom-settings/gauge.svg'],['Loading…','spinner',null,true]];
export default class Gallery extends View{render(){const t=theme();return v_flex().size_full().p(20).gap(12).bg(t.background).text_color(t.foreground)
 .child(div().text_size(13).text_color(t.muted).child('Shared empty-state component as used by existing views (fixture view, real ui.js)'))
 .child(h_flex().flex_wrap().gap(12).children(items.map(([title,icon,asset,loading],i)=>div().id('g'+i).w(228).h(150).rounded(8).border_1().border_color(t.border)
  .child(ui.emptyState(t,{id:'e'+i,title,icon:asset??I(icon),loading:Boolean(loading)})))));}}`);
}
const app = args => execFileSync(appBin, args, {env, encoding: 'utf8', timeout: 20000}), sleep = ms => new Promise(r => setTimeout(r, ms));
const status = () => JSON.parse(app(['status']));
const receipt = {version, baseline, machinesFixture, home, session, frames: [], checks: {}};
let child = null, log = null;
const launch = async () => {
  log = fs.openSync(path.join(root, `app-${receipt.frames.length}.log`), 'w');
  child = spawn(appBin, [], {env, stdio: ['ignore', log, log]});
  for (let n = 0; n < 150; n++) { await sleep(200); assert.equal(child.exitCode, null, 'Disposable app exited'); try { if (status().layout) break; } catch {} }
  await sleep(2500);
};
const quit = async () => { try { app(['do', 'app.quit']); } catch {} await sleep(800); if (child && child.exitCode === null) { child.kill(); await sleep(500); } if (log != null) { fs.closeSync(log); log = null; } };
const shot = async (name, settle = 700) => { await sleep(settle); const file = path.join(root, `${name}.png`); app(['shot', file]); receipt.frames.push(file); return file; };
const shownSpace = () => status().space ?? null;
const doCmd = (command, args = {}) => app(['do', command, ...Object.entries(args).flatMap(([k, v]) => [`--${k}`, String(v)])]);
if (keep) {
  // A window for a person: detached, never quit by this script.
  const out = fs.openSync(path.join(root, 'app-keep.log'), 'w');
  const kept = spawn(appBin, [], {env, stdio: ['ignore', out, out], detached: true}); kept.unref();
  for (let n = 0; n < 150; n++) { await sleep(200); try { if (status().layout) break; } catch {} }
  await sleep(2500);
  const file = path.join(root, 'keep.png'); app(['shot', file]);
  const info = {pid: kept.pid, home, session, appId: env.HERDR_APP_ID, shot: file, status: status(),
    stop: `HERDR_APP_HOME='${home}' '${appBin}' do app.quit; HC_SESSION='${session}' '${coreBin}' server stop`};
  fs.writeFileSync(path.join(root, 'keep.json'), JSON.stringify(info, null, 2));
  console.log(JSON.stringify(info, null, 2));
  process.exit(0);
}
try {
  await launch();
  receipt.status = status();
  if (machinesFixture) {
    for (const phase of ['expanded', 'collapsed', 'mixed', 'loading', 'disconnected']) { fs.writeFileSync(control, phase); await shot(`machines-${phase}`, 1200); }
    doCmd('layout.resize', {id: 'sidebar', px: 180}); fs.writeFileSync(control, 'expanded'); await shot('machines-narrow', 1200);
  } else {
    await shot('dark-wide', 1500);
    doCmd('layout.resize', {id: 'sidebar', px: 180}); await shot('dark-narrow');
    // Custom is a dark theme; light means the picker's paper theme in light appearance.
    put('settings.json', {core: coreBin, telemetry: false, zoom: 1, appearance: 'light'}); await sleep(800); doCmd('app.theme', {name: 'paper'}); await shot('light-narrow', 1200);
    doCmd('layout.resize', {id: 'sidebar', px: 248}); await shot('light-wide');
    put('settings.json', {core: coreBin, telemetry: false, zoom: 1, appearance: 'dark'}); await sleep(800); doCmd('app.theme', {name: 'Custom'}); await sleep(800);
    // The shared component as its existing consumers use it, drawn by the packaged
    // ui.js of this build (a fixture view, not those dialogs themselves).
    try { doCmd('mod.open', {name: 'custom-empty-gallery'}); await shot('gallery', 1200); doCmd('mod.open', {name: 'custom-empty-gallery'}); await sleep(500); } catch (e) { receipt.checks.gallery = String(e.message).slice(0, 200); }
    // Focus: a new space must take the main area and the keyboard, then give it back.
    doCmd('space.new', {name: 'Proof'}); await sleep(2500);
    receipt.checks.withSpace = {space: shownSpace(), focusedPane: status().focused_pane ?? null};
    await shot('with-space', 300);
    doCmd('space.close', {confirmed: true}); await sleep(2000);
    receipt.checks.afterClose = {space: shownSpace()};
    await shot('after-close', 300);
    // Startup: restart with a space open; the terminal area must come back, not the empty block.
    doCmd('space.new', {name: 'Restart'}); await sleep(2500);
    await quit(); await launch();
    receipt.checks.restartWithSpace = {space: shownSpace(), focusedPane: status().focused_pane ?? null};
    await shot('restart-with-space', 300);
  }
  receipt.errors = status().errors ?? [];
} finally {
  await quit();
  receipt.stopped = !child || child.exitCode !== null || child.signalCode !== null;
  try { receipt.coreStop = execFileSync(coreBin, ['server', 'stop'], {env, encoding: 'utf8', timeout: 10000}).trim(); } catch (e) { receipt.coreStop = String(e.status ?? e.message); }
  fs.writeFileSync(path.join(root, 'receipt.json'), JSON.stringify(receipt, null, 2));
}
assert.ok(receipt.stopped, 'Disposable app stopped');
console.log(JSON.stringify({root, frames: receipt.frames.map(f => path.basename(f)), checks: receipt.checks, errors: receipt.errors, coreStop: receipt.coreStop}, null, 2));

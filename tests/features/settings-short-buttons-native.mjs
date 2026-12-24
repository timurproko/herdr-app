// Opt-in native proof: Settings > Alerts (Play) and Privacy (Show, Hide) in an isolated
// App/Core home (own HERDR_APP_HOME, app ID and Core session, stopped in finally).
// Nothing is clicked, so no sound plays and no telemetry setting changes.
// It never touches the person's running Herdr. Usage (Windows):
//   node tests/features/settings-short-buttons-native.mjs --run --output .artifacts/play-size/a
//   node tests/features/settings-short-buttons-native.mjs --run --output .artifacts/play-size/b --baseline <ref>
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
const session = `test-short-buttons-${process.pid}-${Date.now()}`;
const env = {...process.env, HERDR_APP_HOME: home, USERPROFILE: home, LOCALAPPDATA: path.join(root, 'local'), APPDATA: path.join(root, 'roam'),
  XDG_STATE_HOME: path.join(root, 'state'), XDG_CONFIG_HOME: path.join(root, 'config'), HC_SESSION: session,
  HERDR_APP_ID: 'herdr-disposable-short-buttons', HERDR_RELEASES_URL: 'http://127.0.0.1:1'};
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
// Sounds stay off: nothing plays even if a notification fired.
put('settings.json', {core: coreBin, telemetry: false, zoom: 1, sounds: {enabled: false}});
put('shared.json', {layout: 'Custom', 'frame.welcomed': 'skipped', 'custom.plugins': {git: {enabled: false}, files: {enabled: false}, usage: {enabled: false}, crew: {enabled: false}}});
const version = execFileSync(appBin, ['--version'], {encoding: 'utf8'}).trim();
const release = version.match(/\d+\.\d+\.\d+/)?.[0];
if (release) put('update-notes.json', {last_run: release, presented: [release]});

const dir = path.join(home, 'mods/custom-settings');
fs.renameSync(path.join(dir, 'main.js'), path.join(dir, 'production.js'));
const scenarios = {alerts: {section: 'alerts'}, privacy: {section: 'privacy'}, 'privacy-open': {section: 'privacy', init: 'this.showData=true;'}};
const app = args => execFileSync(appBin, args, {env, encoding: 'utf8', timeout: 20000}), sleep = ms => new Promise(r => setTimeout(r, ms));
const status = () => JSON.parse(app(['status']));
const receipt = {version, baseline, home, session, frames: [], errors: {}};
let child = null, log = null;
const launch = async name => {
  log = fs.openSync(path.join(root, `app-${name}.log`), 'w');
  child = spawn(appBin, [], {env, stdio: ['ignore', log, log]});
  receipt.pids = [...(receipt.pids ?? []), child.pid];
  for (let n = 0; n < 150; n++) { await sleep(200); assert.equal(child.exitCode, null, 'Disposable app exited'); try { if (status().layout) break; } catch {} }
  await sleep(2000);
};
const quit = async () => { try { app(['do', 'app.quit']); } catch {} await sleep(800); if (child && child.exitCode === null) { child.kill(); await sleep(500); } if (log != null) { fs.closeSync(log); log = null; } child = null; };
try {
  for (const [name, s] of Object.entries(scenarios)) {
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
console.log(JSON.stringify({root, frames: receipt.frames.map(f => path.basename(f)), errors: receipt.errors, coreStop: receipt.coreStop, pids: receipt.pids}, null, 2));

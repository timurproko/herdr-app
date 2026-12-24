// Opt-in native preview of the account's Copilot token periods in an isolated App/Core
// home: its own HERDR_APP_HOME, app ID and Core session, stopped in finally. It never
// touches the person's running Herdr (mouse moves go only to the disposable window, found
// by its own process id). Quota reports are made up. This computer's token numbers come
// through the real path: made-up Copilot CLI and a1 stores in the isolated home, read by the
// packaged workers. A second, made-up computer "Studio" is added to the store's machine list
// only, and its token read is seeded in shared state (no real machine is reached).
//   node tests/features/copilot-tokens-native.mjs --run --output .artifacts/ct/a
//   ... --keep   leave one isolated window open for a person; prints how to stop it
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import {spawn, execFileSync} from 'node:child_process';
import {createRequire} from 'node:module';
import {build, project} from '../../tools/build.mjs';
import {deploy} from '../../tools/deploy.mjs';
assert.ok(process.platform === 'win32' && process.argv.includes('--run'), 'Explicit Windows --run required');
const {DatabaseSync} = createRequire(import.meta.url)('node:sqlite');
const arg = (key, fallback) => { const i = process.argv.indexOf(key); return i < 0 ? fallback : process.argv[i + 1]; };
const output = path.resolve(arg('--output')), keep = process.argv.includes('--keep');
const appBin = path.resolve(process.env.HERDR_APP_BIN || path.join(process.env.LOCALAPPDATA, 'Programs/herdr-app/herdr-app.exe'));
const coreBin = path.resolve(process.env.HERDR_CORE_BIN || path.join(process.env.LOCALAPPDATA, 'Programs/herdr-core/herdr-core.exe'));
fs.mkdirSync(output, {recursive: true});
const root = fs.mkdtempSync(path.join(output, 'r-')), home = path.join(root, 'h');
const session = `test-copilot-tokens-${process.pid}-${Date.now()}`;
const env = {...process.env, HERDR_APP_HOME: home, USERPROFILE: home, HOME: home, LOCALAPPDATA: path.join(root, 'local'), APPDATA: path.join(root, 'roam'),
  XDG_STATE_HOME: path.join(root, 'state'), XDG_CONFIG_HOME: path.join(root, 'config'), HC_SESSION: session,
  HERDR_APP_ID: 'herdr-disposable-copilot-tokens', HERDR_RELEASES_URL: 'http://127.0.0.1:1'};
for (const k of ['HC_TERMINAL_ID', 'HC_PARENT', 'HC_ADDRESS', 'HC_TERMINAL_SOCKET', 'HC_SCOPE', 'GH_TOKEN', 'GITHUB_TOKEN', 'COPILOT_GITHUB_TOKEN', 'GH_HOST', 'COPILOT_GH_HOST', 'COPILOT_HOME', 'CLAUDE_CONFIG_DIR', 'CODEX_HOME'])
  delete env[k];
for (const dir of [home, env.LOCALAPPDATA, env.APPDATA]) fs.mkdirSync(dir, {recursive: true});
const put = (rel, value) => { const file = path.join(home, rel); fs.mkdirSync(path.dirname(file), {recursive: true}); fs.writeFileSync(file, typeof value === 'string' ? value : JSON.stringify(value, null, 2)); };

const {output: built} = build(project); deploy(built, home, {repair: false});
put('settings.json', {core: coreBin, telemetry: false, zoom: 1});
const version = execFileSync(appBin, ['--version'], {encoding: 'utf8'}).trim();
const release = version.match(/\d+\.\d+\.\d+/)?.[0];
if (release) put('update-notes.json', {last_run: release, presented: [release]});

const unpack = file => { const packed = fs.readFileSync(file, 'utf8'), payload = packed.match(/Buffer\.from\('([A-Za-z0-9+/=]+)','base64'\)/)?.[1];
  return payload ? zlib.gunzipSync(Buffer.from(payload, 'base64')).toString('utf8') : packed; };
const repack = (file, source, note) => fs.writeFileSync(file, `// ${note}\neval(require('node:zlib').gunzipSync(Buffer.from('${zlib.gzipSync(source, {level: 9}).toString('base64')}','base64')).toString('utf8'));\n`);
// The packed quota bridge with only its reports replaced by made-up ones.
const bridge = path.join(home, 'mods/custom-usage/bridge.cjs'), bridgeSource = unpack(bridge), entry = ':collect(request)).then(';
assert.equal(bridgeSource.split(entry).length, 2, 'Bridge entry point found once');
const days = n => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);
function quotaReports(credits) {
  repack(bridge, bridgeSource.replace(entry, ':previewCollect(request)).then(') + `
async function previewCollect(request) {
  const now = Date.now(), at = new Date(now).toISOString();
  return {reports: [
    {id:'claude:preview',sourceId:'claude',sourceLabel:'Claude',account:{id:'claude-sample',email:'sample@example.test',label:'sample@example.test'},fetchedAt:at,
      report:{status:'available',planLabel:'Max',windows:[{id:'session',label:'Session',shortLabel:'5h',usedPct:31,resetsAt:new Date(now+7200000).toISOString()},{id:'weekly',label:'Weekly',shortLabel:'wk',usedPct:12,resetsAt:new Date(now+3*86400000).toISOString()}],balances:[],details:[]}},
    {id:'codex:preview',sourceId:'codex',sourceLabel:'Codex',account:{id:'codex-sample',label:'sample@example.test'},fetchedAt:at,
      report:{status:'available',planLabel:'Pro',windows:[{id:'weekly',label:'Weekly',shortLabel:'wk',usedPct:9,resetsAt:new Date(now+5*86400000).toISOString()}],balances:[],details:[]}},
    {id:'copilot:preview',sourceId:'copilot',sourceLabel:'Copilot',account:{id:'octo-sample',login:'octo-sample',label:'octo-sample'},fetchedAt:at,
      report:{status:'available',planLabel:'Business',resetsAt:'${days(8)}',windows:[],balances:[{id:'ai_credits_used',label:'AI credits',used:${credits},unit:'credits'}],details:[]}}]};
}`, 'Preview transport (made-up quota reports)');
}
// The store's machine list gains made-up machines from shared state; nothing else changes.
const storeFile = path.join(home, 'mods/custom-usage/plugins/usage/store.js'), storeSource = fs.readFileSync(storeFile, 'utf8');
const storeBody = storeSource.split('\n'), importLine = storeBody.findIndex(l => l.startsWith('import ') && l.includes(' machines,'));
assert.ok(importLine >= 0, 'Store imports machines once');
fs.writeFileSync(storeFile, storeBody.map((l, i) => i === importLine ? l : l.replace(/\bmachines\(\)/g, 'previewMachines()')).join('\n') +
  "\nfunction previewMachines(){const extra=shared('preview.machines');return [...machines(),...(Array.isArray(extra)?extra:[])];}\n");

// This computer: made-up Copilot CLI and a1 stores whose calls are all older than 30 days (0 in every period).
const octo = {host: 'https://github.com', login: 'octo-sample'};
(function localStores() {
  const dir = path.join(home, '.copilot'); fs.mkdirSync(dir, {recursive: true});
  fs.writeFileSync(path.join(dir, 'config.json'), JSON.stringify({lastLoggedInUser: octo, loggedInUsers: [octo]}));
  const db = new DatabaseSync(path.join(dir, 'session-store.db')); db.exec('PRAGMA journal_mode=WAL');
  db.exec(`CREATE TABLE assistant_usage_events (id INTEGER PRIMARY KEY AUTOINCREMENT, session_id TEXT NOT NULL, model TEXT NOT NULL, input_tokens INTEGER,
    output_tokens INTEGER, cache_read_tokens INTEGER, cache_write_tokens INTEGER, reasoning_tokens INTEGER, total_nano_aiu INTEGER, created_at TEXT)`);
  db.prepare('INSERT INTO assistant_usage_events (session_id,model,input_tokens,output_tokens,cache_read_tokens,cache_write_tokens,total_nano_aiu,created_at) VALUES (?,?,?,?,?,?,?,?)')
    .run('preview-session', 'preview-model', 900000, 90000, 800000, 0, 1, new Date(Date.now() - 45 * 86400000).toISOString());
  db.close();
  const session = path.join(home, '.a1/agent/sessions/--C--preview--/old.jsonl'), old = Date.now() - 45 * 86400000;
  fs.mkdirSync(path.dirname(session), {recursive: true});
  fs.writeFileSync(session, JSON.stringify({type: 'message', timestamp: new Date(old).toISOString(), message: {role: 'assistant', provider: 'github-copilot', usage: {input: 10, output: 10}, timestamp: old}}) + '\n');
  fs.utimesSync(session, old / 1000, old / 1000);
})();
// Studio, a made-up second computer: its seeded read wins over any real attempt (start in the future).
const starts = (() => [['today', 0], ['7d', 6], ['30d', 29]].map(([id, n]) => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - n); return {id, start: d.toISOString()}; }))();
const periods = values => starts.map((p, i) => ({...p, calls: values[i] ? 40 * (i + 1) : 0, input: Math.round(values[i] * 0.37), output: values[i] - Math.round(values[i] * 0.37), cacheRead: values[i] * 90, cacheWrite: values[i] * 3}));
const part = (tool, values, over = {}) => ({tool, status: 'available', login: 'octo-sample', basis: tool === 'copilot-cli' ? 'cli' : 'only-login', periods: periods(values), ...over});
const future = Date.now() + 365 * 86400000;
const studioRead = at => ({version: 1, workers: {cli: {startedAt: future, at, parts: [part('copilot-cli', [0, 0, 0])]},
  infinitary: {startedAt: future, at, parts: [part('infinitary', [1103214, 6123456, 18402880])]}, sessions: {startedAt: future, at, parts: []}}});
const indexingRead = {version: 1, workers: {sessions: {startedAt: future, at: Date.now(), parts: [{tool: 'a1', status: 'indexing', login: 'octo-sample', basis: 'only-login',
  reason: 'a1 session files are still being indexed; the next refresh continues.', periods: starts}]}}};

const tok = period => JSON.stringify(['copilot:preview', `tokens:${period}`]);
const claudeWeekly = JSON.stringify(['claude:preview', 'weekly']), codexWeekly = JSON.stringify(['codex:preview', 'weekly']);
const stateFor = ({pins, machines = [], studio = null, local = null}) => ({layout: 'Custom', 'frame.welcomed': 'skipped',
  'custom.plugins': {git: {enabled: false}, files: {enabled: true}, usage: {enabled: true}, crew: {enabled: false}},
  'custom.usage.local.preferences': {enabled: true, summary: true, remaining: true, pins, order: ['copilot', 'claude', 'codex']},
  'preview.machines': machines, ...(studio ? {'custom.usage.remote:Studio.copilot-tokens': studio} : {}), ...(local ? {'custom.usage.local.copilot-tokens': local} : {})});

const app = args => execFileSync(appBin, args, {env, encoding: 'utf8', timeout: 20000}), sleep = ms => new Promise(r => setTimeout(r, ms));
const status = () => JSON.parse(app(['status']));
const doCmd = (command, args = {}) => app(['do', command, ...Object.entries(args).flatMap(([k, v]) => [`--${k}`, String(v)])]);
const receipt = {version, home, session, frames: [], checks: {}};
let child = null, log = null;
const launch = async () => {
  log = fs.openSync(path.join(root, `app-${receipt.frames.length}.log`), 'w');
  child = spawn(appBin, [], {env, stdio: ['ignore', log, log]});
  for (let n = 0; n < 150; n++) { await sleep(200); assert.equal(child.exitCode, null, 'Disposable app exited'); try { if (status().layout) break; } catch {} }
  await sleep(7000); // first collection: the token workers read the made-up stores
};
const quit = async () => { try { app(['do', 'app.quit']); } catch {} await sleep(1200); if (child && child.exitCode === null) { child.kill(); await sleep(500); } if (log != null) { fs.closeSync(log); log = null; } };
const shot = async (name, settle = 900) => { await sleep(settle); const file = path.join(root, `${name}.png`); app(['shot', file]); receipt.frames.push(file); return file; };
// A mouse move posted to the disposable window only, never a global pointer move. x and y
// are screenshot pixels, scaled to the window's client size (display scaling).
const hover = (x, y, shotWidth = 1920) => execFileSync('powershell.exe', ['-NoProfile', '-Command', `
Add-Type @'
using System;
using System.Runtime.InteropServices;
public class TokenHover {
 [StructLayout(LayoutKind.Sequential)] public struct Rect { public int L; public int T; public int R; public int B; }
 [DllImport("user32.dll")] public static extern bool GetClientRect(IntPtr window, out Rect rect);
 [DllImport("user32.dll")] public static extern bool PostMessage(IntPtr window, uint message, IntPtr wParam, IntPtr lParam);
}
'@
$p=Get-Process -Id ${child.pid} -ErrorAction Stop
if($p.MainWindowHandle -eq 0) {throw 'Disposable window is unavailable'}
$r=New-Object TokenHover+Rect
[void][TokenHover]::GetClientRect($p.MainWindowHandle,[ref]$r)
$k=$r.R/${shotWidth}
foreach($d in 0,1,2){ $x=[int](${x}*$k)+$d; $y=[int](${y}*$k)
[void][TokenHover]::PostMessage($p.MainWindowHandle,0x0200,[IntPtr]0,[IntPtr](($y -shl 16) -bor ($x -band 65535))); Start-Sleep -Milliseconds 120 }
`], {stdio: 'inherit', timeout: 10000});
const toggleDialog = () => doCmd('mod.open', {name: 'custom-usage'});
const hovers = JSON.parse(arg('--hovers', '{}'));
async function phase(name, {pins, credits = 2157, narrow = false, ...state}) {
  quotaReports(credits); put('shared.json', stateFor({pins, ...state}));
  await launch();
  await shot(`${name}-sidebar`);
  if (narrow) { doCmd('layout.resize', {id: 'sidebar', px: 150}); await shot(`${name}-narrow`); doCmd('layout.resize', {id: 'sidebar', px: 248}); await sleep(500); }
  // Hovers named pins* point at the sidebar widget, the others at the open dialog.
  const points = Object.entries(hovers[name] ?? {}), pointAt = async ([label, [x, y]]) => { hover(x, y); await shot(`${name}-hover-${label}`, 1400); hover(900, 120); await sleep(400); };
  for (const point of points.filter(([label]) => label.startsWith('pins'))) await pointAt(point);
  toggleDialog(); await shot(`${name}-dialog`, 1500);
  for (const point of points.filter(([label]) => !label.startsWith('pins'))) await pointAt(point);
  toggleDialog(); await sleep(500);
  receipt.checks[name] = {errors: status().errors ?? []};
  await quit();
}
const studio = {name: 'Studio', state: 'connected', layout: 'ready'};
if (keep) {
  quotaReports(2157); put('shared.json', stateFor({pins: [claudeWeekly, codexWeekly, tok('7d')], machines: [studio], studio: studioRead(Date.now())}));
  const out = fs.openSync(path.join(root, 'app-keep.log'), 'w');
  const kept = spawn(appBin, [], {env, stdio: ['ignore', out, out], detached: true}); kept.unref();
  for (let n = 0; n < 150; n++) { await sleep(200); try { if (status().layout) break; } catch {} }
  await sleep(7000);
  const file = path.join(root, 'keep.png'); app(['shot', file]);
  const info = {pid: kept.pid, home, session, appId: env.HERDR_APP_ID, shot: file, status: status(),
    stop: `HERDR_APP_HOME='${home}' '${appBin}' do app.quit; HC_SESSION='${session}' '${coreBin}' server stop`};
  fs.writeFileSync(path.join(root, 'keep.json'), JSON.stringify(info, null, 2));
  console.log(JSON.stringify(info, null, 2));
  process.exit(0);
}
try {
  // This computer at 0 plus Studio with usage: the account's total.
  await phase('account', {pins: [claudeWeekly, codexWeekly, tok('7d')], machines: [studio], studio: studioRead(Date.now()), narrow: true});
  // Studio offline: its last value stays, named with its age.
  await phase('offline', {pins: [tok('7d')], machines: [{...studio, state: 'disconnected', layout: 'none'}], studio: studioRead(Date.now() - (2 * 60 + 15) * 60000)});
  // a1 on this computer still indexing: the others' total, marked incomplete.
  await phase('incomplete', {pins: [claudeWeekly, tok('today'), tok('7d')], machines: [studio], studio: studioRead(Date.now()), local: indexingRead});
  // No local record anywhere while AI credits show use: Unknown, not 0.
  await phase('unknown', {pins: [claudeWeekly, tok('7d')]});
} finally {
  await quit();
  receipt.stopped = !child || child.exitCode !== null || child.signalCode !== null;
  try { receipt.coreStop = execFileSync(coreBin, ['server', 'stop'], {env, encoding: 'utf8', timeout: 10000}).trim(); } catch (e) { receipt.coreStop = String(e.status ?? e.message); }
  fs.writeFileSync(path.join(root, 'receipt.json'), JSON.stringify(receipt, null, 2));
}
assert.ok(receipt.stopped, 'Disposable app stopped');
console.log(JSON.stringify({root, frames: receipt.frames.map(f => path.basename(f)), checks: receipt.checks, coreStop: receipt.coreStop}, null, 2));

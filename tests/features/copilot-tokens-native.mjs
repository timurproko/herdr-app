// Opt-in native preview of Copilot CLI token periods in an isolated App/Core home:
// its own HERDR_APP_HOME, app ID and Core session, stopped in finally. It never
// touches the person's running Herdr. Quota reports are made up; the token numbers
// come through the real path: a made-up Copilot CLI store in the isolated home, read
// by the packaged bridge, merged by the store and drawn by the real card and widget.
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

// The packaged bridge, unchanged, with only its quota reports replaced by made-up ones.
// The deployed copy is a gzip transport of the canonical source; unpack it first.
const bridge = path.join(home, 'mods/custom-usage/bridge.cjs'), packed = fs.readFileSync(bridge, 'utf8');
const payload = packed.match(/Buffer\.from\('([A-Za-z0-9+/=]+)','base64'\)/)?.[1];
const source = payload ? zlib.gunzipSync(Buffer.from(payload, 'base64')).toString('utf8') : packed;
const entry = ':collect(request)).then(';
assert.equal(source.split(entry).length, 2, 'Bridge entry point found once');
const days = n => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);
const fixture = `
async function previewCollect(request) {
  const real = await collect(request), now = Date.now(), at = new Date(now).toISOString();
  const reports = [
    {id:'claude:preview',sourceId:'claude',sourceLabel:'Claude',account:{id:'claude-sample',email:'sample@example.test',label:'sample@example.test'},fetchedAt:at,
      report:{status:'available',planLabel:'Max',windows:[{id:'session',label:'Session',shortLabel:'5h',usedPct:31,resetsAt:new Date(now+7200000).toISOString()},{id:'weekly',label:'Weekly',shortLabel:'wk',usedPct:12,resetsAt:new Date(now+3*86400000).toISOString()}],balances:[],details:[]}},
    {id:'codex:preview',sourceId:'codex',sourceLabel:'Codex',account:{id:'codex-sample',label:'sample@example.test'},fetchedAt:at,
      report:{status:'available',planLabel:'Pro',windows:[{id:'weekly',label:'Weekly',shortLabel:'wk',usedPct:9,resetsAt:new Date(now+5*86400000).toISOString()}],balances:[],details:[]}},
    {id:'copilot:preview',sourceId:'copilot',sourceLabel:'Copilot',account:{id:'octo-sample',login:'octo-sample',label:'octo-sample'},fetchedAt:at,
      report:{status:'available',planLabel:'Business',resetsAt:'${days(8)}',windows:[],balances:[{id:'ai_credits_used',label:'AI credits',used:2157,unit:'credits'}],details:[]}}];
  return {reports, ...(real.copilotTokens ? {copilotTokens: real.copilotTokens} : {})};
}`;
// Packed again like the build does: the collector travels as one command-line argument.
const patched = source.replace(entry, ':previewCollect(request)).then(') + fixture;
fs.writeFileSync(bridge, `// Preview transport (made-up quota reports)\neval(require('node:zlib').gunzipSync(Buffer.from('${zlib.gzipSync(patched, {level: 9}).toString('base64')}','base64')).toString('utf8'));\n`);

// A made-up Copilot CLI store: Today 1,103,214; Last 7 days 6,123,456; Last 30 days 18,402,880 tokens.
function copilotHome(users) {
  const dir = path.join(home, '.copilot'); fs.mkdirSync(dir, {recursive: true});
  fs.writeFileSync(path.join(dir, 'config.json'), JSON.stringify({lastLoggedInUser: users[0], loggedInUsers: users}));
  const file = path.join(dir, 'session-store.db');
  if (fs.existsSync(file)) return;
  const db = new DatabaseSync(file); db.exec('PRAGMA journal_mode=WAL');
  db.exec(`CREATE TABLE assistant_usage_events (id INTEGER PRIMARY KEY AUTOINCREMENT, session_id TEXT NOT NULL, model TEXT NOT NULL, input_tokens INTEGER,
    output_tokens INTEGER, cache_read_tokens INTEGER, cache_write_tokens INTEGER, reasoning_tokens INTEGER, total_nano_aiu INTEGER, created_at TEXT)`);
  const midnight = new Date(); midnight.setHours(0, 0, 0, 0);
  const today = new Date(midnight.getTime() + Math.min(3600000, (Date.now() - midnight.getTime()) / 2));
  const day = n => { const d = new Date(midnight); d.setDate(d.getDate() - n); d.setHours(14); return d; };
  const insert = db.prepare('INSERT INTO assistant_usage_events (session_id,model,input_tokens,output_tokens,cache_read_tokens,cache_write_tokens,total_nano_aiu,created_at) VALUES (?,?,?,?,?,?,?,?)');
  for (const [at, input, out, cached] of [[day(45), 9000000, 900000, 0], [day(20), 11500000, 779424, 9000000], [day(3), 4600000, 420242, 3100000], [today, 1000000, 103214, 640000]])
    insert.run('preview-session', 'preview-model', input, out, cached, 0, 1, at.toISOString());
  db.close();
}
const octo = {host: 'https://github.com', login: 'octo-sample'};
const tok = period => JSON.stringify(['copilot:preview', `tokens:${period}`]);
const claudeWeekly = JSON.stringify(['claude:preview', 'weekly']), codexWeekly = JSON.stringify(['codex:preview', 'weekly']);
const stateFor = (pins, order = ['claude', 'codex', 'copilot']) => ({layout: 'Custom', 'frame.welcomed': 'skipped', 'custom.plugins': {git: {enabled: false}, files: {enabled: true}, usage: {enabled: true}, crew: {enabled: false}},
  'custom.usage.local.preferences': {enabled: true, summary: true, remaining: true, pins, order}});

const app = args => execFileSync(appBin, args, {env, encoding: 'utf8', timeout: 20000}), sleep = ms => new Promise(r => setTimeout(r, ms));
const status = () => JSON.parse(app(['status']));
const doCmd = (command, args = {}) => app(['do', command, ...Object.entries(args).flatMap(([k, v]) => [`--${k}`, String(v)])]);
const receipt = {version, home, session, frames: [], checks: {}};
let child = null, log = null;
const launch = async () => {
  log = fs.openSync(path.join(root, `app-${receipt.frames.length}.log`), 'w');
  child = spawn(appBin, [], {env, stdio: ['ignore', log, log]});
  for (let n = 0; n < 150; n++) { await sleep(200); assert.equal(child.exitCode, null, 'Disposable app exited'); try { if (status().layout) break; } catch {} }
  await sleep(6000); // first collection: the bridge reads the made-up store
};
const quit = async () => { try { app(['do', 'app.quit']); } catch {} await sleep(1200); if (child && child.exitCode === null) { child.kill(); await sleep(500); } if (log != null) { fs.closeSync(log); log = null; } };
const shot = async (name, settle = 900) => { await sleep(settle); const file = path.join(root, `${name}.png`); app(['shot', file]); receipt.frames.push(file); return file; };
const toggleDialog = () => doCmd('mod.open', {name: 'custom-usage'});
async function phase(name, {pins, users = [octo], card = false, narrow = false, order}) {
  copilotHome(users); put('shared.json', stateFor(pins, order));
  await launch();
  await shot(`${name}-sidebar`);
  if (narrow) { doCmd('layout.resize', {id: 'sidebar', px: 200}); await shot(`${name}-200`); doCmd('layout.resize', {id: 'sidebar', px: 150}); await shot(`${name}-narrow`); doCmd('layout.resize', {id: 'sidebar', px: 248}); await sleep(500); }
  if (card) { toggleDialog(); await shot(`${name}-dialog`, 1500); toggleDialog(); await sleep(500); }
  receipt.checks[name] = {errors: status().errors ?? []};
  await quit();
}
if (keep) {
  copilotHome([octo]); put('shared.json', stateFor([claudeWeekly, codexWeekly, tok('7d')]));
  const out = fs.openSync(path.join(root, 'app-keep.log'), 'w');
  const kept = spawn(appBin, [], {env, stdio: ['ignore', out, out], detached: true}); kept.unref();
  for (let n = 0; n < 150; n++) { await sleep(200); try { if (status().layout) break; } catch {} }
  await sleep(6000);
  const file = path.join(root, 'keep.png'); app(['shot', file]);
  const info = {pid: kept.pid, home, session, appId: env.HERDR_APP_ID, shot: file, status: status(),
    stop: `HERDR_APP_HOME='${home}' '${appBin}' do app.quit; HC_SESSION='${session}' '${coreBin}' server stop`};
  fs.writeFileSync(path.join(root, 'keep.json'), JSON.stringify(info, null, 2));
  console.log(JSON.stringify(info, null, 2));
  process.exit(0);
}
try {
  await phase('mixed', {pins: [claudeWeekly, codexWeekly, tok('7d')], narrow: true});
  await phase('card', {pins: [claudeWeekly, codexWeekly, tok('7d')], card: true, order: ['copilot', 'claude', 'codex']});
  await phase('single', {pins: [tok('7d')]});
  await phase('two', {pins: [claudeWeekly, tok('today'), tok('30d')]});
  // Two logins: the numbers cannot be tied to one account, so none is shown.
  await phase('unattributed', {pins: [claudeWeekly, tok('7d')], users: [octo, {host: 'https://github.com', login: 'sample-two'}], card: true, order: ['copilot', 'claude', 'codex']});
} finally {
  await quit();
  receipt.stopped = !child || child.exitCode !== null || child.signalCode !== null;
  try { receipt.coreStop = execFileSync(coreBin, ['server', 'stop'], {env, encoding: 'utf8', timeout: 10000}).trim(); } catch (e) { receipt.coreStop = String(e.status ?? e.message); }
  fs.writeFileSync(path.join(root, 'receipt.json'), JSON.stringify(receipt, null, 2));
}
assert.ok(receipt.stopped, 'Disposable app stopped');
console.log(JSON.stringify({root, frames: receipt.frames.map(f => path.basename(f)), checks: receipt.checks, coreStop: receipt.coreStop}, null, 2));

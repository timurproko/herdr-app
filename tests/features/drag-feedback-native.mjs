// Opt-in native proof of drag feedback in an isolated App/Core home: its own HERDR_APP_HOME,
// app ID and Core session, stopped in finally. It never touches the person's running Herdr and
// never moves the real mouse: pointer input is window messages to the disposable window only
// (drag-pointer.ps1), and the cursor is read from that window's own thread (WM_SETCURSOR, then
// GetCursor with its input state shared) and compared with IDC_HAND.
// Made-up accounts: three Claude, one Codex, one Copilot (the packaged bridge's reports replaced).
//   node tests/features/drag-feedback-native.mjs --run --output .artifacts/df/after
//   ... --source <checkout>   build another checkout (a `git archive` of the base) for "before"
//   ... --keep                leave one isolated window open to try by hand; prints how to stop it
// Points are physical client pixels of the 1920x1230 window at 144 dpi and zoom 1 (Usage dialog
// centred); a different window size fails the size check instead of pointing at the wrong place.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import {spawn, execFileSync} from 'node:child_process';
import {fileURLToPath, pathToFileURL} from 'node:url';
assert.ok(process.platform === 'win32' && process.argv.includes('--run'), 'Explicit Windows --run required');
const arg = (key, fallback) => { const i = process.argv.indexOf(key); return i < 0 ? fallback : process.argv[i + 1]; };
const here = path.dirname(fileURLToPath(import.meta.url));
const source = path.resolve(arg('--source', path.join(here, '../..'))), output = path.resolve(arg('--output')), keep = process.argv.includes('--keep');
const {build} = await import(pathToFileURL(path.join(source, 'tools/build.mjs')).href);
const {deploy} = await import(pathToFileURL(path.join(source, 'tools/deploy.mjs')).href);
const appBin = path.resolve(process.env.HERDR_APP_BIN || path.join(process.env.LOCALAPPDATA, 'Programs/herdr-app/herdr-app.exe'));
const coreBin = path.resolve(process.env.HERDR_CORE_BIN || path.join(process.env.LOCALAPPDATA, 'Programs/herdr-core/herdr-core.exe'));
const pointerScript = path.join(here, 'drag-pointer.ps1');
fs.mkdirSync(output, {recursive: true});
const root = fs.mkdtempSync(path.join(output, 'r-')), home = path.join(root, 'h');
const session = `test-drag-feedback-${process.pid}-${Date.now()}`;
const env = {...process.env, HERDR_APP_HOME: home, USERPROFILE: home, HOME: home, LOCALAPPDATA: path.join(root, 'local'), APPDATA: path.join(root, 'roam'),
  XDG_STATE_HOME: path.join(root, 'state'), XDG_CONFIG_HOME: path.join(root, 'config'), HC_SESSION: session,
  HERDR_APP_ID: `herdr-disposable-drag-feedback-${process.pid}`, HERDR_RELEASES_URL: 'http://127.0.0.1:1'};
for (const k of ['HC_TERMINAL_ID', 'HC_PARENT', 'HC_ADDRESS', 'HC_TERMINAL_SOCKET', 'HC_SCOPE', 'GH_TOKEN', 'GITHUB_TOKEN', 'COPILOT_GITHUB_TOKEN', 'GH_HOST', 'COPILOT_GH_HOST', 'COPILOT_HOME', 'CLAUDE_CONFIG_DIR', 'CODEX_HOME'])
  delete env[k];
for (const dir of [home, env.LOCALAPPDATA, env.APPDATA]) fs.mkdirSync(dir, {recursive: true});
const put = (rel, value) => { const file = path.join(home, rel); fs.mkdirSync(path.dirname(file), {recursive: true}); fs.writeFileSync(file, typeof value === 'string' ? value : JSON.stringify(value, null, 2)); };

const {output: built} = build(source); deploy(built, home, {repair: false});
put('settings.json', {core: coreBin, telemetry: false, zoom: 1});
const version = execFileSync(appBin, ['--version'], {encoding: 'utf8'}).trim();
const release = version.match(/\d+\.\d+\.\d+/)?.[0];
if (release) put('update-notes.json', {last_run: release, presented: [release]});

// The packaged quota bridge with only its reports replaced by made-up ones.
const bridge = path.join(home, 'mods/custom-usage/bridge.cjs'), packed = fs.readFileSync(bridge, 'utf8');
const payload = packed.match(/Buffer\.from\('([A-Za-z0-9+/=]+)','base64'\)/)?.[1];
const bridgeSource = payload ? zlib.gunzipSync(Buffer.from(payload, 'base64')).toString('utf8') : packed;
const entry = ':collect(request)).then(';
assert.equal(bridgeSource.split(entry).length, 2, 'Bridge entry point found once');
const fixture = `
async function previewCollect(request) {
  const now = Date.now(), at = new Date(now).toISOString(), h = n => new Date(now + n * 3600000).toISOString();
  const quota = (session, weekly) => [{id:'session',label:'Session',shortLabel:'5h',usedPct:session,resetsAt:h(2)},{id:'weekly',label:'Weekly',shortLabel:'wk',usedPct:weekly,resetsAt:h(72)}];
  const claude = (n, email, session, weekly) => ({id:'claude:preview-'+n,sourceId:'claude',sourceLabel:'Claude',account:{id:'claude-sample-'+n,email,label:email},fetchedAt:at,
    report:{status:'available',planLabel:'Team',windows:quota(session,weekly),balances:[],details:[]}});
  const reports = [claude('a','alex.sample@example.test',31,12),claude('b','bea.fixture@example.test',64,48),claude('c','casey.madeup@example.test',7,83),
    {id:'codex:preview',sourceId:'codex',sourceLabel:'Codex',account:{id:'codex-sample',label:'dana.sample@example.test'},fetchedAt:at,
      report:{status:'available',planLabel:'Pro',windows:[{id:'weekly',label:'Weekly',shortLabel:'wk',usedPct:9,resetsAt:h(120)}],balances:[],details:[]}},
    {id:'copilot:preview',sourceId:'copilot',sourceLabel:'Copilot',account:{id:'octo-sample',login:'octo-sample',label:'octo-sample'},fetchedAt:at,
      report:{status:'available',planLabel:'Business',windows:[],balances:[{id:'ai_credits_used',label:'AI credits',used:2157,unit:'credits'}],details:[]}}];
  return {reports};
}`;
const patched = bridgeSource.replace(entry, ':previewCollect(request)).then(') + fixture;
fs.writeFileSync(bridge, `// Preview transport (made-up quota reports)\neval(require('node:zlib').gunzipSync(Buffer.from('${zlib.gzipSync(patched, {level: 9}).toString('base64')}','base64')).toString('utf8'));\n`);
put('shared.json', {layout: 'Custom', 'frame.welcomed': 'skipped', 'custom.plugins': {git: {enabled: false}, files: {enabled: true}, usage: {enabled: true}, crew: {enabled: false}},
  'custom.usage.local.preferences': {enabled: true, summary: true, remaining: true, pins: []}});

const app = args => execFileSync(appBin, args, {env, encoding: 'utf8', timeout: 20000}), sleep = ms => new Promise(r => setTimeout(r, ms));
const status = () => JSON.parse(app(['status']));
const doCmd = (command, args = {}) => app(['do', command, ...Object.entries(args).flatMap(([k, v]) => [`--${k}`, String(v)])]);
const receipt = {version, source, home, session, appId: env.HERDR_APP_ID, frames: [], cursors: {}, checks: {}};
let child = null, log = null;
const pointer = (action, x = 0, y = 0, held = 0) => JSON.parse(execFileSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', pointerScript,
  '-AppPid', String(child.pid), '-X', String(Math.round(x)), '-Y', String(Math.round(y)), '-Action', action, '-Held', String(held)], {encoding: 'utf8', timeout: 20000}));
const shot = async (name, settle = 600) => { await sleep(settle); const file = path.join(root, `${name}.png`); app(['shot', file]); receipt.frames.push(file); return file; };
const launch = async detached => {
  log = fs.openSync(path.join(root, 'app.log'), 'w');
  child = spawn(appBin, [], {env, stdio: ['ignore', log, log], detached});
  if (detached) child.unref();
  for (let n = 0; n < 150; n++) { await sleep(200); assert.equal(child.exitCode, null, 'Disposable app exited'); try { if (status().layout) break; } catch {} }
  await sleep(6000);
};
const quit = async () => { try { app(['do', 'app.quit']); } catch {} await sleep(1200); if (child && child.exitCode === null) { child.kill(); await sleep(500); } if (log != null) { fs.closeSync(log); log = null; } };
const openUsage = async () => { doCmd('mod.open', {name: 'custom-usage'}); await sleep(2500); };

if (keep) {
  await launch(true); await openUsage();
  const file = await shot('keep');
  const info = {pid: child.pid, appId: env.HERDR_APP_ID, home, session, rect: pointer('rect'), shot: file,
    stop: `HERDR_APP_HOME='${home}' '${appBin}' do app.quit; HC_SESSION='${session}' '${coreBin}' server stop`};
  fs.writeFileSync(path.join(root, 'keep.json'), JSON.stringify(info, null, 2));
  console.log(JSON.stringify(info, null, 2));
  process.exit(0);
}

// Physical client points of the Usage dialog at 1920x1230 / 144 dpi / zoom 1.
const P = {rest: [900, 1100], claudeGrip: [1398, 338], claudeGripEdge: [1416, 352], codexGrip: [1398, 728], quota: [1000, 465],
  alex: [620, 399], alexLeft: [520, 400], bea: [892, 399], beaLeft: [790, 400], casey: [1170, 399], caseyRight: [1290, 400], away: [1000, 600], outside: [200, 600]};
// Move there first and let the hover re-render settle, then read the cursor the window set.
const cursor = async (name, [x, y], held = 0) => { pointer('move', x, y, held); await sleep(600); const r = pointer('cursor', x, y, held); receipt.cursors[name] = r; return r.name; };
async function tabDrag(name, from, to) {
  pointer('down', ...from); await sleep(150);
  pointer('move', from[0] - 20, from[1] + 1, 1); await sleep(150); pointer('move', ...to, 1); await sleep(150); pointer('move', to[0] + 2, to[1], 1);
  const file = await shot(name, 800);
  receipt.checks[name] = {cursor: await cursor(`${name}-held`, to, 1)};
  pointer('move', ...P.away, 1); await sleep(400); pointer('up', ...P.away); await sleep(500);
  return file;
}
// --probe '[["down",x,y],["move",x,y,1],["shot","name"],["cursor","name",x,y,1],["wait",ms],["do","overlay.close"]]'
// runs only that sequence (after opening Usage) and then stops the app.
const probe = arg('--probe') ? JSON.parse(arg('--probe')) : null;
try {
  await launch(false);
  if (probe) {
    await openUsage();
    for (const [op, ...rest] of probe) {
      if (op === 'shot') await shot(rest[0], 700); else if (op === 'wait') await sleep(rest[0]);
      else if (op === 'do') { app(['do', ...rest]); await sleep(1200); }
      else if (op === 'cursor') receipt.checks[rest[0]] = await cursor(rest[0], [rest[1], rest[2]], rest[3] ?? 0);
      else { pointer(op, ...rest); await sleep(150); }
    }
    throw Object.assign(Error('probe done'), {probe: true});
  }
  const rect = pointer('rect'); receipt.rect = rect;
  assert.ok(rect.width === 1920 && rect.height === 1230 && rect.dpi === 144, `Points assume a 1920x1230 window at 144 dpi, got ${JSON.stringify(rect)}`);
  await openUsage(); await shot('dialog');
  receipt.checks.hover = {rest: await cursor('rest', P.rest), claudeGrip: await cursor('claude-grip', P.claudeGrip), claudeGripEdge: await cursor('claude-grip-edge', P.claudeGripEdge),
    codexGrip: await cursor('codex-grip', P.codexGrip), quota: await cursor('quota', P.quota), tab: await cursor('tab', P.bea), restAgain: await cursor('rest-again', P.rest)};
  // A card drag from the grip: the hand stays while the pointer leaves the grip.
  pointer('down', ...P.claudeGrip); await sleep(150); pointer('move', P.claudeGrip[0], P.claudeGrip[1] + 30, 1); await sleep(150);
  pointer('move', ...P.quota, 1); await shot('card-drag', 800);
  receipt.checks.cardDrag = {offGrip: await cursor('card-drag-off-grip', P.quota, 1)};
  pointer('move', ...P.outside, 1); await sleep(400); pointer('up', ...P.outside); await sleep(600);
  // Tab drags: before the first tab, between two tabs, after the last tab.
  await tabDrag('tab-first', P.casey, P.alexLeft);
  await tabDrag('tab-between', P.casey, P.beaLeft);
  await tabDrag('tab-last', P.alex, P.caseyRight);
  await shot('after-drags');
  // Settings › Profiles and Terminals: the grips (and their rows) show the same hand.
  doCmd('overlay.close'); await sleep(800); doCmd('mod.open', {name: 'custom-settings'}); await sleep(1500);
  const S = {sidebarBlank: [420, 900], profiles: [386, 469], terminals: [396, 520], grip: [603, 497], gripEdge: [614, 510], row: [900, 500], below: [1000, 900], heldOff: [900, 640]};
  pointer('down', ...S.profiles); pointer('up', ...S.profiles); await shot('profiles', 2500);
  receipt.checks.profiles = {blank: await cursor('settings-blank', S.sidebarBlank), grip: await cursor('profile-grip', S.grip), gripEdge: await cursor('profile-grip-edge', S.gripEdge), row: await cursor('profile-row', S.row)};
  pointer('down', ...S.terminals); pointer('up', ...S.terminals); await shot('terminals', 2500);
  receipt.checks.terminals = {grip: await cursor('terminal-grip', S.grip), row: await cursor('terminal-row', S.row), below: await cursor('terminal-below', S.below)};
  // A terminal drag from its grip: the hand stays over the other rows; leaving the list cancels it.
  pointer('down', ...S.grip); await sleep(150); pointer('move', S.grip[0], S.grip[1] + 20, 1); await sleep(150); pointer('move', ...S.heldOff, 1);
  await shot('terminal-drag', 800);
  receipt.checks.terminals.heldOffGrip = await cursor('terminal-drag-held', S.heldOff, 1);
  pointer('move', ...S.sidebarBlank, 1); await sleep(400); pointer('up', ...S.sidebarBlank); await sleep(600);
  receipt.checks.errors = status().errors ?? [];
} finally {
  await quit();
  receipt.stopped = !child || child.exitCode !== null || child.signalCode !== null;
  try { receipt.coreStop = execFileSync(coreBin, ['server', 'stop'], {env, encoding: 'utf8', timeout: 10000}).trim(); } catch (e) { receipt.coreStop = String(e.status ?? e.message); }
  fs.writeFileSync(path.join(root, 'receipt.json'), JSON.stringify(receipt, null, 2));
}
assert.ok(receipt.stopped, 'Disposable app stopped');
console.log(JSON.stringify({root, checks: receipt.checks, coreStop: receipt.coreStop}, null, 2));

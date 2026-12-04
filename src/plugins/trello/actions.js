import {exec, appHome, checking, privateAction} from '../api.js';
const ID = /^[a-f0-9]{24}$/, REV = /^[a-f0-9]{64}$/;
const reads = new WeakMap(); // One local service read per captured check context.
const sessions = new WeakMap(); // Non-secret account/board hints, one mounted view/machine only.
function hints(cx) {
  if (!cx.session) return {names: new Map()};
  if (!sessions.has(cx.session)) sessions.set(cx.session, {names: new Map()});
  return sessions.get(cx.session);
}
function invalidate(cx) { const h=hints(cx);h.uncertain=true;h.epoch=(h.epoch??0)+1;delete h.destination; }
function current(cx) {
  if (hints(cx).uncertain || cx.machine != null && !hints(cx).destination) throw Error('Check this machine first.');
  if (checking() || cx.isCurrent?.() === false || cx.enabled?.() === false) throw Error('Enable Trello and check setup first.');
}
const safeErrors = {
  INPUT: 'Enter a valid Trello API key and user token, then try again.',
  AUTH: 'Trello rejected the API key or user token. Check its expiry and generate a new token if needed.',
  FORBIDDEN: 'Trello refused this account’s access.',
  RATE_LIMIT: 'Trello rate limit. Wait for the cooldown before an explicit retry.',
  CONFLICT: 'Private Trello configuration changed. Check it again before applying this action.',
  STALE: 'Setup changed or expired. Check again.',
  STORE: 'Private setup is unavailable. Check permissions.',
  STORE_MISSING: 'No account added',
  STORE_MALFORMED: 'Private setup is malformed. It was not replaced.',
  STORE_PERMISSIONS: 'Private setup permissions are unsafe.',
  STORE_PERMISSION_CHECK: 'Storage permission check failed. Check ACL tooling.',
  STORE_IN_CHECKOUT: 'Private setup must be outside a Git checkout.',
  STORE_UNSAFE_PATH: 'Private setup uses an unsafe path.',
  STORE_BUSY: 'Private setup is busy. Check again.',
  STORE_IO: 'Private setup could not be read or updated.',
  PUBLIC_STATE_INVALID: 'Activation or Access could not be checked.',
  INTERNAL: 'Setup could not finish. No retry was started.',
  SSH_UNAVAILABLE: 'SSH unavailable. Check Node, keys and host trust.',
  MACHINE_UNAVAILABLE: 'Configured Core session unavailable. Reconnect and Check this machine.',
  CORE_ELEVATED: 'This Core runs as administrator. Use the normal user running Herdr Core, or set up the plugin directly on that machine.',
  CORE_STDIN_UNSUPPORTED: 'This Core does not support protected stdin setup. Use a supported Core or safe normal-user SSH.',
  MACHINE_CHANGED: 'Machine changed. Check again.',
  MACHINE_IDENTITY: 'Execution user or home could not be verified.',
  MACHINE_ELEVATED: 'This machine is connected with an administrator (elevated) SSH login, which Trello refuses for safety. Connect to this machine as a normal user running Herdr Core, or set up the plugin on that machine directly.',
  MACHINE_UNSUPPORTED: 'Temporary or custom-via machine unsupported.',
  RUNTIME_PREREQUISITE: 'Node 20+ and the configured Core are required.',
  RUNTIME_MISSING: 'Install Trello on this machine.',
  RUNTIME_OUTDATED: 'Update Trello on this machine.',
  RUNTIME_CONFLICT: 'Trello installation files could not be verified. Inspect the existing installation and storage permissions on this machine before retrying.',
  RUNTIME_TIMEOUT: 'Trello installation took too long. Check this machine, then click Install again to recover or restart it.',
  RUNTIME_BUSY: 'Another Trello install may still be running. Wait for it to finish, or inspect its installer lock on this machine before retrying.',
  RUNTIME_INVALID: 'Trello runtime payload is invalid.',
  RUNTIME_PATH: 'Add the user bin to PATH first.',
  CONFIG_UNKNOWN: 'Setup outcome unknown. Check before retrying.',
  CONTROL_CONFLICT: 'Managed by another controller. Remove the account first.',
  SCOPE: 'A selected board is no longer visible to this token. Refresh the board picker.',
};
const installMessages = {
  runtime: 'Existing Trello runtime files are modified or untracked. Inspect or restore them through the installation that owns them on this machine, then retry.',
  metadata: 'Trello installation ownership records are missing or invalid. Repair the existing installation through its owner on this machine, then retry.',
  launcher: 'An existing herdr-trello launcher is modified or belongs to another installation. Have that installation’s owner remove or relocate it on this machine, then retry.',
  bin: 'This Trello installation uses a different bin folder. Remove its owned launchers through the original installation before relocating them.',
  permissions: 'Trello storage ownership or permissions are unsafe. Correct them as the normal user on this machine, then Check again.',
  'permission-check': 'Trello storage permissions could not be checked. Check Windows ACL tooling on this machine, then retry.',
  path: 'Trello installation uses an unsafe or linked path. Choose an unlinked installation and bin folder on this machine, then retry.',
  recovery: 'Interrupted Trello installation could not be safely recovered. Inspect its rollback records and installer lock on this machine; do not overwrite modified files.',
  compiler: 'The Windows Trello launcher could not be built. Check the in-box .NET Framework compiler on this machine, then retry.',
};
function installMessage(error) {
  if (error?.code === 'CONFIG_UNKNOWN') return 'Installation outcome unknown. Check this machine before retrying.';
  const message = error?.code === 'RUNTIME_CONFLICT' && Object.hasOwn(installMessages,error?.reason) ? installMessages[error.reason]
    : Object.hasOwn(safeErrors,error?.code) ? safeErrors[error.code] : 'Installation failed. Check this machine before retrying.';
  return error?.outcome === 'unknown' ? `${message} Installation outcome unknown. Check this machine before retrying.` : message;
}
const unsupported = {
  CORE_ELEVATED: safeErrors.CORE_ELEVATED,
  MACHINE_ELEVATED: safeErrors.MACHINE_ELEVATED,
  MACHINE_UNSUPPORTED: 'This machine uses a temporary or custom-routed connection, so Trello cannot verify where credentials would be saved. Use a direct SSH connection as a normal user, or set up the plugin on that machine directly.',
  MACHINE_IDENTITY: 'Trello cannot verify this machine’s Core user and home. Check its normal-user Core connection, or set up the plugin directly on that machine.',
};
function unavailable(cx, code) {
  return cx.machine != null && unsupported[code] ? {unavailable: {detail: unsupported[code]}} : {};
}
function destination(value) {
  if (!value || typeof value.id !== 'string' || typeof value.session !== 'string' || !REV.test(value.principal) || !REV.test(value.home)) return null;
  return {id: value.id, session: value.session, principal: value.principal, home: value.home};
}
function globalState(value) {
  if (!value || !['read-only','read-write'].includes(value.access) || !REV.test(value.revision) || !Array.isArray(value.pending) || value.pending.length > 256 || value.pending.some(s => typeof s !== 'string' || s.length > 256 || /[\u0000-\u001f\u007f]/.test(s))) return null;
  return {access:value.access,revision:value.revision,pending:[...value.pending]};
}
function rememberGlobal(cx, result) { const g=globalState(result?.global ?? result?.data?.global); if(g && cx.isCurrent?.() !== false) hints(cx).global=g; return g; }
function data(result) {
  if (result?.version !== 1 || result.ok !== true) {
    const error = Error(result?.error?.outcome === 'unknown' ? safeErrors.CONFIG_UNKNOWN : safeErrors[result?.error?.code] ?? 'Private Trello setup did not finish. Check status before trying again.');
    error.code = Object.hasOwn(safeErrors, result?.error?.code) ? result.error.code : 'INTERNAL'; throw error;
  }
  const d = result.data;
  if (typeof d?.configured !== 'boolean' || !REV.test(d.revision) || typeof d.localWrites !== 'boolean' || !Number.isInteger(d.allowedBoards) || d.allowedBoards < 0 || d.allowedBoards > 100 || !Array.isArray(d.boards) || d.boards.length !== d.allowedBoards || d.boards.some(b => !ID.test(b)) || new Set(d.boards).size !== d.boards.length) throw Error('Invalid setup status. Check the runtime.');
  const clean = {configured: d.configured, revision: d.revision, localWrites: d.localWrites, allowedBoards: d.allowedBoards, boards: d.boards};
  if (d.account && ID.test(d.account.id) && [d.account.username, d.account.name].every(s => typeof s === 'string' && s.length > 0 && s.length <= 256 && !/[\u0000-\u001f\u007f]/.test(s))) clean.account = {id: d.account.id, username: d.account.username, name: d.account.name};
  if (d.namedBoards !== undefined) {
    if (!Array.isArray(d.namedBoards) || d.namedBoards.length > 100 || d.namedBoards.some(b => !ID.test(b?.id) || !d.boards.includes(b.id) || typeof b.label !== 'string' || !b.label || b.label.length > 1024 || /[\u0000-\u001f\u007f]/.test(b.label))) throw Error('Saved board names were invalid. Check private setup.');
    clean.namedBoards = d.namedBoards.map(b => ({id: b.id, label: b.label}));
  }
  clean.namesMissing = d.namesMissing === true;
  if (['enabled','disabled','invalid'].includes(d.activation)) clean.activation=d.activation;
  if (d.destination) { clean.destination = destination(d.destination); if (!clean.destination) throw Error('Machine identity was invalid.'); }
  if (d.items !== undefined) {
    if (!Array.isArray(d.items) || d.items.length > 1000 || typeof d.complete !== 'boolean' || d.items.some(b => !ID.test(b?.id) || typeof b.label !== 'string' || b.label.length > 1024 || /[\u0000-\u001f\u007f]/.test(b.label) || typeof b.closed !== 'boolean')) throw Error('Trello board inventory was invalid.');
    clean.items = d.items.map(b => ({id: b.id, label: b.label, closed: b.closed})); clean.complete = d.complete;
  }
  return clean;
}
function remember(cx, d, reset = false) {
  const h = hints(cx);
  if (reset || h.revision && h.revision !== d.revision) { h.names.clear(); h.account = null; }
  h.revision = d.revision;
  if (d.destination) h.destination = d.destination;
  if (d.account) h.account = d.account;
  if (d.items) for (const b of d.items) h.names.set(b.id, b.label);
  if (d.namedBoards) for (const b of d.namedBoards) h.names.set(b.id, b.label);
  if (!d.configured) { h.names.clear(); h.account = null; }
  return h;
}
async function invoke(cx, action, expected, extra = {}) {
  current(cx);
  let result;
  try { result = await privateAction('trello', {action, expected, ...extra}, {...cx, privateDestination: hints(cx).destination}); }
  catch (e) { if(e?.obsolete)throw e; invalidate(cx); throw Error(safeErrors.CONFIG_UNKNOWN); }
  if (result?.error?.outcome === 'unknown' || result?.error?.code === 'CONFIG_UNKNOWN') { invalidate(cx); }
  const d = data(result);
  current(cx);
  // Own acknowledged policy edits preserve known board names/account hints.
  const h = hints(cx); if (h.revision === expected && !['save', 'replace', 'remove'].includes(action)) h.revision = d.revision;
  remember(cx, d, ['save', 'replace', 'remove'].includes(action));
  return d;
}
async function readStatus(cx) {
  if (!reads.has(cx)) reads.set(cx, exec('node', [`${appHome()}/.customizations/runtime/lib/private-actions/trello-transport.cjs`, '--status', appHome(), JSON.stringify(cx.machine ?? null)], {timeout: 60000,read:true,current:()=>cx.isCurrent?.()!==false}).then(r => { const result=JSON.parse(r.stdout);rememberGlobal(cx,result);return result; }));
  return reads.get(cx);
}
export async function runtimeStatus(cx = {}) {
  if (checking()) return {status: 'recommended', statusLabel: 'Check in app', fix: null};
  try {
    const probe = () => exec('node', [`${appHome()}/.customizations/runtime/lib/private-actions/trello-transport.cjs`, '--probe', appHome(), JSON.stringify(cx.machine ?? null)], {timeout: 60000,read:true,current:()=>cx.isCurrent?.()!==false});
    const r = await (cx.request ? cx.request(probe, {timeout: 62000}) : probe());
    const result = JSON.parse(r.stdout); rememberGlobal(cx, result);
    if (!result.ok) throw Object.assign(Error(safeErrors[result.error?.code] ?? 'Runtime check failed.'), {code: result.error?.code});
    const d = result.data, binding = destination(d?.destination);
    if (!binding || !['ready', 'missing', 'outdated'].includes(d.runtime)) throw Error('Runtime check failed.');
    if (cx.isCurrent?.() === false) return {status: 'error', statusLabel: 'Check again', fix: null};
    hints(cx).destination = binding;
    const ready = d.runtime === 'ready';
    return {status: ready ? 'ready' : 'missing', update: d.runtime === 'outdated', problem: d.runtime === 'missing' ? 'RUNTIME_MISSING' : null,
      statusLabel: ready ? 'Ready' : d.runtime === 'missing' ? 'Missing' : 'Outdated',
      fix: ready ? null : {label: d.runtime === 'missing' ? 'Install' : 'Update', manual: true, requiresEnabled: true,
        run: async current => {
          let result;
          try { result = await privateAction('trello', {action: 'runtime.install'}, {...current, privateDestination: binding}); }
          catch { throw Object.assign(Error('Installation outcome unknown. Check this machine.'), {uncertain: true}); }
          if (!result?.ok) throw Object.assign(Error(installMessage(result?.error)), {uncertain: result?.error?.outcome === 'unknown'});
        }}};
  } catch (e) {
    if(e?.obsolete)throw e;
    // RUNTIME_MISSING can describe the desktop payload before SSH even starts.
    // Only the successful destination-bound probe above proves target absence;
    // an unbound refusal must preserve that target's pending/uncertain evidence
    // and must not label the target as not set up in the aggregate row.
    const unboundMissing = e.code === 'RUNTIME_MISSING';
    return {status: 'error', statusLabel: 'Unavailable', problem: unboundMissing ? 'INTERNAL' : e.code ?? 'INTERNAL',
      ...unavailable(cx,e.code), detail: unboundMissing ? 'The Trello runtime could not be checked.'
        : Object.values(safeErrors).includes(e.message) ? e.message : 'Check Node 20+ and the Trello runtime.', fix: null};
  }
}
export async function localStatus(cx = {}) {
  if (checking()) return {status: 'recommended', detail: 'Private setup is checked only in the running app.', configured: null, usable: false};
  let cached;const epoch=hints(cx).epoch??0;
  try {
    let d = data(await readStatus(cx));
    if(cx.isCurrent?.()===false||(hints(cx).epoch??0)!==epoch)throw Object.assign(Error(safeErrors.STALE),{code:'STALE'});
    cached = d; remember(cx, d); hints(cx).uncertain=false;
    const verified = d.configured && cx.checkReason === 'manual' && cx.enabled?.() !== false;
    if (verified) d = await invoke(cx, 'verify', d.revision);
    if (cx.isCurrent?.() === false) return {status: 'missing', detail: 'Settings changed. Check again.', usable: false};
    remember(cx, d);
    const activationBlocked=d.configured && d.activation && d.activation!=='enabled';
    return {...d, refreshSections: verified, status: d.configured && d.account && !activationBlocked ? 'ready' : 'missing', usable: d.configured,
      statusLabel:!d.configured ? 'Add' : !d.account ? 'Check names' : activationBlocked ? d.activation==='disabled'?'Enable on host':'Check activation' : 'Ready',
      detail:activationBlocked ? `${cx.machine ?? 'This computer'} · ${d.activation==='disabled'?'Trello is disabled':'Activation check failed'}` : null};
  } catch (e) { if(e?.obsolete)throw e;return {...cached, status: 'error', statusLabel:'Failed', detail:Object.values(safeErrors).includes(e?.message) ? e.message : 'Setup check failed.', configured:cached?.configured ?? null, problem:e.code ?? 'INTERNAL', ...unavailable(cx,e.code), usable:cached?.configured === true}; }
}
export async function credentialAction(cx, values, item, action) {
  try {
    const d = await invoke(cx, action, item.revision, values);
    if (action !== 'remove' && !d.account) throw Error('Account check failed. Check again.');
    return {detail:null};
  } catch (e) { if(e?.obsolete)throw e;return {detail: e.message}; } // Only our own sanitized errors, never provider/worker text.
}
export async function removeAccount(cx, item) { await invoke(cx, 'remove', item.revision); }
function boardResult(cx, d) {
  const h = hints(cx);
  return {...d, status: d.status === 'ready' && d.namesMissing ? 'missing' : d.status, statusLabel: d.configured ? `${d.allowedBoards} added` : null,
    rows: (d.boards ?? []).map(id => ({id, label: h.names.get(id) ?? 'Check to load name'})),
    detail: d.status === 'error' ? d.detail : d.configured ? null : 'Add an account first.'};
}
export async function boardCheck(cx) {
  let d = await localStatus({...cx, checkReason:'automatic'});
  const revision = d.revision;
  if (cx.refreshList === true && d.usable && d.allowedBoards > 0 && cx.enabled?.() !== false && cx.isCurrent?.() !== false) {
    cx.publish?.(boardResult(cx, d));
    try { d = {...d, ...await invoke(cx, 'discover', d.revision)}; }
    catch { /* Silent best-effort name refresh; keep the local snapshot. */ }
  }
  return {...boardResult(cx, d), refreshRequirements:d.revision !== revision};
}
export async function boardCandidates(cx) {
  const saved = cx.result?.('boards');
  const d = await invoke(cx, 'discover', saved?.revision);
  const allowed = new Set(d.boards), items = d.items.filter(b => !allowed.has(b.id)).map(b => ({id: b.id, label: b.label, tab:b.closed ? 'inactive' : 'active'}));
  const candidates = new Set(items.map(b => b.id));
  return {items, detail: d.complete ? null : 'List incomplete; existing boards are retained.',
    add: async (currentContext, ids) => {
      if (!Array.isArray(ids) || ids.some(id => !candidates.has(id))) throw Error('Invalid board selection.');
      await invoke(currentContext, 'policy', d.revision, {add: ids});
      return {errors: {}};
    }};
}
export async function removeBoard(cx, id) {
  const s = cx.result?.('boards');
  if (!s?.boards?.includes(id)) throw Error('Board selection changed. Check again.');
  await invoke(cx, 'policy', s.revision, {remove: [id]});
}
export function accessState(cx) {
  const g = hints(cx).global;
  return {shown:true, available:Boolean(g), revision:g?.revision, value:g?.access ?? 'read-only',
    // While unresolved the control is simply disabled (available: false); no status label.
    statusLabel:g?.pending.length ? 'Pending' : null,
    detail:g?.pending.length ? g.pending.join(', ') : null, retry:Boolean(g?.pending.length)};
}
export async function setAccess(cx, value, snapshot) {
  if (!['read-only','read-write'].includes(value) || !REV.test(snapshot?.revision)) throw Error('Check Access first.');
  if (checking() || cx.isCurrent?.() === false || cx.enabled?.() === false) throw Error('Access action unavailable.');
  const old = cx.setting('access'), context = {...cx,machine:null,privateDestination:undefined};
  const result=await privateAction('trello',{action:'global.apply',access:value,expected:snapshot.revision},context);
  const g=rememberGlobal(cx,result);
  if (!result?.ok || !g) throw Error(result?.error?.outcome === 'unknown' ? safeErrors.CONFIG_UNKNOWN : safeErrors[result?.error?.code] ?? 'Access could not be applied. Check again.');
  if (!cx.setSetting?.('access',value,old)) {
    if (value==='read-write') {
      const reduced=await privateAction('trello',{action:'global.apply',access:'read-only',expected:g.revision},context);
      rememberGlobal(cx,reduced);
      if (!reduced?.ok || reduced.data?.global?.pending?.length) throw Error('Access cleanup pending. Check machines before retrying.');
    }
    throw Error('The public Access setting changed. Check Access again.');
  }
}

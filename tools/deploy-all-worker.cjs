// Shared desktop/peer operations. Built-ins only so this file can travel in node -e.
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const cp = require('node:child_process');

const TIMEOUT = { check: 15000, fetch: 60000, deploy: 480000 };
function runCommand(command, args, options = {}) {
  const r = cp.spawnSync(command, args, {
    encoding: 'utf8', windowsHide: true, maxBuffer: 8 * 1024 * 1024,
    timeout: TIMEOUT.check, ...options,
  });
  return { code: r.status, stdout: r.stdout || '', stderr: r.stderr || '',
    missing: r.error?.code === 'ENOENT', timedOut: r.error?.code === 'ETIMEDOUT', error: r.error?.code };
}
function repositoryOrigin(url) {
  // Read the stored URL: remote get-url would apply insteadOf rewrites.
  return /^(?:https:\/\/github\.com\/|git@github(?:\.com|-timurproko):|ssh:\/\/git@github(?:\.com|-timurproko)\/)(?:timurproko\/herdr-app)(?:\.git)?\/?$/i.test(url);
}
function npmCommand(script, platform = process.platform) {
  return platform === 'win32'
    ? ['cmd.exe', ['/d', '/s', '/c', `npm run ${script}`]]
    : ['npm', ['run', script]];
}
function gitAt(root, args, { run = runCommand, env = process.env } = {}) {
  return run('git', ['-C', root, ...args], {
    timeout: args[0] === 'fetch' ? TIMEOUT.fetch : TIMEOUT.check,
    env: { ...env, GIT_TERMINAL_PROMPT: '0', GCM_INTERACTIVE: 'never' },
  });
}
function checkSource(root, options = {}) {
  const git = args => gitAt(root, args, options);
  const must = (args, reason) => {
    const r = git(args);
    if (r.code !== 0) throw Object.assign(Error(r.missing ? 'git is missing' : `${reason}${r.timedOut ? ' (timed out)' : ''}`), { failure: args[0] === 'fetch' });
    return r.stdout.trim();
  };
  const top = must(['rev-parse', '--show-toplevel'], 'not a readable Git checkout');
  if (path.resolve(top) !== path.resolve(root)) throw Error('path is not the repository root');
  if (must(['symbolic-ref', '--quiet', '--short', 'HEAD'], 'not on main') !== 'main') throw Error('not on main');
  if (must(['status', '--porcelain', '--untracked-files=all'], 'cannot check cleanliness')) throw Error('checkout is dirty');
  const origin = must(['config', '--get', 'remote.origin.url'], 'origin is missing');
  if (!(options.originMatches || repositoryOrigin)(origin)) throw Error('origin is not this repository');
  must(['fetch', 'origin'], 'fetch origin failed');
  const commit = must(['rev-parse', '--verify', 'origin/main^{commit}'], 'origin/main is missing');
  const before = must(['rev-parse', 'HEAD'], 'cannot read HEAD');
  const ancestor = git(['merge-base', '--is-ancestor', before, commit]);
  if (ancestor.code !== 0) {
    if (ancestor.code !== 1) throw Object.assign(Error('cannot compare HEAD with origin/main'), { failure: true });
    const ahead = git(['merge-base', '--is-ancestor', commit, before]);
    throw Error(ahead.code === 0 ? 'checkout is ahead of origin/main' : 'checkout has diverged from origin/main');
  }
  return { before, commit };
}
function fastForward(root, commit, options = {}) {
  const r = gitAt(root, ['merge', '--ff-only', commit], options);
  if (r.code !== 0) throw Error('fast-forward failed; checkout left for manual inspection');
}
// npm prints banners before deploy's final JSON. Find the complete trailing object.
function deployResult(stdout) {
  const text = stdout.trim();
  for (let at = text.indexOf('{'); at !== -1; at = text.indexOf('{', at + 1)) {
    try {
      const value = JSON.parse(text.slice(at));
      if (Number.isInteger(value.changed) && Number.isInteger(value.removed) && Object.hasOwn(value, 'backup')) return value;
    } catch { /* not the final deploy object */ }
  }
  return null;
}
// npm banners and the advisory audit precede the installer's final object.
// Read complete JSON objects, respecting quoted braces; never infer a cause from
// an arbitrary nested object or from a success-shaped audit result.
function outputObjects(text) {
  const values=[]; let start=-1,depth=0,quoted=false,escaped=false;
  for(let i=0;i<text.length;i++) {
    const c=text[i];
    if(start<0){if(c==='{'){start=i;depth=1;quoted=false;}continue;}
    if(quoted){if(escaped)escaped=false;else if(c==='\\')escaped=true;else if(c==='"')quoted=false;continue;}
    if(c==='"')quoted=true;else if(c==='{')depth++;else if(c==='}'&&!--depth){try{values.push(JSON.parse(text.slice(start,i+1)));}catch{}start=-1;}
  }
  return values;
}
const concise = value => String(value || '').replace(/[\x00-\x1f\x7f]/g,' ').trim().slice(0,160);
function deploymentFailure(stdout, stderr, result) {
  const objects=[...outputObjects(stdout),...outputObjects(stderr)];
  const typed=objects.findLast(v=>['host check','build','install'].includes(v?.deploymentFailure?.stage));
  if(typed)return concise(`${typed.deploymentFailure.stage} failed: ${typed.deploymentFailure.reason || 'no diagnostic'}`);
  const host=objects.find(v=>v.ok===false&&typeof v.version==='string'&&['missingApi','missingCommands','directImports'].every(k=>Array.isArray(v[k])));
  if(host){
    const unmet=[host.versionStatus?.reason,
      host.missingApi.length&&`missing API ${host.missingApi.join(', ')}`,
      host.missingCommands.length&&`missing command ${host.missingCommands.join(', ')}`,
      host.directImports.length&&`direct import ${host.directImports.join(', ')}`].filter(Boolean).join('; ');
    return concise(`host check refused Herdr ${host.version}${unmet?`: ${unmet}`:''}`);
  }
  if(result?.patches?.ok===false){
    const errors=Object.entries(result.patches.frames||{}).filter(([,v])=>v.ok===false).map(([id,v])=>`${id}: ${v.error||'refresh refused'}`);
    return concise(`native patch refresh failed: ${errors.join('; ')||'inspect patch diagnostics'}`);
  }
  const line=stderr.trim().split(/\r?\n/).find(line=>line.trim());
  return line?concise(`deployment failed: ${line}`):'deployment failed; inspect output';
}
function deployCheckout(root, commit, script, { run = runCommand, env = process.env, log = console.log, platform = process.platform } = {}) {
  log(`Source commit: ${commit}; npm run ${script}`);
  const [command, args] = npmCommand(script, platform);
  const r = run(command, args, { cwd: root, env, timeout: TIMEOUT.deploy });
  if (r.stdout.trim()) log(r.stdout.trim());
  if (r.stderr.trim()) log(r.stderr.trim());
  const result = deployResult(r.stdout);
  const backup = result?.backup || null;
  if (r.timedOut || r.code !== 0 || result?.patches?.ok === false) return {
    action: 'failed', outcome: r.timedOut ? 'unknown' : 'failed', reason: r.timedOut ? 'deployment timed out; outcome unknown' : deploymentFailure(r.stdout,r.stderr,result), commit, backup,
  };
  if (!result) return { action: 'failed', outcome: 'unknown', reason: 'deployment returned no result; outcome unknown', commit, backup };
  const patched = Object.values(result.patches?.frames || {}).some(frame => / frame applied\b/.test(frame.message || ''));
  return { action: result.changed || result.removed || backup || patched ? 'deployed' : 'already current', commit, backup,
    ...(result.trelloCLI?.skipped===true?{trelloSkipped:true}:{}) };
}
const SHELL_PATHS = ['bash-cwd-loader.sh', 'bash-cwd.sh', 'powershell-cwd.ps1', 'revision']
  .map(name => `.customizations/runtime/shell/${name}`);
function runRemote({ dryRun = false } = {}, { home = os.homedir(), run = runCommand, env = process.env, log = console.log, ...options } = {}) {
  const root = path.join(home, '.local/share/herdr-app');
  const appHome = path.join(home, '.config/herdr-app');
  const skip = reason => ({ action: 'skipped', reason });
  if (!fs.existsSync(root)) return skip('checkout missing: ~/.local/share/herdr-app');
  const manifest = path.join(appHome, '.customizations/manifest.json');
  try {
    if (fs.existsSync(manifest)) {
      const state = JSON.parse(fs.readFileSync(manifest, 'utf8'));
      if (state.version !== 2 || state.id !== 'custom' || !state.files || typeof state.files !== 'object' || Array.isArray(state.files)) return skip('unrecognized ownership record');
      if (state.layoutBase || Object.keys(state.files).some(name => !SHELL_PATHS.includes(name))) return skip('needs its own full deploy');
    }
  } catch { return skip('unreadable ownership record'); }
  for (const [name, command, args] of [
    ['git', 'git', ['--version']],
    ['npm', ...(process.platform === 'win32' ? ['cmd.exe', ['/d', '/s', '/c', 'npm --version']] : ['npm', ['--version']])],
  ]) {
    const r = run(command, args, { env, timeout: TIMEOUT.check });
    if (r.code !== 0) return skip(`${name} is missing or unavailable`);
  }
  const context = { ...options, run, env: { ...env, HERDR_APP_HOME: appHome }, log };
  let source;
  try { source = checkSource(root, context); }
  catch (error) { return { action: error.failure ? 'failed' : 'skipped', reason: error.message }; }
  if (dryRun) return { action: 'would deploy', reason: source.before === source.commit ? 'shell deploy (HEAD unchanged)' : 'fast-forward and shell deploy', commit: source.commit };
  try {
    fastForward(root, source.commit, context);
    return deployCheckout(root, source.commit, 'deploy:shell', context);
  } catch (error) { return { action: 'failed', reason: error.message, commit: source.commit }; }
}
module.exports = { outputObjects, deploymentFailure, TIMEOUT, SHELL_PATHS, runCommand, repositoryOrigin, npmCommand, gitAt, checkSource, fastForward, deployResult, deployCheckout, runRemote };

// GUI-local Browser companion. Renderer/input provenance: plugins/browser/mod/UPSTREAM.txt.
const fs = require('node:fs');
const path = require('node:path');
function candidates(platform = process.platform, env = process.env) {
  return [env.HERDR_BROWSER, ...(platform === 'win32' ? [
    path.join(env['PROGRAMFILES(X86)'] || 'C:/Program Files (x86)', 'Microsoft/Edge/Application/msedge.exe'),
    path.join(env.PROGRAMFILES || 'C:/Program Files', 'Google/Chrome/Application/chrome.exe'),
    path.join(env.LOCALAPPDATA || '', 'Google/Chrome/Application/chrome.exe'),
  ] : platform === 'darwin' ? ['/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'] :
    ['/usr/bin/microsoft-edge', '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'])].filter(Boolean);
}
const executable = () => candidates().find(p => path.isAbsolute(p) && fs.existsSync(p));
module.exports = { candidates, executable };
if (require.main === module) (async () => {
  const {exception}=await import('./failure.mjs');
  if(Number(process.versions.node.split('.')[0])<20)throw exception('NODE_MISSING','requirements');
  const exe = executable();
  if (process.argv[2] === 'check') return { browser: exe || null, ...(process.argv[3]?{profile:await require('./profile.cjs').policy(process.argv[3])}:{}),launch:await require('./probe.cjs').probe(exe,process.argv[3]) };
  if (process.argv[2] === 'privacy') return require('./profile.cjs').manage(process.argv[3],{action:process.argv[4],revision:Number(process.argv[5]),keep:process.argv[6]==='true'});
  if (process.argv[2] !== 'start' || !exe) throw exception('BROWSER_MISSING','requirements');
  return require('./service.cjs').start(process.argv[3], exe);
})().then(value => console.log(JSON.stringify(value))).catch(async error => {
  const {fromError}=await import('./failure.mjs');
  console.log(JSON.stringify({failure:fromError(error,'control')}));process.exitCode=1;
});

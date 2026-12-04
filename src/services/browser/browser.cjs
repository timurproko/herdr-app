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
  if(Number(process.versions.node.split('.')[0])<20)throw Error('Node.js 20+ required');
  const exe = executable();
  if (process.argv[2] === 'check') {
    try{return {browser:exe||null,...await require('./launch.cjs').modeInfo(process.argv[3])};}
    catch(error){return {browser:exe||null,launcherError:true,launcherReason:error.recovery==='normal-user'?'normal-user':undefined};}
  }
  if (process.argv[2] !== 'start' || !exe) throw Error('Install Node.js 20+ and Edge or Chrome on this computer.');
  return require('./service.cjs').start(process.argv[3], exe);
})().then(value => console.log(JSON.stringify(value))).catch(() => { console.error('Local browser unavailable. Check Requirements and try again.'); process.exitCode = 1; });

// Public diagnostics are a fixed vocabulary, never raw Chromium/OS error text.
export const MESSAGES = {
  NODE_MISSING:'Browser needs Node.js 20 or newer on this computer.',
  BROWSER_MISSING:'Edge or Chrome could not be found on this computer.',
  CONTROL_BUSY:'Another Browser startup is still running.',
  PRIVACY_BUSY:'A browsing-data change has not finished. Its safety lock was preserved.',
  ACCESS_DENIED:'Browser cannot access its private data or start its companion because access was denied.',
  UNSAFE_STATE:'Browser found an unrecognized or redirected private data record. It was left unchanged.',
  OWNER_UNCERTAIN:'Browser cannot safely identify the process holding its private profile.',
  PROFILE_BUSY:'The private Browser profile is still held by another process.',
  LOCK_UNCERTAIN:'Browser found a private profile lock whose owner could not be verified. The lock was preserved.',
  WORKER_LAUNCH:'The Browser companion process could not be started.',
  WORKER_EXIT:'The Browser companion stopped before it became ready.',
  BROWSER_EXIT:'Edge or Chrome stopped before its debugging connection became ready.',
  PIPE_TIMEOUT:'Edge or Chrome did not answer its private debugging connection in time.',
  RESTORE_FAILED:'Edge or Chrome could not finish restoring its previous session.',
  START_TIMEOUT:'Browser startup timed out before the companion became ready.',
  UPDATE_REQUIRED:'Herdr was updated, but its old Browser companion could not be replaced. Restart Herdr to use Browser. Bookmarks and saved cookies are kept.',
  CONNECTION_FAILED:'The local Browser companion could not be reached.',
  AUTH_FAILED:'The Browser companion could not verify this connection.',
  PAGE_FAILED:'The Browser companion could not create this page.',
  CDP_REFUSED:'Edge or Chrome refused a debugging command needed to prepare this page.',
  ADDRESS_INVALID:'Only HTTP and HTTPS addresses are supported.',
  START_FAILED:'The Browser startup step failed.',
  DISK_FULL:'Browser could not save its private startup state because the disk is full.',
  FILE_LIMIT:'Browser could not open its private files because the system file limit was reached.',
  RUNTIME_MISSING:'Browser companion files are missing. Update Herdr customizations, then retry.',
  STATE_CONFLICT:'A private Browser startup file is already present and could not be replaced safely.',
  PANE_MISSING:'Open this Browser tab in a space before connecting.',
  APP_BUSY:'Herdr is busy starting another task. Retry shortly.',
  RUNTIME_INVALID:'Browser companion code could not be loaded. Update Herdr customizations, then retry.',
};
const STEPS=['requirements','control','ownership','profile','spawn','pipe','restore','listen','ready','connect','authenticate','acquire','viewport'];
const OS_CODES=['EACCES','EPERM','ENOENT','EEXIST','ENOSPC','EMFILE','ENFILE','ETIMEDOUT','ECONNREFUSED','EPIPE'];
export function failure(code='START_FAILED',step='ready',facts={}) {
  if(!Object.hasOwn(MESSAGES,code))code='START_FAILED';
  if(!STEPS.includes(step))step='ready';
  const osCode=OS_CODES.includes(facts.osCode)?facts.osCode:undefined;
  const exitCode=Number.isInteger(facts.exitCode)&&Math.abs(facts.exitCode)<=4294967295?facts.exitCode:undefined;
  const diagnostic=`BROWSER code=${code} step=${step}${osCode?` os=${osCode}`:''}${exitCode!==undefined?` exit=${exitCode}`:''}`;
  return {version:1,code,step,message:MESSAGES[code],diagnostic,...(osCode?{osCode}:{}),...(exitCode!==undefined?{exitCode}:{})};
}
export function fromError(error,step='ready') {
  if(error?.browserFailure)return failure(error.browserFailure.code,error.browserFailure.step,error.browserFailure);
  const text=error?.message??'';
  const code=text==='App is busy. Try again shortly.'?'APP_BUSY':error?.code==='ENOENT'&&step==='requirements'?'NODE_MISSING':error?.code==='CDP_REFUSED'?'CDP_REFUSED':error?.code==='BROWSER_CLOSED'?'BROWSER_EXIT':error?.code==='BROWSER_TIMEOUT'?'PIPE_TIMEOUT':
    error?.code==='ENOSPC'?'DISK_FULL':['EMFILE','ENFILE'].includes(error?.code)?'FILE_LIMIT':
    error?.code==='ENOENT'&&step==='control'?'RUNTIME_MISSING':
    ['EACCES','EPERM'].includes(error?.code)?'ACCESS_DENIED':
    /Unsafe|Unknown|must be absolute|Invalid browser profile/.test(text)?'UNSAFE_STATE':
    /settings|data is changing/.test(text)?'PRIVACY_BUSY':
    /starting or already owned/.test(text)?'PROFILE_BUSY':
    /ownership|owner changed/.test(text)?'OWNER_UNCERTAIN':
    /Only HTTP|Unsupported address/.test(text)?'ADDRESS_INVALID':
    error?.code==='EEXIST'?(step==='control'?'CONTROL_BUSY':'STATE_CONFLICT'):
    step==='spawn'?'WORKER_LAUNCH':step==='restore'?'RESTORE_FAILED':
    step==='pipe'?(/timed out/.test(text)?'PIPE_TIMEOUT':'BROWSER_EXIT'):
    step==='connect'?'CONNECTION_FAILED':step==='authenticate'?'AUTH_FAILED':
    step==='acquire'?'PAGE_FAILED':/did not start|timed out/.test(text)?'START_TIMEOUT':'START_FAILED';
  return failure(code,step,{osCode:error?.code,exitCode:error?.exitCode});
}
export function exception(code,step,facts) {const error=new Error(MESSAGES[code]??MESSAGES.START_FAILED);error.browserFailure=failure(code,step,facts);return error;}
export function cliFailure(result) {
  const detail=parseFailure(result?.stdout,'control');if(detail.code!=='START_FAILED')return detail;
  if(result?.code===127||/node(?:\.exe)?[^\r\n]*(?:not found|not recognized|not recognised)/i.test(result?.stderr??''))return failure('NODE_MISSING','requirements');
  if(result?.code===126)return failure('ACCESS_DENIED','requirements');
  if(/ERR_MODULE_NOT_FOUND|MODULE_NOT_FOUND|Cannot find module/.test(result?.stderr??''))return failure('RUNTIME_MISSING','control');
  if(/SyntaxError|ERR_REQUIRE_ESM/.test(result?.stderr??''))return failure('RUNTIME_INVALID','control');
  return detail;
}
export function parseFailure(text,step='ready') {
  try {const value=JSON.parse(text);if(value?.failure?.version===1)return failure(value.failure.code,value.failure.step,value.failure);}catch{}
  return failure('START_FAILED',step);
}

import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {allowedPath} from '../tools/deploy.mjs';
const require=createRequire(import.meta.url),{restoreSession,browserArgs}=require('../src/services/browser/service.cjs');
for(const targets of [
 [{type:'page',url:'about:blank',targetId:'blank'},{type:'page',url:'https://example.invalid/',targetId:'old'},{type:'service_worker',targetId:'worker'}],
 [{type:'page',url:'https://example.invalid/',targetId:'old'}]
]){
 const calls=[],cdp={async send(method,params){calls.push({method,params});if(method==='Target.getTargets')return {targetInfos:targets};return {targetId:'newblank'};}};
 await restoreSession(cdp);
 assert.deepEqual(calls.filter(c=>c.method==='Target.closeTarget').map(c=>c.params.targetId),['old']);
 if(!targets.some(t=>t.targetId==='blank'))assert.ok(calls.findIndex(c=>c.method==='Target.createTarget')<calls.findIndex(c=>c.method==='Target.closeTarget'),'An inert window exists before closing the restored page');
}
assert.ok(browserArgs('/owned').includes('--restore-last-session'));
assert.ok(!browserArgs('/owned',2,false).includes('--restore-last-session'),'Disposable sessions never restore a previous session');
assert.ok(!browserArgs('/owned').some(x=>/incognito|user-agent|disable-blink-features|remote-debugging-port/.test(x)));
assert.throws(()=>allowedPath('data/browser/profile/Default/Cookies'),/Unowned deployment path/);
assert.throws(()=>allowedPath('data/browser/profile/Default/Local Storage/data'),/Unowned deployment path/);
console.log('PASS ordinary restore keeps one blank sentinel, retires old pages, and deployment cannot target browser data');

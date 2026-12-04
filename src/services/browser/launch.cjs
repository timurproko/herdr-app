// Owned installed-browser launch/lifecycle only. No shell, debugger listener or page logic.
const fs=require('node:fs/promises');
const path=require('node:path');
const {createHash}=require('node:crypto');
const {spawn,execFile}=require('node:child_process');
const {promisify}=require('node:util');
const {Pipe}=require('./transport.cjs');
const run=promisify(execFile),delay=ms=>new Promise(r=>setTimeout(r,ms));
const alive=pid=>{try{process.kill(pid,0);return true;}catch{return false;}};
const supported=(platform=process.platform,arch=process.arch)=>platform==='win32'&&arch==='x64';
const helperError=()=>Error('Browser launcher unavailable. Rebuild and deploy the customization.');
async function verifiedHelper(base=__dirname){
  const exe=path.join(base,'desktop-launcher.exe'),receipt=path.join(base,'desktop-launcher.json');
  try{
    for(const file of [exe,receipt]){const s=await fs.lstat(file);if(!s.isFile()||s.isSymbolicLink()||s.nlink!==1)throw helperError();}
    const info=JSON.parse(await fs.readFile(receipt,'utf8')),bytes=await fs.readFile(exe);
    if(info.version!==1||!/^[a-f0-9]{64}$/.test(info.sourceHash)||createHash('sha256').update(bytes).digest('hex')!==info.binaryHash)throw helperError();
  }catch{throw helperError();}return exe;
}
async function desktopGone(name,base=__dirname){
  if(!/^HerdrBrowser-[a-f0-9]{32}$/.test(name))return false;
  try{const exe=await verifiedHelper(base),r=await run(exe,['--inspect',name],{windowsHide:true,timeout:5000,maxBuffer:4096});return JSON.parse(r.stdout).present===false;}catch{return false;}
}
function browserArgs(profile,scale=2){
  if(!Number.isFinite(scale)||scale<1||scale>4)throw Error('Invalid capture display scale');
  return ['--headless=new',`--force-device-scale-factor=${scale}`,'--remote-debugging-pipe',`--user-data-dir=${profile}`,'--no-first-run','--no-default-browser-check','--disable-extensions','--disable-background-networking','--disable-component-update','about:blank'];
}
async function startBrowser(exe,profile,scale,owner,onIdentity=async()=>{},{platform=process.platform,arch=process.arch,base=__dirname,launch=spawn,inspect=desktopGone}={}){
  if(!supported(platform,arch))return headless(exe,profile,scale,onIdentity,'platform',launch);
  const helper=await verifiedHelper(base),child=launch(helper,[],{windowsHide:true,stdio:['pipe','pipe','ignore','pipe','pipe']});
  child.stdin.on('error',()=>{});
  const pipe=new Pipe(child),identity={helperPid:child.pid},exited=new Promise(resolve=>{child.once('close',(code,signal)=>resolve({code,signal}));child.once('error',()=>resolve({code:-1}));});
  let buffer='',phase=0,chain=Promise.resolve(),terminal=null,readyResolve,readyReject;
  const ready=new Promise((r,j)=>{readyResolve=r;readyReject=j;});
  const timer=setTimeout(()=>readyReject(Error('Browser launcher startup timed out.')),12000);
  // Child creation is held suspended until the worker has persisted both identities.
  child.stdout.on('data',bytes=>{
    buffer+=bytes;if(buffer.length>16384){readyReject(Error('Invalid browser launcher response'));child.stdin.destroy();return;}
    let at;while((at=buffer.indexOf('\n'))>=0){const raw=buffer.slice(0,at);buffer=buffer.slice(at+1);
      chain=chain.then(async()=>{
        const m=JSON.parse(raw);if(m.version!==1||m.owner!==owner)throw Error('Invalid browser launcher owner');
        if(['error','uncertain','unavailable','closed'].includes(m.phase)){terminal=m.phase;if(m.phase!=='closed')readyReject(Object.assign(Error('Isolated browser did not start.'),{unavailable:m.phase==='unavailable'}));return;}
        const expected=['desktop','job','created','ready'][phase++];
        if(m.phase!==expected||m.helperPid!==child.pid||!/^HerdrBrowser-[a-f0-9]{32}$/.test(m.desktop)||!/^\d{10,20}$/.test(m.helperCreated))throw Error('Invalid browser launcher phase');
        Object.assign(identity,{desktop:m.desktop,helperCreated:m.helperCreated});
        if(m.phase==='created'||m.phase==='ready'){
          if(!Number.isSafeInteger(m.browserPid)||m.browserPid<=0||!/^\d{10,20}$/.test(m.browserCreated))throw Error('Invalid browser process identity');
          if(identity.browserPid&&identity.browserPid!==m.browserPid)throw Error('Browser owner changed');
          Object.assign(identity,{browserPid:m.browserPid,browserCreated:m.browserCreated});
        }
        await onIdentity({...identity});
        if(m.phase==='ready')readyResolve();else child.stdin.write('continue\n');
      }).catch(e=>{readyReject(e);child.stdin.destroy();});
    }
  });
  exited.then(()=>readyReject(Error('Browser launcher exited before readiness.')));
  child.once('error',readyReject);
  child.stdin.write(JSON.stringify({version:1,owner,exe,profile,scale})+'\n');
  async function stop(){
    // Browser.close ACK precedes profile flush/process exit. Give normal close a
    // grace period before parent EOF tears down the job; crashes still get EOF immediately.
    await Promise.race([exited,delay(2000)]);
    if(child.exitCode===null&&child.signalCode===null)child.stdin.end();
    await Promise.race([exited,delay(1500)]);
    if(child.exitCode===null&&child.signalCode===null){child.kill();await Promise.race([exited,delay(2500)]);}
    pipe.close();await chain;
    if(child.exitCode===null&&child.signalCode===null)return false;
    for(let n=0;n<10;n++){
      if((!identity.browserPid||!alive(identity.browserPid))&&(!identity.desktop||await inspect(identity.desktop,base)))return true;
      await delay(100);
    }return false;
  }
  try{await ready;clearTimeout(timer);return {child,pipe,identity,mode:'headed-desktop',stop};}
  catch(e){clearTimeout(timer);const clean=await stop();
    // Only the helper's explicit pre-creation capability refusal permits fallback.
    if(e.unavailable&&terminal==='unavailable'&&!identity.browserPid&&clean)return headless(exe,profile,scale,onIdentity,'desktop-unavailable',launch);
    throw e;
  }
}
async function headless(exe,profile,scale,onIdentity,reason='platform',launch=spawn){
  const child=launch(exe,browserArgs(profile,scale),{windowsHide:true,stdio:['ignore','ignore','ignore','pipe','pipe']});
  const pipe=new Pipe(child),identity={browserPid:child.pid};await onIdentity(identity);
  return {child,pipe,identity,mode:'headless',fallbackReason:reason,async stop(){
    for(let n=0;n<40&&child.exitCode===null&&child.signalCode===null;n++)await delay(50);
    if(child.exitCode===null&&child.signalCode===null)child.kill();
    for(let n=0;n<40&&child.exitCode===null&&child.signalCode===null;n++)await delay(50);
    pipe.close();return !child.pid||!alive(child.pid);
  }};
}
async function tokenInfo(exe){return JSON.parse((await run(exe,['--check'],{windowsHide:true,timeout:5000,maxBuffer:4096})).stdout);}
async function modeInfo(home,{platform=process.platform,arch=process.arch,base=__dirname,probe=tokenInfo}={}){
  const mode=supported(platform,arch)?'headed-desktop':'headless';
  if(mode==='headed-desktop'){
    const token=await probe(await verifiedHelper(base));
    if(token.elevated===true)throw Object.assign(Error('Run Browser as the normal user, not as administrator.'),{recovery:'normal-user'});
    if(token.elevated!==false)throw helperError();
  }
  if(home)try{
    const [state,owner]=await Promise.all(['service.json','owner.json'].map(name=>fs.readFile(path.join(home,'data/browser',name),'utf8').then(JSON.parse)));
    if(state.owner===owner.owner&&state.pid===owner.pid&&alive(owner.pid)&&state.protocol===3&&['headless','headed-desktop'].includes(state.mode))return {mode:state.mode,fallbackReason:state.fallbackReason??null};
  }catch{}
  return {mode,fallbackReason:mode==='headless'?'platform':null};
}
module.exports={browserArgs,startBrowser,verifiedHelper,desktopGone,supported,modeInfo};

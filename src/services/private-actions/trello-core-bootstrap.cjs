'use strict';
// Fixed public Core worker. The complete stdin value has already reached the trusted Core.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),cp=require('node:child_process'),crypto=require('node:crypto');
const hash=v=>crypto.createHash('sha256').update(JSON.stringify(v)).digest('hex');
const fail=code=>{throw Object.assign(Error(code),{code});};
function moduleFrom(source){const m={exports:{}};new Function('require','module','exports',source)(require,m,m.exports);return m.exports;}
function environment(session){const env={...process.env,HC_SESSION:session};for(const k of Object.keys(env))if(['hc_socket','hc_terminal_id','psmodulepath'].includes(k.toLowerCase()))delete env[k];return env;}
function server(session){
 const r=cp.spawnSync(process.platform==='win32'?'hc.exe':'hc',['server','status'],{env:environment(session),encoding:'utf8',timeout:5000,maxBuffer:262144,windowsHide:true});
 if(r.status!==0||r.error)fail('MACHINE_UNAVAILABLE');try{return JSON.parse(r.stdout);}catch{fail('MACHINE_UNAVAILABLE');}
}
function windowsProof(execution,status,session){
 if(!Number.isSafeInteger(status.pid)||status.pid<1)fail('MACHINE_IDENTITY');
 // Read-only SID/profile/Core-process evidence; no token impersonation or permission changes.
 const script=`$ErrorActionPreference='Stop';try{$i=[Security.Principal.WindowsIdentity]::GetCurrent();if(([Security.Principal.WindowsPrincipal]::new($i)).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)){exit 31};$sid=$i.User.Value;$profile=(Get-ItemProperty -LiteralPath ('HKLM:\\SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion\\ProfileList\\'+$sid)).ProfileImagePath;$p=Get-CimInstance Win32_Process -Filter ('ProcessId='+$env:TRELLO_CORE_PID);$owner=Invoke-CimMethod -InputObject $p -MethodName GetOwnerSid;if($owner.ReturnValue -ne 0 -or $owner.Sid -ne $sid){exit 32};@{sid=$sid;profile=[Environment]::ExpandEnvironmentVariables($profile)}|ConvertTo-Json -Compress}catch{exit 32}`;
 const r=cp.spawnSync(path.join(process.env.SystemRoot,'System32/WindowsPowerShell/v1.0/powershell.exe'),['-NoProfile','-NonInteractive','-EncodedCommand',Buffer.from(script,'utf16le').toString('base64')],{env:{...environment(session),TRELLO_CORE_PID:String(status.pid)},encoding:'utf8',timeout:10000,maxBuffer:65536,windowsHide:true});
 if(r.status!==0||r.error)fail(r.status===31?'MACHINE_ELEVATED':'MACHINE_IDENTITY');let p;try{p=JSON.parse(r.stdout);}catch{fail('MACHINE_IDENTITY');}
 if(!/^S-1-5-\d+(?:-\d+)+$/.test(p.sid??'')||typeof p.profile!=='string'||path.resolve(p.profile).toLowerCase()!==path.resolve(execution.userHome).toLowerCase())fail('MACHINE_IDENTITY');
 return hash([p.sid,path.resolve(p.profile).toLowerCase()]);
}
async function attest(config,helpers,{getServer=server,getWindowsProof=windowsProof}={}){
 const execution=helpers.privateHome();if(process.platform==='win32')helpers.windowsUser(config.machine.session);
 else if(path.resolve(os.userInfo().homedir)!==path.resolve(execution.userHome)||os.userInfo().uid!==execution.uid)fail('MACHINE_IDENTITY');
 const hello=await helpers.hello(config.machine.session),status=getServer(config.machine.session);
 if(hello?.generation!==1||hello.core?.id!==config.machine.id||status.core?.id!==config.machine.id)fail('MACHINE_CHANGED');
 const version=/^(\d+)\.(\d+)\.(\d+)$/.exec(status.version??'');
 if(!version)fail('MACHINE_IDENTITY');if(+version[1]===0&&(+version[2]<1||+version[2]===1&&+version[3]<19))fail('CORE_STDIN_UNSUPPORTED');
 const proof=process.platform==='win32'?getWindowsProof(execution,status,config.machine.session):hash([execution.uid,execution.userHome]);
 const binding={id:config.machine.id,session:config.machine.session,principal:hash([execution.user,execution.uid,execution.userHome]),home:hash(execution.home)};
 if(config.binding&&!['id','session','principal','home'].every(k=>config.binding[k]===binding[k]))fail('MACHINE_CHANGED');
 if(config.proof&&config.proof!==proof)fail('MACHINE_CHANGED');
 return {execution,binding,proof};
}
async function run(config,request,sources,options={}){
 const helpers=moduleFrom(sources.bootstrap),installer=moduleFrom(sources.installer);
 const limit=request?.kind==='install'?installer.INSTALL_EXECUTION:55000;
 const deadline=performance.now()+Math.min(request?.remaining??limit,limit),current=()=>performance.now()<deadline&&options.isCurrent?.()!==false;
 if(config?.version!==1||!/^[a-zA-Z0-9._:-]{1,256}$/.test(config.machine?.id??'')||!/^[a-zA-Z0-9_-]{1,64}$/.test(config.machine?.session??'')||Number(process.versions.node.split('.')[0])<20)fail('RUNTIME_PREREQUISITE');
 if(request?.version!==1||!['probe','install','owner'].includes(request.kind)||!Number.isSafeInteger(request.remaining)||request.remaining<1||request.remaining>limit)fail('INPUT');
 const {execution,binding,proof}=await (options.attest??attest)(config,helpers);
 if(!current())fail(request.kind==='install'?'RUNTIME_TIMEOUT':'STALE');
 const runtime=path.join(execution.home,'.customizations/runtime'),state=installer.probe(runtime,config.expected);
 const check=()=>{if(!current())fail(request.kind==='install'?'RUNTIME_TIMEOUT':'STALE');const now=helpers.privateHome();if(now.home!==execution.home||now.userHome!==execution.userHome||now.user!==execution.user||now.uid!==execution.uid)fail('MACHINE_CHANGED');if(request.kind==='owner'&&state.runtime==='ready'&&installer.probe(runtime,config.expected).runtime!=='ready')fail('RUNTIME_OUTDATED');};
 let result;
 if(request.kind==='probe')result={version:1,ok:true,data:state};
 else if(request.kind==='install'){
  installer.validate(request.payload);if(request.payload.revision!==config.expected)fail('RUNTIME_INVALID');check();
  try{result={version:1,ok:true,data:await installer.install(execution.home,request.payload,{...options.installOptions,beforeCommit:check})};}
  catch(e){return {version:1,ok:false,error:installer.installationError(e)};}
 }else{
  if(state.runtime!=='ready'&&request.payload?.action==='discovery.prepare'&&request.payload.enabled===false&&!fs.existsSync(path.join(execution.home,'.customizations/trello-announcement.json'))&&!fs.existsSync(path.join(execution.home,'.customizations/trello-announcement.pending.json')))result={version:1,ok:true,data:{announced:false}};
  else{
   if(state.runtime!=='ready')fail(state.runtime==='missing'?'RUNTIME_MISSING':state.runtime==='outdated'?'RUNTIME_OUTDATED':'RUNTIME_CONFLICT');
   check();const owner=require(path.join(runtime,'lib/trello/owner.cjs'));
   result=await owner.execute(request.payload,{...options.ownerOptions,home:execution.home,userHome:options.ownerOptions?.userHome??execution.userHome,binding,initialControl:request.initialControl,isCurrent:()=>{check();return true;}});
  }
 }
 try{check();}catch(e){if(request.kind==='probe'||request.payload?.action==='status')throw e;return {version:1,ok:false,error:{code:'CONFIG_UNKNOWN',outcome:'unknown'}};}
 if(result.ok)result.data={...result.data,destination:binding,proof};return result;
}
async function main(config,sources){
 let result,request;
 let timer=setTimeout(()=>process.exit(3),55000);
 try{let size=0;const chunks=[];for await(const chunk of process.stdin){size+=chunk.length;if(size>262144)fail('INPUT');chunks.push(chunk);}request=JSON.parse(Buffer.concat(chunks).toString('utf8'));if(request?.kind==='install'&&Number.isSafeInteger(request.remaining)&&request.remaining>0&&request.remaining<=180000){clearTimeout(timer);timer=setTimeout(()=>process.exit(3),request.remaining+120000);}result=await run(config,request,sources);}
 catch(e){result={version:1,ok:false,error:{code:['INPUT','STALE','MACHINE_CHANGED','MACHINE_IDENTITY','MACHINE_ELEVATED','MACHINE_UNAVAILABLE','CORE_STDIN_UNSUPPORTED','RUNTIME_PREREQUISITE','RUNTIME_MISSING','RUNTIME_OUTDATED','RUNTIME_CONFLICT','RUNTIME_BUSY','RUNTIME_INVALID','RUNTIME_TIMEOUT'].includes(e.code)?e.code:'INTERNAL'}};}
 // Never echo child/provider text. Transport additionally validates the result projection.
 if([request?.payload?.apiKey,request?.payload?.token].some(s=>typeof s==='string'&&s&&JSON.stringify(result).includes(s)))result={version:1,ok:false,error:{code:'CONFIG_UNKNOWN',outcome:'unknown'}};
 clearTimeout(timer);process.stdout.write(JSON.stringify(result)+'\n');
}
module.exports={main,run,attest,windowsProof,server,environment};

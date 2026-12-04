'use strict';
// Desktop-only Core transport. Commands/config are public; action input is pipe-only.
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process'),zlib=require('node:zlib');
const installer=require('./trello-install.cjs'),controller=require('./trello-controller.cjs');
const fail=code=>{throw Object.assign(Error(code),{code});};
const hc=()=>process.platform==='win32'?'hc.exe':'hc';
function capability(spawnSync=cp.spawnSync){
 const r=spawnSync(hc(),['schema','--json'],{encoding:'utf8',timeout:5000,maxBuffer:8388608,windowsHide:true});
 if(r.error||r.status!==0)fail('MACHINE_UNAVAILABLE');let schema;try{schema=JSON.parse(r.stdout);}catch{fail('MACHINE_IDENTITY');}
 if(!Array.isArray(schema.methods))fail('MACHINE_IDENTITY');
 const method=schema.methods.find(m=>m.name==='machine.exec');
 return Boolean(method?.params?.some(p=>p.name==='input'));
}
function command(runtime,config){
 const sources={bootstrap:fs.readFileSync(path.join(runtime,'lib/private-actions/trello-bootstrap.cjs'),'utf8'),installer:fs.readFileSync(path.join(runtime,'lib/private-actions/trello-install.cjs'),'utf8')};
 const source=fs.readFileSync(path.join(runtime,'lib/private-actions/trello-core-bootstrap.cjs'),'utf8');
 const script=`const m={exports:{}};new Function('require','module','exports',${JSON.stringify(source)})(require,m,m.exports);m.exports.main(${JSON.stringify(config)},${JSON.stringify(sources)});`;
 const encoded=zlib.brotliCompressSync(Buffer.from(script),{params:{[zlib.constants.BROTLI_PARAM_QUALITY]:11}}).toString('base64');
 const code=`eval(require('node:zlib').brotliDecompressSync(Buffer.from('${encoded}','base64')).toString())`;
 // hc argv execution avoids CMD; keep beneath Windows' CreateProcess command limit.
 if(code.length>28000)fail('RUNTIME_INVALID');return ['node','-e',code];
}
function invoke(machine,config,request,register,{runtime,spawn=cp.spawn,deadline=Infinity,isCurrent=()=>true,timeout}={}){
 if(performance.now()>=deadline||!isCurrent())fail('STALE');
 const bytes=Buffer.from(JSON.stringify(request));if(bytes.length>262144)fail('INPUT');
 const maximum=request.kind==='install'?Math.min(installer.INSTALL_TRANSPORT,request.remaining+installer.INSTALL_CLEANUP+10000):55000;
 const remaining=Math.floor(Math.min(timeout??maximum,maximum,deadline-performance.now()));if(remaining<1)fail('STALE');
 const args=['exec','--json',...(machine.name?['--on',machine.name]:[]),'-i','--timeout',String(Math.max(1,Math.ceil(remaining/1000))),...command(runtime,config)];
 return new Promise(resolve=>{
  let child,finished=false,size=0;const chunks=[];
  const end=value=>{if(finished)return;finished=true;clearTimeout(timer);child?.kill();resolve(value);};
  const unknown=(expired=false)=>end({version:1,ok:false,error:{code:expired===true&&request.kind==='install'?'RUNTIME_TIMEOUT':request.kind!=='probe'&&request.payload?.action!=='status'?'CONFIG_UNKNOWN':'MACHINE_UNAVAILABLE',outcome:request.kind!=='probe'&&request.payload?.action!=='status'?'unknown':'refused'}});
  const timer=setTimeout(()=>unknown(true),remaining);
  try{
   child=spawn(hc(),args,{windowsHide:true,stdio:['pipe','pipe','pipe']});register(child);
   child.on('error',unknown);child.stdin.on('error',unknown);child.stderr.resume();
   child.stdout.on('data',chunk=>{size+=chunk.length;if(size>3000000)return unknown();chunks.push(chunk);});
   child.on('close',()=>{
    if(finished)return;
    try{
     const r=JSON.parse(Buffer.concat(chunks).toString('utf8'));
     if(r.timed_out)return unknown(true);
     if(r.code!==0||r.truncated||typeof r.stdout!=='string'||r.stdout.length>2796204)return unknown();
     const text=Buffer.from(r.stdout,'base64').toString('utf8'),result=JSON.parse(text);
     if(text.length>2097152||result.version!==1||typeof result.ok!=='boolean'||[request.payload?.apiKey,request.payload?.token].some(s=>typeof s==='string'&&s&&text.includes(s)))return unknown();
     end(result);
    }catch{unknown();}
   });
   // Once dispatch starts, cancellation or a lost response cannot prove no remote effect.
   child.stdin.end(bytes);
  }catch{unknown();}
 });
}
async function remote(home,destination,payload,register,options){
 const {runtime,machineAt,error,validBinding}=options;
 const current=()=>performance.now()<(options.deadline??Infinity)&&options.isCurrent?.()!==false;
 const machine=machineAt(destination.machine,destination.binding,options.spawnSync),p=installer.payload(runtime);
 if(machine.state!=='connected')return error('MACHINE_UNAVAILABLE',runtime);
 const remaining=(kind='probe')=>Math.floor(Math.min(kind==='install'?installer.INSTALL_EXECUTION:55000,(options.deadline??Infinity)-performance.now()-(kind==='install'?installer.INSTALL_CLEANUP+10000:0)));
 const config={version:1,machine:{id:machine.id,session:machine.session},binding:destination.binding??null,expected:p.revision};
 const check=()=>{
  if(!current())fail('STALE');const now=machineAt(destination.machine,{id:machine.id,session:machine.session},options.spawnSync);
  if(now.target!==machine.target||now.state!=='connected')fail('MACHINE_CHANGED');
 };
 check();
 const probe=await invoke(machine,config,{version:1,kind:'probe',remaining:remaining()},register,options);
 if(!probe.ok)return probe.error?.code==='CORE_STDIN_UNSUPPORTED'?{...probe,unsupported:true}:probe;
 const binding=probe.data?.destination,proof=probe.data?.proof;
 if(!validBinding(binding)||binding.id!==machine.id||binding.session!==machine.session||!/^[a-f0-9]{64}$/.test(proof??'')||destination.binding&&!['id','session','principal','home'].every(k=>destination.binding[k]===binding[k]))fail('MACHINE_CHANGED');
 check();
 if(payload.action==='runtime.probe')return probe;
 const kind=payload.action==='runtime.install'?'install':'owner';
 if(kind==='install'&&Object.keys(payload).some(k=>k!=='action'))fail('INPUT');
 let initialControl;if(payload.action==='save')initialControl=controller.initial(home,binding,options);
 check();
 const result=await invoke(machine,{...config,binding,proof},{version:1,kind,remaining:remaining(kind),payload:kind==='install'?p:payload,...(initialControl?{initialControl}:{})},register,options);
 try{check();}catch{return error(kind==='owner'&&payload.action==='status'?'MACHINE_CHANGED':'CONFIG_UNKNOWN',runtime);}
 if(result.ok&&(!validBinding(result.data?.destination)||!['id','session','principal','home'].every(k=>result.data.destination[k]===binding[k])||result.data.proof!==proof))return error(payload.action==='status'?'MACHINE_CHANGED':'CONFIG_UNKNOWN',runtime);
 return result;
}
module.exports={capability,command,invoke,remote};

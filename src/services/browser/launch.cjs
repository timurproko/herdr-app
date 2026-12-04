const {spawn}=require('node:child_process');
const {Pipe}=require('./transport.cjs');
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const exited=child=>child.exitCode!==null&&child.exitCode!==undefined||child.signalCode!==null&&child.signalCode!==undefined;
async function stopChild(child,pipe,{pause=delay}={}){
 if(!child.pid||exited(child)){pipe.close();return true;}
 await Promise.race([pipe.send('Browser.close').catch(()=>{}),pause(1200)]);
 if(!exited(child))await Promise.race([new Promise(resolve=>child.once('exit',resolve)),pause(1200)]);
 if(!exited(child)){try{child.kill();}catch{pipe.close();return false;}await Promise.race([new Promise(resolve=>child.once('exit',resolve)),pause(1200)]);}
 pipe.close();return exited(child);
}
async function boot(exe,args,{launch=spawn,pipeFactory=child=>new Pipe(child,2500),onChild=async()=>{},restore=async()=>{},timeout=5000,pause=delay}={}){
 const {exception,fromError}=await import('./failure.mjs');let child,pipe,timer,step='spawn',spawnError;
 try {
  child=launch(exe,args,{windowsHide:true,stdio:['ignore','ignore','ignore','pipe','pipe']});
  child.once('error',error=>{spawnError=error;});pipe=pipeFactory(child);
  await onChild(child);step='pipe';
  const init=async()=>{
   const version=await pipe.send('Browser.getVersion');
   await pipe.send('Browser.setDownloadBehavior',{behavior:'deny'});
   step='restore';await restore(pipe);
   await pipe.send('Target.setDiscoverTargets',{discover:true});return version;
  };
  const version=await Promise.race([init(),new Promise((_,reject)=>{timer=setTimeout(()=>reject(exception(step==='restore'?'RESTORE_FAILED':'PIPE_TIMEOUT',step)),timeout);})]);
  pipe.timeout=10000; // Preserve ordinary page-operation budgets after startup.
  return {child,pipe,version,stop:()=>stopChild(child,pipe,{pause})};
 }catch(error){
  if(child&&pipe&&!await stopChild(child,pipe,{pause}))throw exception('PROFILE_BUSY','ownership');
  throw Object.assign(Error('Browser launch failed'),{browserFailure:fromError(spawnError??error,spawnError?'spawn':step)});
 }finally{clearTimeout(timer);}
}
module.exports={boot,stopChild,exited};

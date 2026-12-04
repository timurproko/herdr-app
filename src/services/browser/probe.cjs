// Requirements exercise a new disposable profile, never the saved browsing session.
const fs=require('node:fs/promises');const path=require('node:path');const os=require('node:os');
const {directory}=require('./frames.cjs');const {boot}=require('./launch.cjs');const ownership=require('./ownership.cjs');
async function probe(exe,home,{launchBoot=boot}={}){
 const {failure,fromError}=await import('./failure.mjs');let profile,running,removable=true,temporaryHome;
 try {
  if(!exe){const detail=failure('BROWSER_MISSING','requirements');return {status:'unavailable',reasonCode:detail.code,message:detail.message,diagnostic:detail.diagnostic};}
  if(!home){temporaryHome=await fs.mkdtemp(path.join(os.tmpdir(),'herdr-browser-check-'));home=temporaryHome;}
  const root=await directory(home,'data/browser/probes');profile=await fs.mkdtemp(path.join(root,'check-'));
  const {browserArgs}=require('./service.cjs');
  running=await launchBoot(exe,browserArgs(profile,1,false),{timeout:5000,onChild:async child=>{
   const identity=ownership.receipt(await ownership.inspect(child.pid));
   await fs.writeFile(path.join(profile,'probe-owner.json'),JSON.stringify({pid:process.pid,browserPid:child.pid,...(identity?{browserIdentity:identity}:{})}),{flag:'wx',mode:0o600});
  }});
  if(!await running.stop()){removable=false;const detail=failure('PROFILE_BUSY','ownership');return {status:'unavailable',reasonCode:detail.code,message:detail.message,diagnostic:detail.diagnostic};}
  return {status:'ready',reasonCode:null,message:'Edge or Chrome started and answered its private debugging connection.'};
 }catch(error){
  removable=!running&&error.browserFailure?.code!=='PROFILE_BUSY';const detail=fromError(error,'spawn');return {status:'unavailable',reasonCode:detail.code,message:detail.message,diagnostic:detail.diagnostic};
 }finally{if(removable){if(profile)await fs.rm(profile,{recursive:true,force:true});if(temporaryHome)await fs.rm(temporaryHome,{recursive:true,force:true});}}
}
module.exports={probe};

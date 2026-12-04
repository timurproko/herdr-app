// Test-only cleanup proof. A failed start may publish ownership after it returns.
import fs from 'node:fs/promises';
import path from 'node:path';
const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const validPid=pid=>Number.isSafeInteger(pid)&&pid>0;
const validToken=token=>typeof token==='string'&&/^[a-f0-9]{32}$/.test(token);
export const completeOwner=owner=>Boolean(owner&&validToken(owner.owner)&&validPid(owner.pid)&&validPid(owner.browserPid)&&owner.pid!==owner.browserPid);
export function processAlive(pid){if(!validPid(pid))return true;try{process.kill(pid,0);return true;}catch(error){return error.code!=='ESRCH';}}
async function readRecord(file){
 try{const stat=await fs.lstat(file);if(!stat.isFile()||stat.isSymbolicLink()||stat.size>8192)throw Error('Unsafe fixture ownership record');const value=JSON.parse(await fs.readFile(file,'utf8'));if(!value||typeof value!=='object'||Array.isArray(value))throw Error('Invalid fixture ownership record');return value;}
 catch(error){if(error.code==='ENOENT')return null;throw error;}
}
export async function cleanupSessionOwnership({home,launches,owners,bootAttempts,stop,
 read=name=>readRecord(path.join(home,'data/browser',name)),alive=processAlive,sleep=pause,attempts=1300,stopTimeout=4000}){
 const requested=new Set(),stopErrors=[];let snapshotSafe=false,lastIssue=null;
 const matchingLaunch=owner=>launches.find(launch=>validToken(launch.owner)&&validPid(launch.pid)&&launch.owner===owner?.owner&&launch.pid===owner?.pid);
 const summary=()=>{
  const launchesObserved=bootAttempts>0&&launches.length===bootAttempts&&launches.every(launch=>validToken(launch.owner)&&validPid(launch.pid));
  const ownershipComplete=launchesObserved&&owners.every(owner=>completeOwner(owner)&&matchingLaunch(owner))&&launches.every(launch=>owners.some(owner=>completeOwner(owner)&&owner.owner===launch.owner&&owner.pid===launch.pid));
  return {bootAttempts,launchesObserved:launches.length,ownershipComplete,snapshotSafe,
   allWorkersStopped:ownershipComplete&&snapshotSafe&&launches.every(launch=>!alive(launch.pid)),
   allBrowsersStopped:ownershipComplete&&snapshotSafe&&owners.every(owner=>!alive(owner.browserPid)),
   lastIssue,stopErrors};
 };
 for(let n=0;n<attempts;n++){
  let owner,service;snapshotSafe=false;
  try{
   [owner,service]=await Promise.all([read('owner.json'),read('service.json')]);
   snapshotSafe=(!owner||completeOwner(owner)&&Boolean(matchingLaunch(owner)))&&(!service||Boolean(owner)&&service.owner===owner.owner&&service.pid===owner.pid);
   if(owner&&completeOwner(owner)&&matchingLaunch(owner)&&!owners.some(known=>known.owner===owner.owner&&known.pid===owner.pid&&known.browserPid===owner.browserPid))owners.push(owner);
   lastIssue=snapshotSafe?null:'Ownership is incomplete or does not match an observed fixture launch';
   if(snapshotSafe&&service&&alive(owner.pid)&&!requested.has(owner.owner)){
    if(!Number.isInteger(service.port)||service.port<1||service.port>65535||typeof service.capability!=='string'||!/^[a-f0-9]{64}$/.test(service.capability)){
     snapshotSafe=false;lastIssue='Invalid fixture service endpoint';
    }else{
     requested.add(owner.owner);let timer;
     try{await Promise.race([stop(service),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Fixture stop request timed out')),stopTimeout);})]);}
     catch(error){stopErrors.push(String(error.message??error));}
     finally{clearTimeout(timer);}
    }
   }
  }catch(error){snapshotSafe=false;lastIssue=String(error.message??error);}
  const result=summary();if(result.allWorkersStopped&&result.allBrowsersStopped)return result;
  if(n+1<attempts)await sleep(50);
 }
 const result=summary();if(!result.ownershipComplete&&!result.lastIssue)result.lastIssue='No complete ownership proof for every attempted launch';return result;
}

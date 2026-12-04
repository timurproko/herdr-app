import {appHome,exec} from '../api.js';
export function retentionState(context){
  const profile=context.result('browser')?.profile;
  const known=profile?.version===1&&typeof profile.keep==='boolean'&&Number.isSafeInteger(profile.revision)&&profile.revision>=0;
  return {shown:true,value:known?profile.keep:true,available:known,revision:known?profile.revision:null,
    detail:known?'Off uses a disposable session. Saved data stays until Clear browsing data.':'Check Requirements before changing browsing data.'};
}
export async function changeBrowsingData(context,action,state,next){
  if(context.isCurrent?.()===false||state?.available!==true||!Number.isSafeInteger(state.revision))throw Error('Check Requirements before changing browsing data.');
  const result=await exec('node',[`${appHome()}/.customizations/runtime/lib/browser/browser.cjs`,'privacy',appHome(),action,String(state.revision),String(next===true)],{on:null,timeout:30000});
  if(context.isCurrent?.()===false)return;
  if(result.code!==0)throw Error('Browsing data did not finish. Check Requirements before retrying.');
  let value;try{value=JSON.parse(result.stdout);}catch{throw Error('Browsing data could not be confirmed. Check Requirements before retrying.');}
  if(value.version!==1||value.revision!==state.revision+1||typeof value.keep!=='boolean'||action==='keep'&&value.keep!==next)throw Error('Browsing data could not be confirmed. Check Requirements before retrying.');
}

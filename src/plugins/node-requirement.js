// One Node.js 20+ requirement contract; each plugin supplies its explicit route.
const localStatus=(result)=>{
  if(result.code!==0)return {status:'error',detail:'Could not check Node.js.'};
  const version=/^v?(\d+)\.(\d+)\.(\d+)/.exec((result.stdout??'').trim());
  if(!version)return {status:'error',detail:'Could not read the Node.js version.'};
  return Number(version[1])>=20?{status:'ready',detail:version[0]}:{status:'missing',detail:'Install Node.js 20 or newer.'};
};
export function nodeRequirement({probe,about,wrap=check=>check,status=localStatus,describeReady=false}){
  return {id:'node',versionTool:'node',label:'Node.js',about,
    check:wrap(async cx=>{const result=await probe(cx),checked=result.missing?{status:'missing',detail:'Install Node.js 20 or newer.'}:status(result,{min:'20.0.0'});return describeReady&&checked.status==='ready'?{...checked,detail:about}:checked;})};
}

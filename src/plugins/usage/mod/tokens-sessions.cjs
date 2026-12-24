// a1 and pi Copilot token periods: a fact of the machine this worker runs on, read
// from the agents' own session files (*.jsonl) apart from the other token readers.
// Only the time and four usage numbers of Copilot assistant messages are taken;
// prompts and content never leave. A per-machine cache of numbers (keyed by a hash
// of each path) keeps later runs to new lines; one run reads a bounded amount.
const fs=require('node:fs');
const path=require('node:path');
const os=require('node:os');
const crypto=require('node:crypto');
const TOKEN_PERIODS=['today','7d','30d'],ISO_START=/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;
const SLOT=900000,CHUNK=8*1024*1024,CACHE_VERSION=1,DAY=86400000;
// Encoded working folders of temporary engine copies (system temp folder).
const TEMPORARY=/AppData-Local-Temp-|^--tmp-|^--var-folders-|^--private-var-folders-/i;
const text=(v,max=100)=>typeof v==='string'&&v?v.slice(0,max):undefined;
const gitHubHost=value=>String(value??'github.com').replace(/^https?:\/\//,'').replace(/\/$/,'').toLowerCase()==='github.com';
function machineLogin(home,env) {
  try {
    const root=env.COPILOT_HOME?path.resolve(env.COPILOT_HOME.replace(/^~(?=$|[\\/])/,home)):path.join(home,'.copilot');
    const config=JSON.parse(fs.readFileSync(path.join(root,'config.json'),'utf8').replace(/^\s*\/\/.*$/gm,'').replace(/,\s*([}\]])/g,'$1'));
    const users=Array.isArray(config?.loggedInUsers)?config.loggedInUsers.filter(u=>u&&typeof u==='object'):[];
    const last=config?.lastLoggedInUser??config?.last_logged_in_user,login=users.length===1?text(users[0].login):undefined;
    return login&&gitHubHost(users[0].host)&&(!last||(text(last.login)??'').toLowerCase()===login.toLowerCase())?login:null;
  } catch {return null;}
}
function cacheFile(home,env) {
  const base=process.platform==='win32'?env.LOCALAPPDATA??path.join(home,'AppData','Local')
    :process.platform==='darwin'?path.join(home,'Library','Caches'):env.XDG_CACHE_HOME??path.join(home,'.cache');
  return path.join(base,'herdr-usage','copilot-sessions.json');
}
const digest=value=>crypto.createHash('sha256').update(value).digest('hex').slice(0,32);
function readCache(file) {
  try {const value=JSON.parse(fs.readFileSync(file,'utf8'));return value?.version===CACHE_VERSION&&value.files&&typeof value.files==='object'?value.files:{};}catch{return {};}
}
function writeCache(file,files) {
  try {fs.mkdirSync(path.dirname(file),{recursive:true});const temp=`${file}.${process.pid}.tmp`;fs.writeFileSync(temp,JSON.stringify({version:CACHE_VERSION,files}));fs.renameSync(temp,file);}catch{}
}
const count=v=>Number.isSafeInteger(v)&&v>=0;
// One complete line: a Copilot assistant message adds its numbers to its 15-minute slot.
function line(raw,entry) {
  if(!raw.includes('"github-copilot"')||!raw.includes('"usage"'))return;
  let o;try{o=JSON.parse(raw);}catch{return;}
  const m=o?.message;
  if(o?.type!=='message'||m?.role!=='assistant'||m.provider!=='github-copilot'||!m.usage||typeof m.usage!=='object')return;
  const t=Number.isFinite(m.timestamp)?m.timestamp:typeof o.timestamp==='string'?Date.parse(o.timestamp):NaN,u=m.usage;
  const values=[u.input,u.output,u.cacheRead??0,u.cacheWrite??0];
  if(!Number.isFinite(t)||!values.every(count)){entry.bad=(entry.bad??0)+1;return;}
  const slot=entry.slots[Math.floor(t/SLOT)]??=[0,0,0,0,0];
  slot[0]++;values.forEach((v,i)=>{slot[i+1]+=v;});
}
// Reads from entry.offset to the end, whole lines only, within the run's budget.
function scan(file,entry,size,budget) {
  const fd=fs.openSync(file,'r'),buffer=Buffer.alloc(CHUNK);
  try {
    let carry=Buffer.alloc(0),done=true;
    while(entry.offset+carry.length<size) {
      if(budget.bytes<=0||Date.now()>budget.until){done=false;break;}
      const length=Math.min(CHUNK,size-entry.offset-carry.length,budget.bytes),read=fs.readSync(fd,buffer,0,length,entry.offset+carry.length);
      if(read<=0)break;
      budget.bytes-=read;
      const data=carry.length?Buffer.concat([carry,buffer.subarray(0,read)]):Buffer.from(buffer.subarray(0,read));
      const end=data.lastIndexOf(10);
      if(end<0){carry=data;if(carry.length>64*1024*1024){entry.offset+=carry.length;carry=Buffer.alloc(0);}continue;}
      for(const raw of data.subarray(0,end).toString('utf8').split('\n'))line(raw,entry);
      entry.offset+=end+1;carry=data.subarray(end+1);
    }
    // The bytes just before the offset, to check later that the file only grew.
    const tail=Math.min(4096,entry.offset),head=Buffer.alloc(tail);
    if(tail)fs.readSync(fd,head,0,tail,entry.offset-tail);
    entry.tail=digest(head);
    return done;
  } finally {fs.closeSync(fd);}
}
function grownOnly(file,entry,size) {
  if(!(size>entry.offset)||typeof entry.tail!=='string')return false;
  try {
    const fd=fs.openSync(file,'r');
    try {const tail=Math.min(4096,entry.offset),head=Buffer.alloc(tail);if(tail)fs.readSync(fd,head,0,tail,entry.offset-tail);return digest(head)===entry.tail;}
    finally {fs.closeSync(fd);}
  } catch {return false;}
}
function tool(name,dir,starts,files,seen,budget,login) {
  const earliest=Math.min(...starts.map(s=>Date.parse(s.start)));
  let folders;try{folders=fs.readdirSync(dir,{withFileTypes:true}).filter(d=>d.isDirectory()&&!TEMPORARY.test(d.name));}catch{return null;} // Not used here.
  let complete=true,bad=0;const sums=starts.map(({id,start})=>({id,start,calls:0,input:0,output:0,cacheRead:0,cacheWrite:0}));
  for(const folder of folders) {
    let names=[];try{names=fs.readdirSync(path.join(dir,folder.name)).filter(n=>n.endsWith('.jsonl'));}catch{continue;}
    for(const n of names) {
      const file=path.join(dir,folder.name,n);let stat;try{stat=fs.statSync(file);}catch{continue;}
      if(!stat.isFile()||stat.mtimeMs<earliest)continue;
      const key=digest(file),old=files[key];seen.add(key);
      let entry=old;
      if(!old||old.size!==stat.size||old.mtime!==stat.mtimeMs) {
        // A deep copy: a scan that fails midway must leave the cached sums untouched.
        entry=old&&grownOnly(file,old,stat.size)?{...old,slots:Object.fromEntries(Object.entries(old.slots).map(([k,v])=>[k,[...v]]))}:{offset:0,slots:{}};
        // A file cut short by the budget keeps its progress for the next run.
        try{if(scan(file,entry,stat.size,budget)){entry.size=stat.size;entry.mtime=stat.mtimeMs;}else{complete=false;entry.size=-1;}}catch{complete=false;continue;}
        files[key]=entry;
      }
      bad+=entry.bad??0;
      for(const [slot,v] of Object.entries(entry.slots)) {
        const at=Number(slot)*SLOT;
        starts.forEach((s,i)=>{if(at>=Date.parse(s.start)){const p=sums[i];p.calls+=v[0];p.input+=v[1];p.output+=v[2];p.cacheRead+=v[3];p.cacheWrite+=v[4];}});
      }
    }
  }
  const label=name==='a1'?'a1':'pi',attributed=login?{login,basis:'only-login'}:{login:null,basis:null,reason:`${label} records no account and this computer has no single Copilot login to tie its calls to.`};
  const empty=starts.map(({id,start})=>({id,start}));
  if(bad)return {tool:name,status:'unknown',...attributed,reason:`${label} session files hold Copilot calls this version cannot read.`,periods:empty};
  if(!complete)return {tool:name,status:'indexing',...attributed,reason:`${label} session files are still being indexed; the next refresh continues.`,periods:empty};
  return {tool:name,status:'available',...attributed,periods:sums};
}
async function sessionTokens(periods,options={}) {
  const home=options.home??os.homedir(),env=options.env??process.env;
  const starts=Array.isArray(periods)?periods.filter(p=>TOKEN_PERIODS.includes(p?.id)&&ISO_START.test(p.start??'')&&Number.isFinite(Date.parse(p.start))):[];
  if(!starts.length||new Set(starts.map(p=>p.id)).size!==starts.length)return undefined;
  const file=options.cacheFile??cacheFile(home,env),files=readCache(file),seen=new Set();
  const budget={bytes:options.maxBytes??4*1024*1024*1024,until:Date.now()+(options.maxMs??20000)},login=machineLogin(home,env);
  const parts=[['a1',path.join(home,'.a1','agent','sessions')],['pi',path.join(home,'.pi','agent','sessions')]]
    .map(([name,dir])=>tool(name,dir,starts,files,seen,budget,login)).filter(Boolean);
  // Keep only files still in reach; older ones fall out of every period.
  const kept=Object.fromEntries(Object.entries(files).filter(([key])=>seen.has(key)));
  const floor=Math.floor((Math.min(...starts.map(s=>Date.parse(s.start)))-DAY)/SLOT);
  for(const entry of Object.values(kept))for(const slot of Object.keys(entry.slots))if(Number(slot)<floor)delete entry.slots[slot];
  writeCache(file,kept);
  return parts.length?{parts}:undefined;
}
module.exports={sessionTokens};
if(require.main===module || process.argv[1]?.startsWith('{')) {
  let request={};try{request=JSON.parse(process.argv.at(-1));}catch{}
  sessionTokens(request.tokens).then(value=>console.log(JSON.stringify(value?{tokens:value}:{}))).catch(()=>console.log(JSON.stringify({error:'a1 and pi tokens could not be read.'})));
}

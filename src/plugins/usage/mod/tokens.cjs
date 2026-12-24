// Copilot CLI token periods: a fact of the machine this worker runs on, read
// from the CLI's own usage store on every collection, apart from the quota
// worker (bridge.cjs) and the other token readers (tokens-infinitary.cjs,
// tokens-sessions.cjs), so each travels as its own short command-line argument.
// Input is counted without cache, like the other tools record it: the CLI's
// input_tokens include cache read and cache write.
// Only sums leave; the store's data is never modified or copied (SQLite still
// takes shared read locks and may touch its own -wal/-shm sidecars).
const fs = require('node:fs/promises');
const path = require('node:path');
const os = require('node:os');
const text = (v,max=240) => typeof v==='string'?v.slice(0,max):undefined;
async function readJsonc(file) {try {const raw=await fs.readFile(file,'utf8');return JSON.parse(raw.replace(/^\s*\/\/.*$/gm,'').replace(/,\s*([}\]])/g,'$1'));}catch{return null;}}
const TOKEN_PERIODS=['today','7d','30d'],ISO_START=/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;
const TOKEN_COLUMNS=['id','created_at','input_tokens','output_tokens','cache_read_tokens','cache_write_tokens','total_nano_aiu'];
const gitHubHost=value=>String(value??'github.com').replace(/^https?:\/\//,'').replace(/\/$/,'').toLowerCase()==='github.com';
function tokenAttribution(config,env) {
  if(['COPILOT_GITHUB_TOKEN','GH_TOKEN','GITHUB_TOKEN'].some(name=>env[name]))
    return {login:null,reason:'A GitHub token is set in the environment, so Copilot CLI calls may belong to another account.'};
  if(['COPILOT_GH_HOST','GH_HOST'].some(name=>env[name]&&!gitHubHost(env[name])))
    return {login:null,reason:'Copilot CLI is set to another GitHub host in the environment.'};
  const users=Array.isArray(config?.loggedInUsers)?config.loggedInUsers.filter(u=>u&&typeof u==='object'):[];
  const last=config?.lastLoggedInUser??config?.last_logged_in_user;
  if(users.length!==1)return {login:null,reason:users.length?'Copilot CLI has several logins on this computer and does not record which one made each call.':'Copilot CLI has no login on this computer.'};
  const [user]=users,login=text(user.login,100);
  if(!login||!gitHubHost(user.host)||(last&&(text(last.login,100)??'').toLowerCase()!==login.toLowerCase()))
    return {login:null,reason:'Copilot CLI calls on this computer cannot be tied to one github.com login.'};
  return {login};
}
function loadSqlite(options) {
  if(options.sqlite!==undefined)return options.sqlite;
  try{return require('node:sqlite');}catch{return null;}
}
function readTokenStore(file,starts,sqlite) {
  let db;
  try {
    db=new sqlite.DatabaseSync(file,{readOnly:true});
    // Refuses writes even where an older node:sqlite ignored readOnly.
    db.exec('PRAGMA query_only = ON');
    const columns=new Set(db.prepare('PRAGMA table_info(assistant_usage_events)').all().map(c=>c.name));
    if(!TOKEN_COLUMNS.every(name=>columns.has(name)))return {status:'unknown',reason:'The Copilot CLI usage store has a format this version cannot read.'};
    // created_at is TEXT: compare dates as text (a bound number would sort below
    // every ISO date), then exactly with julianday. The UTC date of the day
    // before the earliest start sorts correctly for "T…Z" and "… …" times.
    const earliest=Math.min(...starts.map(s=>Date.parse(s.start))),floor=new Date(earliest-86400000).toISOString().slice(0,10);
    // No index on created_at: binary-search the INTEGER PRIMARY KEY (ids grow
    // with time; the one-day floor margin covers small reorderings) so each
    // read scans only the window, not the whole history.
    const first=db.prepare('SELECT id, created_at FROM assistant_usage_events WHERE id >= ? ORDER BY id LIMIT 1');
    let lo=0,hi=Number(db.prepare('SELECT max(id) AS id FROM assistant_usage_events').get()?.id??0)+1;
    while(lo<hi) {const mid=Math.floor((lo+hi)/2),row=first.get(mid);if(!row||String(row.created_at)>=floor)hi=mid;else lo=Number(row.id)+1;}
    const sum=(when,expression)=>`coalesce(sum(CASE WHEN ${when} THEN ${expression} END),0)`;
    const parts=starts.map((s,i)=>{const when=`billed AND j >= julianday(:s${i})`;
      return [`${sum(when,'1')} AS n${i}`,`${sum(when,'i')} AS i${i}`,`${sum(when,'o')} AS o${i}`,`${sum(when,'r')} AS r${i}`,`${sum(when,'w')} AS w${i}`].join(', ');});
    const last=starts.findIndex(s=>Date.parse(s.start)===earliest);
    // NULL or numeric times (a TEXT column stores a number as digits) fall below the
    // text floor and would silently count as nothing: any such row in the window's id
    // range makes the read unknown.
    if(db.prepare(`SELECT 1 FROM assistant_usage_events WHERE id >= ? AND (created_at IS NULL OR typeof(created_at) != 'text'
      OR created_at NOT GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]*') LIMIT 1`).get(lo))
      return {status:'unknown',reason:'The Copilot CLI usage store holds calls this version cannot read.'};
    const row=db.prepare(`SELECT ${parts.join(', ')},
      coalesce(sum(j IS NULL),0) AS undated,
      ${sum(`billed AND j >= julianday(:s${last}) AND (i IS NULL OR o IS NULL)`,'1')} AS incomplete,
      ${sum(`NOT billed AND j >= julianday(:s${last})`,'1')} AS unbilled
      FROM (SELECT julianday(created_at) AS j, total_nano_aiu IS NOT NULL AS billed, max(input_tokens - coalesce(cache_read_tokens,0) - coalesce(cache_write_tokens,0),0) AS i, output_tokens AS o,
        coalesce(cache_read_tokens,0) AS r, coalesce(cache_write_tokens,0) AS w
        FROM assistant_usage_events WHERE id >= :from AND created_at >= :floor)`)
      .get({from:lo,floor,...Object.fromEntries(starts.map((s,i)=>[`s${i}`,s.start]))});
    if(Number(row.undated)>0||Number(row.incomplete)>0)return {status:'unknown',reason:'The Copilot CLI usage store holds calls this version cannot read.'};
    const value=name=>{const n=Number(row[name]);return Number.isSafeInteger(n)&&n>=0?n:undefined;};
    const periods=starts.map((s,i)=>({id:s.id,start:s.start,calls:value(`n${i}`),input:value(`i${i}`),output:value(`o${i}`),cacheRead:value(`r${i}`),cacheWrite:value(`w${i}`)}));
    if(periods.some(p=>Object.values(p).some(v=>v===undefined)))return {status:'unknown',reason:'The Copilot CLI usage store holds calls this version cannot read.'};
    // Calls without Copilot billing data (for example own provider keys) are left out and counted.
    return {status:'available',periods,unbilled:value('unbilled')??0};
  } catch {
    return {status:'unknown',reason:'The Copilot CLI usage store could not be read right now.'};
  } finally {try{db?.close();}catch{}}
}
async function copilotTokens(periods,options={}) {
  const home=options.home??os.homedir(),env=options.env??process.env;
  const root=env.COPILOT_HOME?path.resolve(env.COPILOT_HOME.replace(/^~(?=$|[\\/])/,home)):path.join(home,'.copilot');
  const starts=Array.isArray(periods)?periods.filter(p=>TOKEN_PERIODS.includes(p?.id)&&ISO_START.test(p.start??'')&&Number.isFinite(Date.parse(p.start))):[];
  if(!starts.length||new Set(starts.map(p=>p.id)).size!==starts.length)return undefined;
  const config=await (options.readJsonc??readJsonc)(path.join(root,'config.json')),file=path.join(root,'session-store.db');
  let exists=false;try{exists=(await (options.stat??fs.stat)(file)).isFile();}catch{}
  if(!config&&!exists)return undefined; // Copilot CLI is not used on this machine.
  const attribution=tokenAttribution(config,env),part=read=>({tool:'copilot-cli',login:attribution.login,basis:attribution.login?'cli':null,
    ...(attribution.login?{}:{reason:attribution.reason}),periods:starts.map(({id,start})=>({id,start})),...read,
    ...(read.status!=='available'&&attribution.reason?{reason:read.reason}:{})});
  if(!exists)return {parts:[part({status:'unknown',reason:'Copilot CLI has not saved any usage on this computer.'})]};
  const sqlite=loadSqlite(options);
  if(!sqlite?.DatabaseSync)return {parts:[part({status:'unknown',reason:'This computer’s Node has no built-in SQLite (node:sqlite without a flag), so Copilot CLI tokens cannot be read.'})]};
  return {parts:[part(readTokenStore(file,starts,sqlite))]};
}
module.exports={copilotTokens};
if(require.main===module || process.argv[1]?.startsWith('{')) {
  let request={};try{request=JSON.parse(process.argv.at(-1));}catch{}
  // An absent Copilot CLI answers {} so the caller can tell it from a failed read.
  copilotTokens(request.tokens).then(value=>console.log(JSON.stringify(value?{tokens:value}:{}))).catch(()=>console.log(JSON.stringify({error:'Copilot CLI tokens could not be read.'})));
}

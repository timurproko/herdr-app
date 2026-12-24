// Infinitary Copilot token periods: a fact of the machine this worker runs on,
// read from Infinitary's own usage database apart from the other token readers.
// Only sums and an attributed login leave; the database is opened read-only and
// never copied, and no secret file (accounts/*/auth.json) is ever opened.
const fs=require('node:fs/promises');
const path=require('node:path');
const os=require('node:os');
const TOKEN_PERIODS=['today','7d','30d'],ISO_START=/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/,TOOL='infinitary';
const EVENT_COLUMNS=['provider','input','output','cache_read','cache_write','at','account_id'];
const DAY_COLUMNS=['day','provider','input','output','cache_read','cache_write','records'];
const text=(v,max=100)=>typeof v==='string'&&v?v.slice(0,max):undefined;
const gitHubHost=value=>String(value??'github.com').replace(/^https?:\/\//,'').replace(/\/$/,'').toLowerCase()==='github.com';
async function readJson(file,jsonc) {try {const raw=await fs.readFile(file,'utf8');return JSON.parse(jsonc?raw.replace(/^\s*\/\/.*$/gm,'').replace(/,\s*([}\]])/g,'$1'):raw);}catch{return null;}}
// The machine's only Copilot github.com login, by the Copilot CLI config rule the quota card uses.
async function machineLogin(home,env,read) {
  const root=env.COPILOT_HOME?path.resolve(env.COPILOT_HOME.replace(/^~(?=$|[\\/])/,home)):path.join(home,'.copilot');
  const config=await read(path.join(root,'config.json'),true);
  const users=Array.isArray(config?.loggedInUsers)?config.loggedInUsers.filter(u=>u&&typeof u==='object'):[];
  const last=config?.lastLoggedInUser??config?.last_logged_in_user,login=users.length===1?text(users[0].login):undefined;
  return login&&gitHubHost(users[0].host)&&(!last||(text(last.login)??'').toLowerCase()===login.toLowerCase())?login:null;
}
function appData(home,env) {
  if(process.platform==='win32')return env.APPDATA??path.join(home,'AppData','Roaming');
  if(process.platform==='darwin')return path.join(home,'Library','Application Support');
  return env.XDG_CONFIG_HOME??path.join(home,'.config');
}
const localDay=ms=>{const d=new Date(ms);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;};
const blank=starts=>starts.map(({id,start})=>({id,start,calls:0,input:0,output:0,cacheRead:0,cacheWrite:0}));
const unknown=(starts,reason)=>({tool:TOOL,status:'unknown',login:null,basis:null,reason,periods:starts.map(({id,start})=>({id,start}))});
function readDatabase(file,starts,sqlite,registry,onlyLogin) {
  let db;
  try {
    db=new sqlite.DatabaseSync(file,{readOnly:true});
    db.exec('PRAGMA query_only = ON');
    const columns=table=>new Set(db.prepare(`PRAGMA table_info(${table})`).all().map(c=>c.name));
    if(!EVENT_COLUMNS.every(name=>columns('usage_events').has(name)))return [unknown(starts,'Infinitary’s usage database has a format this version cannot read.')];
    const earliest=Math.min(...starts.map(s=>Date.parse(s.start)));
    // A time that is not epoch milliseconds cannot be placed in a period.
    if(db.prepare(`SELECT 1 FROM usage_events WHERE provider = 'github-copilot' AND (at IS NULL OR typeof(at) != 'integer') LIMIT 1`).get())
      return [unknown(starts,'Infinitary’s usage database holds Copilot calls this version cannot read.')];
    const sum=(when,expression)=>`coalesce(sum(CASE WHEN ${when} THEN ${expression} END),0)`;
    const parts=starts.map((s,i)=>[`${sum(`at >= ${Date.parse(s.start)}`,'1')} AS n${i}`,`${sum(`at >= ${Date.parse(s.start)}`,'input')} AS i${i}`,
      `${sum(`at >= ${Date.parse(s.start)}`,'output')} AS o${i}`,`${sum(`at >= ${Date.parse(s.start)}`,'coalesce(cache_read,0)')} AS r${i}`,
      `${sum(`at >= ${Date.parse(s.start)}`,'coalesce(cache_write,0)')} AS w${i}`].join(', '));
    const groups=db.prepare(`SELECT account_id AS account, ${parts.join(', ')}, coalesce(sum(input IS NULL OR output IS NULL),0) AS incomplete
      FROM usage_events WHERE at >= ? AND provider = 'github-copilot' GROUP BY account_id`).all(earliest);
    if(groups.some(g=>Number(g.incomplete)>0))return [unknown(starts,'Infinitary’s usage database holds Copilot calls this version cannot read.')];
    const accounts=(Array.isArray(registry?.accounts)?registry.accounts:[]).filter(a=>a&&a.providerId==='github-copilot');
    // Strictest first: the registry's own login; else Infinitary's only Copilot
    // account counts as the machine's only Copilot login; else no account.
    const attribute=id=>{
      const entry=accounts.find(a=>a.id===id);
      if(entry&&text(entry.login))return {login:text(entry.login),basis:'registry'};
      if(accounts.length===1&&(id==null||entry)&&onlyLogin)return {login:onlyLogin,basis:'only-login'};
      return {login:null,basis:null,reason:accounts.length>1?'Infinitary has several Copilot accounts and records no login for them.'
        :accounts.length&&id!=null&&!entry?'Infinitary’s Copilot calls belong to an account it no longer lists.'
        :accounts.length?'This computer has no single Copilot login to tie Infinitary’s calls to.':'Infinitary’s Copilot calls belong to an account it no longer lists.'};
    };
    const out=new Map();
    const add=(who,values)=>{
      const key=`${who.login??''}|${who.basis??''}|${who.reason??''}`;
      const part=out.get(key)??{tool:TOOL,status:'available',...who,periods:blank(starts)};out.set(key,part);
      part.periods.forEach((p,i)=>{for(const [name,col] of [['calls','n'],['input','i'],['output','o'],['cacheRead','r'],['cacheWrite','w']])p[name]+=Number(values[`${col}${i}`])||0;});
      return part;
    };
    for(const g of groups)add(attribute(g.account),g);
    // Daily roll-ups count only for days before the oldest retained event, so a day
    // is never counted from both tables. They carry no account.
    if(columns('usage_days').size&&DAY_COLUMNS.every(name=>columns('usage_days').has(name))) {
      const oldest=Number(db.prepare('SELECT min(at) AS at FROM usage_events').get()?.at);
      const before=Number.isFinite(oldest)?localDay(oldest):'9999-12-31',from=localDay(earliest);
      const rows=db.prepare(`SELECT day, sum(records) AS n, sum(input) AS i, sum(output) AS o, sum(cache_read) AS r, sum(cache_write) AS w
        FROM usage_days WHERE provider = 'github-copilot' AND day >= ? AND day < ? GROUP BY day`).all(from,before);
      if(rows.length) {
        let zone=null;try{zone=db.prepare('SELECT zone FROM usage_days_state').get()?.zone??null;}catch{}
        const ours=Intl.DateTimeFormat().resolvedOptions().timeZone,midnight=starts.every(s=>{const d=new Date(s.start);return d.getHours()===0&&d.getMinutes()===0;});
        if(zone!==ours||!midnight||rows.some(r=>!/^\d{4}-\d{2}-\d{2}$/.test(r.day)))return [unknown(starts,'Infinitary’s older days use another time zone or format.')];
        const who=attribute(null),part=add(who,{});
        for(const r of rows)starts.forEach((s,i)=>{if(r.day>=localDay(Date.parse(s.start))){const p=part.periods[i];p.calls+=Number(r.n)||0;p.input+=Number(r.i)||0;p.output+=Number(r.o)||0;p.cacheRead+=Number(r.r)||0;p.cacheWrite+=Number(r.w)||0;}});
      }
    }
    const list=[...out.values()];
    if(list.some(p=>p.periods.some(q=>Object.values(q).some(v=>typeof v==='number'&&(!Number.isSafeInteger(v)||v<0)))))
      return [unknown(starts,'Infinitary’s usage database holds Copilot calls this version cannot read.')];
    // Read and empty: one zero part for the machine's login, so the account sees a read source.
    // Without a Copilot account and calls Infinitary is not used for Copilot here.
    return list.length?list:accounts.length?[{tool:TOOL,status:'available',...attribute(null),periods:blank(starts)}]:[];
  } catch {
    return [unknown(starts,'Infinitary’s usage database could not be read right now.')];
  } finally {try{db?.close();}catch{}}
}
async function infinitaryTokens(periods,options={}) {
  const home=options.home??os.homedir(),env=options.env??process.env,read=options.readJson??readJson;
  const starts=Array.isArray(periods)?periods.filter(p=>TOKEN_PERIODS.includes(p?.id)&&ISO_START.test(p.start??'')&&Number.isFinite(Date.parse(p.start))):[];
  if(!starts.length||new Set(starts.map(p=>p.id)).size!==starts.length)return undefined;
  const root=options.root??path.join(appData(home,env),'infinitary'),file=path.join(root,'firstmate.db');
  try{if(!(await fs.stat(file)).isFile())return undefined;}catch{return undefined;} // Infinitary is not used here.
  let sqlite=options.sqlite;if(sqlite===undefined){try{sqlite=require('node:sqlite');}catch{sqlite=null;}}
  if(!sqlite?.DatabaseSync)return {parts:[unknown(starts,'This computer’s Node has no built-in SQLite (node:sqlite without a flag), so Infinitary tokens cannot be read.')]};
  const registry=await read(path.join(root,'accounts','registry.json'),false),onlyLogin=await machineLogin(home,env,read);
  return {parts:readDatabase(file,starts,sqlite,registry,onlyLogin)};
}
module.exports={infinitaryTokens};
if(require.main===module || process.argv[1]?.startsWith('{')) {
  let request={};try{request=JSON.parse(process.argv.at(-1));}catch{}
  infinitaryTokens(request.tokens).then(value=>console.log(JSON.stringify(value?{tokens:value}:{}))).catch(()=>console.log(JSON.stringify({error:'Infinitary tokens could not be read.'})));
}

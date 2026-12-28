// Pull requests for the repo under the panel's folder, read through the GitHub CLI.
// Pure helpers here; main.js owns exec calls and rendering.
export const PR_FIELDS = 'number,title,url,state,isDraft,author,createdAt,mergedAt,closedAt,body,statusCheckRollup,headRefName,headRefOid,mergeable';
export const PR_PAGE_SIZE = 10;

// The public host exec API has no env option. Scope GH_REPO in one child only;
// gh api does not accept -R, and account wrappers cannot inspect GraphQL bodies.
export const GH_REPOSITORY_ENV = `const {spawnSync}=require('node:child_process');
const [repo,argv,limit]=process.argv.slice(1);
const r=spawnSync('gh',JSON.parse(argv),{env:{...process.env,GH_REPO:repo},encoding:'utf8',windowsHide:true,maxBuffer:8*1024*1024,timeout:Number(limit)});
process.stdout.write(r.stdout||'');process.stderr.write(r.stderr||'');
if(r.error)process.stderr.write(r.error.code==='ETIMEDOUT'?'GitHub command timed out':String(r.error.message));
process.exitCode=r.status??1;`;
// Session memory only: never publish credentials, PR inventories or promises to
// persisted shared state. Both ordinary and coordinator readers use this boundary.
const readers = new WeakMap(), responsePayloads=new WeakMap();
function readProgress(options) {if(options.onProgress&&(!options.current||options.current()))options.onProgress();}
function subscribeProgress(job,options) {if(options.onProgress)job.progressObservers?.set(options.onProgress,()=>readProgress(options));}
// Multiple policies inspect one reply; parse it once, never keep it alive in a
// durable/shared cache or repeatedly decode a large successful GraphQL body.
function responsePayload(result) {
  if(!result || typeof result!=='object')return null;
  const cached=responsePayloads.get(result);if(cached && cached.stdout===result.stdout)return cached.payload;
  let payload;try{payload=JSON.parse(pullPayload(result.stdout));}catch{}
  responsePayloads.set(result,{stdout:result.stdout,payload});return payload;
}
// Exit status is an operation contract, not a GitHub health verdict. Callers
// may accept additional normal outcomes (detached HEAD, scoped GraphQL aliases).
// No contract can turn a transport/HTTP refusal into successful read evidence.
function acceptedRead(result,options={}) {
  if(!result || result.signal || result.timed_out || result.timedOut || /^HTTP[^\n]*\b[45]\d\d\b/im.test(result.stdout??''))return false;
  return result.code===0&&!responsePayload(result)?.errors?.length || options.acceptResult?.(result)===true;
}
export const quietRead = error => error?.quiet === true;
export const READ_RECHECK_INTERVAL=10000;
export const actionableRead = failure => Boolean(failure?.message && ['cli','auth','access','notfound','repository'].includes(failure.kind));
export const GITHUB_RETRYING='GitHub is not responding. Retrying.';
export const readOutage=(error,now=Date.now())=>quietRead(error) && error.remote && ['remote','transport'].includes(error.kind)
  && Number.isFinite(error.since) && now-error.since>=300000 ? GITHUB_RETRYING : null;
export function readDebugText(result) {
  const payload=responsePayload(result);
  const parts=[result?.stderr,result?.message,typeof result==='string'?result:null,payload?.message,/^HTTP[^\r\n]+/.exec(result?.stdout??'')?.[0],...(Array.isArray(payload?.errors)?payload.errors.map(e=>e?.message):[])];
  return [...new Set(parts.filter(value=>typeof value==='string'&&value))].join('\n')
    .replace(/\b(?:gh[pousr]_[A-Za-z0-9_]+|github_pat_[A-Za-z0-9_]+)\b/g,'[credential]')
    .replace(/((?:authorization|(?:GH|GITHUB)(?:_ENTERPRISE)?_TOKEN)\s*[:=]\s*)(?:bearer\s+|token\s+)?[^\s"']+/gi,'$1[credential]')
    .replace(/(https?:\/\/)[^\s/@]+:[^\s/@]+@/gi,'$1[credential]@');
}
// Failure evidence only: never scan successful PR titles/bodies for diagnostics.
export function readFailureKind(result) {
  if(result?.quiet || result?.obsolete || result?.name==='SyntaxError')return null;
  const payload=responsePayload(result);
  const failed=Object.prototype.toString.call(result)==='[object Error]' || typeof result==='string'
    || result?.code!=null && result.code!==0 || result?.signal || result?.timed_out || result?.timedOut
    || result?.rateLimited || payload?.rateLimited || /^HTTP[^\n]*\b[45]\d\d\b/im.test(result?.stdout??'') || payload?.errors?.length;
  if(!failed)return null;
  const text=[result?.code,result?.stderr,result?.message,typeof result==='string'?result:'',payload?.message,
    ...(Array.isArray(payload?.errors)?payload.errors.map(e=>e?.message):[])].filter(Boolean).join('\n');
  if(/program not found|not recognized|\bENOENT\b|auth login|not logged in|bad credentials|HTTP(?:\/[\d.]+)?\s+401|authentication (?:failed|required)|requires authentication|not authenticated/i.test(text)
    || /^HTTP[^\n]*\b401\b/im.test(result?.stdout??''))return null;
  if(rateRefusal(result))return 'rate';
  if(/^HTTP[^\n]*\b403\b/im.test(result?.stdout??'') || /HTTP(?:\/[\d.]+)?\s+403|resource not accessible|permission denied/i.test(text))return null;
  if(result?.timed_out || result?.timedOut || /\b(?:ETIMEDOUT|ESOCKETTIMEDOUT)\b|timeout|timed out|deadline exceeded/i.test(text))return 'transport';
  const code=Number(result?.code);
  if(result?.signal || code<0 || code>=0x80000000 || /failed to (?:start|spawn|execute)|process init|\bEAGAIN\b|\bENOMEM\b/i.test(text))return null;
  if(/something went wrong while executing your query|\bINTERNAL(?:_SERVER)?_ERROR\b|\bHTTP(?:\/[\d.]+)?\s+5\d\d\b/i.test(text)
    || /^HTTP[^\n]*\b5\d\d\b/im.test(result?.stdout??''))return 'remote';
  if(/unexpected EOF|\bEOF\b|\b(?:ENOTFOUND|EAI_AGAIN|ECONN\w*|EHOSTUNREACH|ENETUNREACH|EPIPE)\b|could not resolve host|no such host|network(?: is)? (?:unreachable|down)|connection (?:was )?(?:reset|refused|closed|aborted)|no route to host|temporary failure in name resolution|failed to connect|TLS handshake|dial tcp/i.test(text))return 'transport';
  return null;
}
export function readRetryDelay(result,now=Date.now()) {
  const text=`${result?.stdout??''}\n${result?.stderr??''}`;
  const header=result?.headers?.['x-ratelimit-reset']??result?.headers?.['X-RateLimit-Reset']??/^x-ratelimit-reset:\s*([^\r\n]+)/im.exec(text)?.[1];
  let reset=Number(header)*1000;
  const value=responsePayload(result);reset=Math.max(reset||0,Date.parse(value?.data?.rateLimit?.resetAt??value?.resetAt??'')||0);
  return Math.max(pullRetryAfter(result,now),Number.isFinite(reset)?reset-now:0,0);
}
// Obsolete snapshots are concurrency control, not actionable failures.
// Reuse bounded scheduling and never publish their partial facts.
export const obsoleteRead = (cause,now=Date.now()) => Object.assign(new Error('GitHub snapshot superseded'),{quiet:true,quietCause:'obsolete',cause,retryAt:now+10000});
export function clearReadWake(owner) {owner?.readWake?.task?.cancel?.();if(owner)owner.readWake=null;}
export function retryRead(owner, cx, error, run) {
  if(!quietRead(error))return false;
  const due=error.retryAt??Date.now()+900000;
  if(owner.readWake&&owner.readWake.due<=due&&!owner.readWake.task?.is_done?.())return true;
  clearReadWake(owner);
  const wake=owner.readWake={due};
  wake.task=cx.timer?.after(Math.max(1,due-Date.now()),view=>{
    if(owner.readWake!==wake)return;
    owner.readWake=null;run(view);view.notify();
  });
  return true;
}
export class GitReads {
  constructor({now=()=>Date.now(),random=()=>Math.random(),debug=line=>console.log(`[custom-changes:debug] ${line}`),log=line=>console.log(line),onDiagnostic=()=>{}}={}) {this.now=now;this.random=random;this.debug=debug;this.debugEntries=[];this.failures=new Map();this.cooldowns=new Map();this.log=log;this.onDiagnostic=onDiagnostic;this.diagnostics=new Map();this.diagnosticSequence=0;this.routes=new Map();this.pending=new Map();this.tails=new Map();this.facts=new Map();this.targets=new Map();this.lists=new Map();this.generation=0;this.versions=new Map();this.transports=new Map();}
  interrupted() {return Object.assign(new Error('Git read interrupted'),{quiet:true,quietCause:'host-pending',retryAt:this.now()+READ_RECHECK_INTERVAL});}
  async transport(scope,options,run) {
    // This counts unsettled facade calls, not visible requests or native exec
    // leases. A deadline must not free a slot while the host promise is held.
    const lane=options.lane??'foreground',limit=lane==='foreground'?16:2;
    const flights=[...this.transports.values()].filter(flight=>flight.lane===lane);
    if(flights.length>=limit||flights.filter(flight=>flight.scope===scope).length>=2)throw this.interrupted();
    const ticket={lane,scope};this.transports.set(ticket,ticket);
    try{return await run();}finally{this.transports.delete(ticket);}
  }
  shareDiagnostics(shared,setShared) {
    const key='custom.git.read-diagnostics',queued=new Map();let scheduled=false;
    const newer=(previous,incoming)=>previous&&(previous.startedAt>incoming.startedAt || previous.startedAt===incoming.startedAt&&previous.attempt>incoming.attempt);
    const newerRefusal=(a,b)=>a?.lastRefusalAt!=null && (b?.lastRefusalAt==null || a.lastRefusalAt>b.lastRefusalAt
      || a.lastRefusalAt===b.lastRefusalAt && a.retryAt>b.retryAt);
    const withRefusal=(record,evidence)=>newerRefusal(evidence,record)?{...record,lastRefusalAt:evidence.lastRefusalAt,retryAt:evidence.retryAt}:record;
    const publish=(records,refusal=false)=>{
      try {
        const state=shared(key),entries={...(state?.version===1?state.entries:{})};let changed=false;
        for(const record of records){
          const prior=entries[record.key];
          if(refusal && !newerRefusal(record,prior))continue;
          const local=this.diagnostics.get(record.key),current=newer(local,record)?local:record;
          if(!refusal && newer(prior,record))continue;
          // Late refusal evidence may augment newer phase facts, but cannot
          // replace them. Routine completions cannot erase published evidence.
          const value=refusal?withRefusal(newer(prior,current)?prior:current,record):withRefusal(record,prior);
          if(prior && ['phase','outcome','lastRefusalAt','retryAt'].every(field=>prior[field]===value[field]))continue;
          entries[record.key]=value;changed=true;
        }
        if(changed)setShared(key,{version:1,entries:Object.fromEntries(Object.entries(entries).sort((a,b)=>b[1].at-a[1].at).slice(0,128))});
      }catch{} // Best-effort diagnostics never affect reads or UI.
    };
    this.onDiagnostic=(record,refusal=false)=>{
      if(refusal){publish([record],true);return;}
      // Ordinary queue/transport progress stays private to the read owner.
      if(record.outcome==='queued'||record.outcome==='reading'||newer(queued.get(record.key),record)||newer(this.diagnostics.get(record.key),record))return;
      queued.delete(record.key);queued.set(record.key,record);
      if(queued.size>128)queued.delete(queued.keys().next().value);
      if(scheduled)return;scheduled=true;
      Promise.resolve().then(()=>{scheduled=false;const completed=[...queued.values()];queued.clear();publish(completed);});
    };
  }
  diagnosticBatch() {
    const results=new Map();
    return {observe:record=>{if(record.outcome!=='queued'&&record.outcome!=='reading')results.set(record.key,record);},
      flush:()=>{for(const record of results.values())try{this.onDiagnostic(record);}catch{}results.clear();}};
  }
  async composedDiagnostics(options,run) {
    if(options.observeDiagnostic)return run(options);
    // Publish one settled diagnostic for list/target plus its checks, not a
    // shared invalidation for each prefix. Genuine rate refusals bypass this.
    const batch=this.diagnosticBatch();
    try{return await run({...options,observeDiagnostic:batch.observe});}finally{batch.flush();}
  }
  beginDiagnostic(args,repository,options) {
    if(typeof repository!=='string' || repository.length>256 || !/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(repository) || repository.split('/').some(p=>p==='.'||p==='..'))return null;
    const machine=options.on??null;if(machine!==null && (typeof machine!=='string'||!/^[A-Za-z0-9_.-]{1,128}$/.test(machine)))return null;
    const query=Array.isArray(args)?args.find(a=>typeof a==='string'&&a.startsWith('query='))??'':'';
    const phase=query.includes('pageInfo')?'list':query.includes(':pullRequest(')?(query.includes(' title ')?'target':query.includes('contexts(')?'detail':'state'):query.includes('totalCount')?'count':args?.[0]==='pr'?'detail':args?.[1]==='user'?'account':'repository';
    const key=JSON.stringify([machine,repository.toLowerCase()]),previous=this.diagnostics.get(key);
    const record={key,machine,repository:repository.toLowerCase(),phase,outcome:'queued',at:this.now(),startedAt:this.now(),attempt:++this.diagnosticSequence,
      ...(previous?.lastRefusalAt!=null?{lastRefusalAt:previous.lastRefusalAt,retryAt:previous.retryAt}:{})};
    this.diagnostics.delete(key);this.diagnostics.set(key,record);
    while(this.diagnostics.size>128)this.diagnostics.delete(this.diagnostics.keys().next().value);
    this.recordDiagnostic(record,'queued',null,options.observeDiagnostic);return record;
  }
  recordDiagnostic(record,outcome,error=null,observe) {
    if(!record)return;
    const latest=this.diagnostics.get(record.key);if(!latest)return;
    const refusal=outcome==='quiet-refusal' && error?.quietCause==='refusal';
    if(latest.attempt!==record.attempt && !refusal)return;
    const value={...latest,...(latest.attempt===record.attempt?{outcome,at:this.now()}:{}),
      ...(refusal?{lastRefusalAt:this.now(),retryAt:error.retryAt}
        :(outcome==='cooldown-skip' || outcome==='quiet-refusal') && latest.lastRefusalAt==null?{retryAt:error.retryAt}:{})};
    this.diagnostics.delete(record.key);this.diagnostics.set(record.key,value);
    // Publish a genuine refusal on this yielded turn, even if a newer phase
    // is still reading or the composed caller never gets to flush its batch.
    Promise.resolve().then(()=>{try{if(refusal)this.onDiagnostic({...value},true);else (observe??this.onDiagnostic)({...value});}catch{}});
  }
  retireObsolete() {
    // A native-aborted owner may never settle its JS promise/finally. Retire
    // only leases whose consumers have all lost authority, never live work,
    // cached facts, rate state or generation ordering.
    // A batched target has one promise per alias but the same subscribers.
    // Recheck each subscriber set once in this synchronous sweep, never across
    // a yield or at the dispatch/publication gates.
    const checked=new Map();
    const obsolete=({consumers})=>{
      if(!consumers)return false;
      if(!checked.has(consumers)){
        let retired=false;try{retired=consumers.every(current=>!current());}catch{}
        checked.set(consumers,retired);
      }
      return checked.get(consumers);
    };
    const surviving=new Map();
    for(const [key,job]of this.pending)if(obsolete(job))this.pending.delete(key);else if(job.scope)surviving.set(job.scope,job);
    for(const [scope,job]of this.tails)if(obsolete(job)) {
      if(surviving.has(scope))this.tails.set(scope,surviving.get(scope));else this.tails.delete(scope);
    }
    for(const map of [this.lists,this.targets])for(const [key,job]of map)if(obsolete(job))map.delete(key);
  }
  beginManual(options={},current=()=>true) {
    const manual={remaining:1,expires:this.now()+120000,fresh:true};
    manual.recovery={owner:this,route:this.route(options),current,closed:false,failed:false,
      snapshots:new Map(this.cooldowns),attempts:new Set(),covered:new Map()};
    return manual;
  }
  manualCurrent(manual,options) {
    const r=manual?.recovery;
    return Boolean(r?.owner===this && !r.closed && !r.failed && manual.expires>=this.now()
      && (!options || r.route===this.route(options)) && r.current());
  }
  finishManual(manual,success=true) {
    const r=manual?.recovery;if(r?.owner!==this || r.closed)return;
    if(success && this.manualCurrent(manual))for(const [scope,{cooldown,state,version}]of r.covered) {
      if(this.cooldowns.get(scope)!==cooldown || (state.version??0)!==version || state.until>this.now())continue;
      this.cooldowns.delete(scope);
      for(const [key,value]of this.failures)if(value.cooldown===cooldown)this.failures.delete(key);
    }
    r.closed=true;r.snapshots.clear();r.covered.clear();r.attempts.clear();
  }
  route(options={}) {return JSON.stringify([options.on??null,options.credentialScope??null]);}
  state(options) {const key=options?.local?JSON.stringify(['local',options.on??null]):options?.on??'';if(!this.routes.has(key))this.routes.set(key,{until:0,episode:false});return this.routes.get(key);}
  refusal(result,repository,options={}) {
    const state=this.state(options);state.version=(state.version??0)+1;state.until=Math.max(state.until??0,this.now()+Math.max(900000,readRetryDelay(result,this.now())));
    if(!state.episode) {state.episode=true;try{this.log(`[custom-changes] GitHub rate refusal; reads paused (${repository??'repository lookup'})`);}catch {}}
    return Object.assign(new Error('GitHub read deferred'),{kind:'rate',quiet:true,quietCause:'refusal',retryAt:state.until});
  }
  recordFailure(result) {
    if(result?.quiet || result?.obsolete)return;
    const payload=responsePayload(result);
    if(result?.code===0 && !result.signal && !result.timed_out && !result.timedOut && !payload?.errors?.length && !payload?.rateLimited && !result.rateLimited && !/^HTTP[^\n]*\b[45]\d\d\b/im.test(result.stdout??''))return;
    const text=readDebugText(result);if(!text)return;
    const last=this.debugEntries.at(-1);if(last?.text===text){last.at=this.now();return;}
    this.debugEntries.push({at:this.now(),text});
    let size=this.debugEntries.reduce((sum,e)=>sum+e.text.length,0);
    while(this.debugEntries.length>1 && (this.debugEntries.length>64 || size>1048576))size-=this.debugEntries.shift().text.length;
    try{this.debug(text);}catch{} // Private debug sink cannot affect recovery.
  }
  failureScope(repository,options) {return JSON.stringify([this.route(options),repository?.toLowerCase()??options.cwd??'',options.local??false,options.lane??null]);}
  defer(result,key,repository,options={}) {
    if(quietRead(result))return result;
    if(/\bexceeded the per-runtime outstanding host task limit of \d+\b/.test(result?.message??''))return this.interrupted();
    this.recordFailure(result);
    const kind=readFailureKind(result);if(!kind)return null;
    if(kind==='rate')return this.refusal(result,repository,options);
    const scope=this.failureScope(repository,options),id=JSON.stringify([scope,key]),old=this.failures.get(id);
    const attempt=(old?.attempt??0)+1,delay=Math.min(60000,2000*2**Math.min(attempt-1,6));
    const error=Object.assign(new Error('Git read deferred'),{kind,quiet:true,quietCause:'transient',since:old?.since??this.now(),remote:!options.local,
      retryAt:this.now()+Math.max(readRetryDelay(result,this.now()),delay*(0.5+0.5*this.random())),serverRetryAt:this.now()+readRetryDelay(result,this.now())});
    this.failures.delete(id);this.failures.set(id,{attempt,since:error.since,cooldown:error,serverRetryAt:this.now()+readRetryDelay(result,this.now())});this.cooldowns.delete(scope);this.cooldowns.set(scope,error);
    while(this.failures.size>256)this.failures.delete(this.failures.keys().next().value);
    while(this.cooldowns.size>256)this.cooldowns.delete(this.cooldowns.keys().next().value);
    return error;
  }
  async read(key,repository,options,run) {
    if(options.current && !options.current())throw obsoleteRead('request-retired',this.now());
    this.retireObsolete();
    const state=this.state(options),id=JSON.stringify([this.route(options),repository?.toLowerCase()??[options.cwd??'',++this.generation],options.lane??null,key,...(options.fresh?[++this.generation]:[])]);
    const bypass=options.manual?.remaining>0 && (options.manual.expires==null || options.manual.expires>=this.now())
      && (!options.manual.recovery || this.manualCurrent(options.manual,options));
    if(bypass && !options.local)options.manual.remaining--; // An earlier healthy click is not a future bypass credit.
    if(this.pending.has(id)) {
      const job=this.pending.get(id);job.consumers.push(options.current??(()=>true));return job.then(result=>{if(acceptedRead(result,options))readProgress(options);return result;});
    }
    const consumers=[options.current??(()=>true)],current=()=>consumers.some(consumer=>consumer());
    const diagnostic=this.beginDiagnostic(key,repository,options);
    if(state.until>this.now() && !bypass) {
      const error=Object.assign(new Error('GitHub read deferred'),{kind:'rate',quiet:true,quietCause:'cooldown',retryAt:state.until});
      this.recordDiagnostic(diagnostic,'cooldown-skip',error,options.observeDiagnostic);throw error;
    }
    const failureScope=this.failureScope(repository,options),operation=JSON.stringify([failureScope,key]),recovery=options.manual?.recovery;
    const manualCurrent=()=>this.manualCurrent(options.manual,options);
    const permits=()=>{
      const cooldown=this.cooldowns.get(failureScope);
      return manualCurrent() && !recovery.attempts.has(operation) && recovery.snapshots.get(failureScope)===cooldown
        && cooldown?.serverRetryAt<=this.now();
    };
    const deferred=()=>{const error=this.cooldowns.get(failureScope);return error?.retryAt>this.now()?Object.assign(new Error('Git read deferred'),error,{quietCause:'cooldown'}):null;};
    const skipped=!permits()&&deferred();if(skipped){this.recordDiagnostic(diagnostic,'cooldown-skip',skipped,options.observeDiagnostic);throw skipped;}
    const scope=repository?JSON.stringify([this.route(options),repository.toLowerCase(),options.lane??null]):null,previous=scope?this.tails.get(scope):null;
    const job=(async()=>{
      if(previous)await previous.catch(()=>{});
      if(state.until>this.now() && !bypass)throw Object.assign(new Error('GitHub read deferred'),{kind:'rate',quiet:true,quietCause:'cooldown',retryAt:state.until});
      if(!current())throw obsoleteRead('request-retired',this.now());
      if(!permits() && deferred())throw deferred();
      if(manualCurrent())recovery.attempts.add(operation);
      this.recordDiagnostic(diagnostic,'reading',null,options.observeDiagnostic);
      const admitted=state.version??0,failureId=JSON.stringify([failureScope,key]);
      const failure=this.failures.get(failureId),cooldown=this.cooldowns.get(failureScope);let result;
      try{result=await this.transport(failureScope,options,()=>run(current));}catch(error){throw this.defer(error,key,repository,options)??error;}
      const error=this.defer(result,key,repository,options);if(error)throw error;
      const success=acceptedRead(result,options);
      if(success && current()) {
        // Every operation in this one refresh may cross its captured client
        // backoff once. Only the owner completing the whole refresh retires
        // covered cooldowns; no successful prefix consumes recovery permission.
        if(manualCurrent() && recovery.snapshots.get(failureScope)===cooldown && cooldown?.serverRetryAt<=this.now()
          && this.cooldowns.get(failureScope)===cooldown)recovery.covered.set(failureScope,{cooldown,state,version:admitted});
        if(this.failures.get(failureId)===failure)this.failures.delete(failureId);
        if((state.version??0)===admitted){state.until=0;state.episode=false;}
      }
      return result;
    })();
    job.consumers=consumers;job.scope=scope;this.pending.set(id,job);if(scope)this.tails.set(scope,job);
    try{const result=await job;
      const accepted=acceptedRead(result,options);if(accepted)readProgress(options);
      if(!options.local && manualCurrent() && !accepted)recovery.failed=true;
      this.recordDiagnostic(diagnostic,accepted?'success':'failure',null,options.observeDiagnostic);return result;}
    catch(error){
      const failed=!options.local && !error?.obsolete && !['obsolete','cooldown'].includes(error?.quietCause)
        && (!quietRead(error)||['remote','transport','rate'].includes(error.kind));
      if(failed && manualCurrent())recovery.failed=true;
      this.recordDiagnostic(diagnostic,error?.quietCause==='refusal'?'quiet-refusal':error?.quietCause==='cooldown'?'cooldown-skip':error?.quietCause==='transient'?'quiet-refusal':quietRead(error)?'obsolete':'failure',error,options.observeDiagnostic);throw error;
    }
    finally{if(this.pending.get(id)===job)this.pending.delete(id);if(scope && this.tails.get(scope)===job)this.tails.delete(scope);}
  }
}
export function gitReads(exec) {if(!readers.has(exec))readers.set(exec,new GitReads());return readers.get(exec);}
// Root/branch/footer reads reuse the same failure policy and admission. They
// cannot prove a GitHub outage and never turn uncertainty into a null link.
export function localRead(exec,key,options,run) {
  return gitReads(exec).read(key,null,{...options,local:true},run);
}
export function rateRefusal(result) {
  if(result?.name==='SyntaxError')return false;
  const code=Number(result?.code);
  if(result?.signal || result?.timed_out || result?.timedOut || code<0 || code>=0x80000000
      || /^(?:ENOTFOUND|EAI_AGAIN|ECONN\w*|ETIMEDOUT|EHOSTUNREACH|ENETUNREACH|EPIPE|ENOENT|EAGAIN|ENOMEM|EPERM|EACCES)$/i.test(String(result?.code??'')))return false;
  if(result?.kind==='rate' || result?.rateLimited===true)return true;
  const payload=responsePayload(result);
  if(payload?.rateLimited===true)return true;
  const responseMessage=(Number(result?.code)!==0 || /^HTTP[^\n]*\b[45]\d\d\b/im.test(result?.stdout??''))?payload?.message:null;
  const text=[result?.stderr,result?.message,responseMessage,...(Array.isArray(payload?.errors)?payload.errors:[]).map(e=>`${e?.type??''} ${e?.message??''}`)].filter(Boolean).join('\n');
  if(/^HTTP[^\n]*\b401\b/im.test(result?.stdout??'') || /auth login|not logged in|bad credentials|HTTP 401|permission denied|resource not accessible|timed? out|timeout|could not resolve host|network is unreachable|cannot start|failed to (?:start|spawn|execute)|\bEAGAIN\b|\bENOMEM\b|process init/i.test(text))return false;
  const headers=`${result?.stdout??''}\n${result?.stderr??''}`;
  if((/^HTTP[^\n]*\b(?:403|429)\b/im.test(headers) || /HTTP (?:403|429)/i.test(text))
    && (/^(?:x-ratelimit-remaining):\s*0\s*$/im.test(headers) || String(result?.headers?.['x-ratelimit-remaining']??result?.headers?.['X-RateLimit-Remaining'])==='0'))return true;
  return /\b(?:API|GitHub|secondary|primary) rate[ -]limit\b|\brate[ -]limit (?:already |has been |is )?(?:exceeded|reached|exhausted)\b|\bRATE_LIMITED\b|\bHTTP 429\b|abuse detection mechanism/i.test(text)
    || /^HTTP[^\n]*\b429\b/im.test(result?.stdout??'');
}
export function repositoryRead(exec, args, repository, options = {}) {
  if(args[0]==='api' && (typeof repository!=='string' || repository.trim()!==repository || !/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(repository) || repository.split('/').some(p=>p==='.'||p==='..')))throw Error('Invalid GitHub repository');
  const {current,manual,credentialScope,skipList,generation,fresh,acceptResult,onProgress,observeDiagnostic,lane,...transport}=options;
  return gitReads(exec).read(args,repository,options,active=>{
    const native={...transport,read:true,current:active,coalesce:!fresh,...(lane==='discovery'?{key:'git-discovery'}:{})};
    if(args[0]!=='api')return exec('gh',args,native);
    return exec('node',['-e',GH_REPOSITORY_ENV,repository,JSON.stringify(args),String(Math.max(1,Math.min(native.timeout??30000,30000)-1000))],native);
  });
}

// Diagnose with the same repository routing and inherited credential, not the
// globally active gh login. Only a validated public login leaves the child.
export async function repositoryFailure(exec, result, repository, options = {}, diagnostics = null) {
  gitReads(exec).recordFailure(result);
  const failure=pullFailure(result);
  if(!repository)return failure;
  // GitHub's missing-resource response is not evidence of an account problem.
  if(failure.kind==='notfound')return {...failure,repository,message:`${repository} not found`};
  if(!['access','auth'].includes(failure.kind))return failure;
  const key=JSON.stringify([repository,options.on??null,options.cwd??null]);
  let identity=diagnostics?.get(key);
  if(!identity) {
    identity=(async()=>{
      try {
        const result=await repositoryRead(exec,['api','user','--jq','.login'],repository,{...options,timeout:5000});
        const login=result.stdout?.trim();
        if(result.code===0 && !result.signal && !result.timed_out && !result.timedOut && /^[a-z\d][a-z\d-]{0,38}(?:\[bot\])?$/i.test(login??''))return login;
      } catch {} // Unknown identity never permits a login switch.
      return null;
    })();
    diagnostics?.set(key,identity);
  }
  const account=await identity;
  return {...failure,repository,account,message:`${repository} not accessible with the GitHub account ${account??'(unknown)'}${failure.kind==='auth'?'; sign in with gh auth login':''}`};
}

// Single publication rule for every PR-read path. Queue ownership determines
// read order; epochs invalidate old contexts, and generations prevent late
// replies from replacing a newer published PR. No read path bypasses this gate.
export class PullFactsOrder {
  constructor() {this.epoch=0;this.generation=0;this.published=new Map();}
  reset() {this.epoch++;this.published.clear();}
  begin() {return {epoch:this.epoch,generation:++this.generation};}
  publish(read,key,update) {
    if(read.epoch!==this.epoch)return {accepted:false,value:null};
    const previous=this.published.get(key);
    if(previous && previous.generation>read.generation)return {accepted:false,value:previous.value};
    const value=update(previous?.value);
    this.published.set(key,{generation:read.generation,value});
    return {accepted:true,value};
  }
}

// One-shot state/check safety reads share the panel queue. Enrollment accelerates
// via events, but cannot guarantee delivery: shown open rows still get a repair.
export const CHECKS_INTERVAL = 45000;
export const STATE_SAFETY_INTERVAL = 120000;
export const CHECKS_CONFIRMATION_LIMIT = 90000;
export const needsChecks = pr => Boolean(pr && (pr.checkSummary==='pending' || pr.checks?.pending > 0 || (!pr.checks && pr.checksKnown !== true)));
export const overdueChecks = (pr,now=Date.now()) => needsChecks(pr) && (!Number.isFinite(pr.checksReadAt) || now-pr.checksReadAt>CHECKS_CONFIRMATION_LIMIT);
export class ChecksFallback {
  constructor({snapshot,read,now=()=>Date.now()}) {this.snapshot=snapshot;this.read=read;this.now=now;this.jobs=new Map();this.cooldowns=new Map();}
  clearWake(){this.wakeup?.task?.cancel?.();this.wakeup=null;}
  abandon(job) {
    const lease=job.lease;job.lease=null;job.running=false;
    lease?.abandon?.();lease?.release?.();
  }
  stop() {
    const runner=this.runner;this.runner=null;runner?.task?.cancel?.();
    for(const job of this.jobs.values())this.abandon(job);
    this.jobs.clear();this.clearWake();
  }
  recover(cx) {
    if(this.runner?.task?.is_done?.()||this.wakeup?.task?.is_done?.()){this.arm(cx);cx.notify();}
  }
  eligible(state=this.snapshot()) {
    return state?.enabled ? {...state,repositories:state.repositories.map(repo=>{
      const rows=repo.rows.filter(pr=>['open','draft'].includes(pr?.state));
      return {...repo,rows,interval:repo.uncovered || rows.some(needsChecks)?CHECKS_INTERVAL:STATE_SAFETY_INTERVAL,
        fresh:rows.some(pr=>overdueChecks(pr,this.now()))};
    }).filter(repo=>repo.rows.length)} : null;
  }
  sync(cx,state=this.eligible()) {
    if(!state) {this.stop();return;}
    for(const [name,until]of this.cooldowns)if(until<=this.now())this.cooldowns.delete(name);
    const wanted=new Set(state.repositories.map(repo=>repo.name));
    for(const [name,job] of this.jobs)if(job.scope!==state.scope || !wanted.has(name)){this.jobs.delete(name);this.abandon(job);}
    for(const repo of state.repositories) {
      const job=this.jobs.get(repo.name);
      if(!job)this.jobs.set(repo.name,{scope:state.scope,interval:repo.interval,due:Math.max(this.now()+repo.interval,this.cooldowns.get(repo.name)??0),failures:0});
      else if(job.interval!==repo.interval) {job.interval=repo.interval;if(!job.running && !job.failures)job.due=Math.max(this.now()+repo.interval,this.cooldowns.get(repo.name)??0);}
    }
    this.arm(cx);
  }
  arm(cx) {
    if(this.runner?.task?.is_done?.()) {
      // A stopped host task may skip its entire body or its finally. Revoke
      // its domain read before another runner can use the same job.
      this.runner=null;
      for(const [name,job] of this.jobs)if(job.running){
        this.abandon(job);job.due=Math.max(this.now()+READ_RECHECK_INTERVAL,this.cooldowns.get(name)??0);
      }
    }
    const due=Math.min(Infinity,...[...this.jobs.values()].filter(j=>!j.running).map(j=>Math.max(j.due,this.cooldownUntil??0)));
    if(this.runner||!Number.isFinite(due)){this.clearWake();return;}
    if(this.wakeup?.due===due&&!this.wakeup.task?.is_done?.())return;
    this.clearWake();const wakeup=this.wakeup={due};
    wakeup.task=cx.timer?.after(Math.max(0,due-this.now()),view=>{
      if(this.wakeup!==wakeup)return;
      this.wakeup=null;const runner=this.runner={};
      runner.task=view.spawn(async next=>{
        await Promise.resolve();if(this.runner!==runner)return;
        try{await this.run(next,runner);}finally{if(this.runner===runner){this.runner=null;this.arm(next);}}
      });
    });
  }
  async run(cx,runner=this.runner) {
    const state=this.eligible();if(!state) {this.stop();return;}
    if(this.now()<(this.cooldownUntil??0)) {this.arm(cx);return;}
    for(const repo of state.repositories) {
      const job=this.jobs.get(repo.name);
      if(!job || job.running || job.due>this.now())continue;
      const lease=job.lease={};
      const current=()=>{
        if(this.jobs.get(repo.name)!==job || job.lease!==lease)return false;
        const live=this.eligible();
        return live?.scope===job.scope && live.repositories.some(r=>r.name===repo.name && r.rows.length);
      };
      if(!current())continue;
      job.running=true;
      let result;
      const retire=(view=cx)=>{
        if(this.jobs.get(repo.name)!==job||job.lease!==lease)return;
        job.lease=null;job.running=false;job.due=Math.max(this.now()+READ_RECHECK_INTERVAL,this.cooldowns.get(repo.name)??0,this.cooldownUntil??0);this.arm(view);
      };
      const released=new Promise(resolve=>{lease.release=()=>resolve({failed:true,retryAfter:READ_RECHECK_INTERVAL});});
      try {result=await Promise.race([this.read(repo,cx,current,view=>{retire(view);lease.release();},abandon=>{lease.abandon=abandon;}),released]);}catch {result={failed:true};}
      if(runner&&this.runner!==runner)return;
      if(this.jobs.get(repo.name)!==job)continue;
      if(job.lease!==lease)return; // Late cleanup cannot retire a replacement flight.
      job.lease=null;job.running=false;
      if(result?.busy)job.due=this.now()+1000;
      else if(result?.failed) {
        job.failures++;
        // A shared cooldown's last few seconds are not a new rate refusal.
        // The read gate owns its absolute expiry and fifteen-minute floor.
        job.due=Number.isFinite(result.retryAt) ? Math.max(this.now()+1,result.retryAt)
          : this.now()+Math.max(result.rateLimited?900000:0,result.retryAfter??0,Math.min(720000,CHECKS_INTERVAL*2**Math.min(job.failures,4)));
        if(result.rateLimited || result.retryAfter)this.cooldowns.set(repo.name,job.due);
        // Repositories in this panel share the machine's account. A secondary
        // refusal must not immediately fan out into the next repository.
        if(result.rateLimited) {this.cooldownUntil=job.due;break;}
      } else {job.failures=0;job.due=this.now()+job.interval;}
    }
    this.sync(cx);
  }
}

// One repository batch for shown open rows (or uncovered pending checks).
// State and checks travel together; unrelated tasks stay intact.
// Keep each query comfortably below Windows' 32K argv ceiling, including
// quoting/remote wrappers. A repository job holds its lease across all chunks.
export const CHECKS_BATCH_SIZE = 20;
export const STATE_BATCH_SIZE = 40;
const summaryState=value=>value==null?null:['SUCCESS'].includes(value)?'success':['FAILURE','ERROR'].includes(value)?'failure':['PENDING','EXPECTED'].includes(value)?'pending':undefined;
// gh --include exposes Retry-After on failures; pure JSON remains useful in fixtures.
export function pullPayload(stdout) {
  const text=String(stdout??'');
  return /^HTTP\//i.test(text)?text.slice(text.search(/\r?\n\r?\n/)).trim():text;
}
export function pullRetryAfter(result,now=Date.now()) {
  if(Number.isFinite(result?.retryAfter))return Math.max(0,result.retryAfter);
  try{const value=JSON.parse(result?.stdout);if(value?.rateLimited && Number.isFinite(value.retryAfter))return Math.max(0,value.retryAfter);}catch {}
  const header=result?.headers?.['retry-after']??result?.headers?.['Retry-After']??/^retry-after:\s*([^\r\n]+)/im.exec(`${result?.stdout??''}\n${result?.stderr??''}`)?.[1];
  if(header==null)return 0;
  const seconds=Number(header);
  return Number.isFinite(seconds)?Math.max(0,seconds*1000):Math.max(0,Date.parse(header)-now)||0;
}
// Keep context shape/counting identical on probes and full-detail refreshes.
const CHECK_CONTEXT_FIELDS='contexts(first:100){pageInfo{hasNextPage} nodes{... on CheckRun{name status conclusion startedAt completedAt detailsUrl checkSuite{workflowRun{workflow{name}}}} ... on StatusContext{context state createdAt}}}';
function contextChecks(rollup) {
  if(rollup?.contexts?.pageInfo?.hasNextPage)throw Error('Incomplete checks contexts');
  if(rollup && !Array.isArray(rollup.contexts?.nodes))throw Error('Incomplete checks contexts');
  return checks((rollup?.contexts?.nodes??[]).map(c=>({...c,workflowName:c.checkSuite?.workflowRun?.workflow?.name??null})));
}
export function stateBatches(rows) {
  const batches=[];let batch=[],detailed=0;
  for(const row of rows) {
    const detail=needsChecks(row);
    if(batch.length===STATE_BATCH_SIZE || (detail && detailed===CHECKS_BATCH_SIZE)) {batches.push(batch);batch=[];detailed=0;}
    batch.push(row);if(detail)detailed++;
  }
  if(batch.length)batches.push(batch);
  return batches;
}
export function pullStateArgs(numbers,nameWithOwner,includeCounts=false,detailed=[]) {
  const [owner,name]=nameWithOwner.split('/');
  if(!numbers.length || numbers.length>STATE_BATCH_SIZE || numbers.some(n=>!Number.isSafeInteger(n)||n<1))throw Error('Invalid or oversized state batch');
  if(detailed.length>CHECKS_BATCH_SIZE || detailed.some(n=>!numbers.includes(n)))throw Error('Invalid or oversized detailed state batch');
  const fields=numbers.map(n=>`pr${n}:pullRequest(number:${n}){number state isDraft mergedAt closedAt headRefOid commits(last:1){nodes{commit{statusCheckRollup{state${detailed.includes(n)?` ${CHECK_CONTEXT_FIELDS}`:''}}}}}}`).join(' ');
  return ['api','graphql','--include','-f',`query=query($owner:String!,$name:String!){repository(owner:$owner,name:$name){${fields}${includeCounts?' open:pullRequests(states:OPEN){totalCount} closed:pullRequests(states:[CLOSED,MERGED]){totalCount}':''}}}`,'-F',`owner=${owner}`,'-F',`name=${name}`];
}
export function parsePullStates(stdout,numbers,detailed=[]) {
  const data=JSON.parse(pullPayload(stdout));
  if(data.errors?.length)throw Error(data.errors.map(e=>[e.type,e.message].filter(Boolean).join(': ')).join('; '));
  return new Map(numbers.map(number=>{
    const pr=data.data?.repository?.[`pr${number}`],rollup=pr?.commits?.nodes?.[0]?.commit?.statusCheckRollup;
    const checkSummary=summaryState(rollup?.state);
    if(pr?.number!==number || !Array.isArray(pr.commits?.nodes) || !['OPEN','CLOSED','MERGED'].includes(pr.state) || typeof pr.isDraft!=='boolean' || checkSummary===undefined || (rollup && !rollup.state))throw Error('Incomplete PR state/summary response');
    return [number,{...pr,checkSummary,...(detailed.includes(number)?{checks:contextChecks(rollup),checksReadAt:Date.now()}:rollup==null?{checks:null,checksReadAt:Date.now()}:{})}];
  }));
}
export function pendingChecksArgs(numbers, nameWithOwner, includeCounts = false) {
  const [owner,name]=nameWithOwner.split('/');
  if(!numbers.length || numbers.length>CHECKS_BATCH_SIZE || numbers.some(n=>!Number.isSafeInteger(n)||n<1))throw Error('Invalid or oversized checks batch');
  const fields=numbers.map(n=>`pr${n}:pullRequest(number:${n}){number state isDraft headRefOid commits(last:1){nodes{commit{statusCheckRollup{${CHECK_CONTEXT_FIELDS}}}}}}`).join(' ');
  return ['api','graphql','--include','-f',`query=query($owner:String!,$name:String!){repository(owner:$owner,name:$name){${fields}${includeCounts?' open:pullRequests(states:OPEN){totalCount} closed:pullRequests(states:[CLOSED,MERGED]){totalCount}':''}}}`,'-F',`owner=${owner}`,'-F',`name=${name}`];
}
export function parsePendingChecks(stdout,numbers) {
  const data=JSON.parse(pullPayload(stdout));
  if(data.errors?.length)throw Error(data.errors.map(e=>[e.type,e.message].filter(Boolean).join(': ')).join('; '));
  return new Map(numbers.map(number=>{
    const pr=data.data?.repository?.[`pr${number}`];
    if(pr?.number!==number || !Array.isArray(pr.commits?.nodes) || !['OPEN','CLOSED','MERGED'].includes(pr.state) || typeof pr.isDraft!=='boolean')throw Error('Incomplete checks/state response');
    const rollup=pr.commits.nodes[0]?.commit?.statusCheckRollup;
    return [number,{...pr,checks:contextChecks(rollup),checksReadAt:Date.now()}];
  }));
}

// Display only. Never substitute this casing for a repository identity/read key.
export function repositoryLabel(repository,...candidates) {
  const name=value=>{
    const match=/^https:\/\/github\.com\/([\w.-]+\/[\w.-]+)(?:\/pull\/\d+)?\/?$/.exec(value??'');
    const text=match?.[1]??value;
    return typeof text==='string'&&/^[\w.-]+\/[\w.-]+$/.test(text)&&!text.split('/').some(part=>part==='.'||part==='..')?text:null;
  };
  const key=name(repository)?.toLowerCase();
  return candidates.map(name).find(value=>value?.toLowerCase()===key)??name(repository)??repository;
}
export function pullListArgs(state, nameWithOwner, after = null) {
  const [owner, name] = String(nameWithOwner).split('/');
  const states = state === 'closed' ? '[CLOSED,MERGED]' : '[OPEN]';
  let query = `query($owner:String!,$name:String!,$after:String){repository(owner:$owner,name:$name){nameWithOwner open:pullRequests(states:OPEN){totalCount} closed:pullRequests(states:[CLOSED,MERGED]){totalCount} pullRequests(first:${PR_PAGE_SIZE},after:$after,states:${states},orderBy:{field:CREATED_AT,direction:DESC}){totalCount pageInfo{hasNextPage endCursor} nodes{number title url state isDraft author{login} createdAt mergedAt closedAt body headRefName headRefOid mergeable commits(last:1){nodes{commit{statusCheckRollup{state}}}}}}}}`;
  if(state==='closed')query=query.replace(/nodes\{number title[\s\S]*$/, 'nodes{number}}}}');
  return ['api', 'graphql', '--include', '-f', `query=${query}`, '-F', `owner=${owner}`, '-F', `name=${name}`,
    ...(after ? ['-f', `after=${after}`] : [])];
}

export function parsePullPage(stdout) {
  const result = JSON.parse(pullPayload(stdout) || '{}');
  if (result.errors?.length) throw new Error(result.errors.map(e => e.message).join('; '));
  const repo=result.data?.repository, page=repo?.pullRequests;
  if (!Array.isArray(page?.nodes)) throw new Error('Cannot load pull requests');
  const pulls = page.nodes.map(pr => ({...pr,repositoryName:repo.nameWithOwner??pr.repositoryName,
    checkSummary:summaryState(pr.commits?.nodes?.[0]?.commit?.statusCheckRollup?.state),
    statusCheckRollup: pr.commits?.nodes?.[0]?.commit?.statusCheckRollup?.contexts?.nodes?.map(check => ({...check,
      workflowName:check.checkSuite?.workflowRun?.workflow?.name ?? null,
    })),
  }));
  const cursor = page.pageInfo?.endCursor ?? null;
  if (page.pageInfo?.hasNextPage && !cursor) throw new Error('Missing pull-request page cursor');
  const counts=Number.isSafeInteger(repo.open?.totalCount) && Number.isSafeInteger(repo.closed?.totalCount)
    ? {open:repo.open.totalCount,closed:repo.closed.totalCount} : null;
  return {pulls, cursor, hasMore:Boolean(page.pageInfo?.hasNextPage), total:page.totalCount ?? null,counts,repositoryName:repo.nameWithOwner??null};
}
const factKey=(session,repo,number,options)=>JSON.stringify([session.route(options),repo.toLowerCase(),number]);
export function rememberPull(exec,repository,row,options={}) {
  const session=gitReads(exec),key=factKey(session,repository,row.number,options),generation=options.generation??++session.generation;
  // View projection keys must never leak from coordinator safety publication
  // into ordinary row IDs/pin measurements when a cached fact is reused.
  const {key:projectionKey,repo:projectionRepo,...candidate}=row;
  const previous=session.facts.get(key),version=session.versions.get(key)??0;
  const facts=version>generation?{...(previous??candidate)}:candidate;
  session.versions.set(key,Math.max(version,generation));session.facts.delete(key);session.facts.set(key,facts);return facts;
}
export function cachedPull(exec,repository,number,options={}) {return gitReads(exec).facts.get(factKey(gitReads(exec),repository,number,options));}
export function finalPull(row) {return ['closed','merged'].includes(row?.state);}
function successful(result) {
  if(result.code!==0 || result.signal || result.timed_out || result.timedOut)throw Object.assign(new Error(result.stderr||'GitHub read failed'),result);
  return result.stdout;
}
export async function completePulls(exec,values,repository,options={}) {
  const rows=values.map(pr=>pullRow(pr,repository.split('/')[0])),changed=[];
  for(let i=0;i<rows.length;i++) {
    const row=rows[i],old=cachedPull(exec,repository,row.number,options);
    if(Array.isArray(values[i].statusCheckRollup))continue;
    if(old?.checksKnown && !needsChecks(old) && row.checkSummary!=='pending' && old.headRefOid===row.headRefOid && old.checkSummary===row.checkSummary) {
      row.checks=old.checks;row.checksKnown=true;row.checksReadAt=old.checksReadAt??null;
    } else if(row.checkSummary!=null)changed.push(row.number);
    else {row.checks=null;row.checksKnown=true;row.checksReadAt=Date.now();}
  }
  for(let at=0;at<changed.length;at+=CHECKS_BATCH_SIZE) {
    const batch=changed.slice(at,at+CHECKS_BATCH_SIZE);
    const details=parsePendingChecks(successful(await repositoryRead(exec,pendingChecksArgs(batch,repository),repository,options)),batch);
    for(const number of batch) {
      const row=rows.find(row=>row.number===number),value=details.get(number);
      if((value.headRefOid??null)!==row.headRefOid || value.state.toLowerCase()!==(row.state==='draft'?'open':row.state) || value.isDraft!==(values.find(pr=>pr.number===number)?.isDraft===true))throw obsoleteRead('changed-during-detail');
      row.checks=value.checks;row.checksKnown=true;row.checksReadAt=value.checksReadAt;
    }
  }
  if(options.current && !options.current())throw obsoleteRead('facts-retired');
  return rows.map(row=>rememberPull(exec,repository,row,options));
}
export async function readPullPage(exec,state,repository,after=null,options={}) {
  const session=gitReads(exec),key=JSON.stringify([session.route(options),repository.toLowerCase()]);
  const consumers=[options.current??(()=>true)],progressObservers=new Map();
  if(options.onProgress)progressObservers.set(options.onProgress,()=>readProgress(options));
  const shared={...options,generation:++session.generation,current:()=>consumers.some(current=>current()),onProgress:()=>{for(const observer of progressObservers.values())observer();}};
  const job=session.composedDiagnostics(shared,async active=>{
    const page=parsePullPage(successful(await repositoryRead(exec,pullListArgs(state,repository,after),repository,active)));
    if(state==='closed') {
      const values=await readTargetPulls(exec,page.pulls.map(pr=>pr.number),repository,{...active,skipList:true});
      page.rows=page.pulls.map(pr=>{const value=values.get(pr.number);if(value.error)throw Object.assign(new Error(),value.error);return value.row;});
    } else page.rows=await completePulls(exec,page.pulls,repository,active);
    return page;
  });
  job.consumers=consumers;job.progressObservers=progressObservers;session.lists.set(key,job);
  try{return await job;}finally{if(session.lists.get(key)===job)session.lists.delete(key);}
}
export function targetPullArgs(numbers,repository) {
  if(!numbers.length || numbers.length>20 || numbers.some(n=>!Number.isSafeInteger(n)||n<1))throw Error('Invalid targeted batch');
  const [owner,name]=repository.split('/');
  const fields='number title url state isDraft author{login} createdAt mergedAt closedAt body headRefName headRefOid mergeable commits(last:1){nodes{commit{statusCheckRollup{state}}}}';
  return ['api','graphql','--include','-f',`query=query($owner:String!,$name:String!){repository(owner:$owner,name:$name){nameWithOwner ${numbers.map(n=>`pr${n}:pullRequest(number:${n}){${fields}}`).join(' ')}}}`,'-F',`owner=${owner}`,'-F',`name=${name}`];
}
// The target lease lives beyond either view's entries. Raw facts carry no worker
// identity; every consumer must independently validate its current membership.
// gh may exit 1 while returning useful aliases. The same strict contract is
// used by admission evidence and decoding; per-alias failures remain the owner's
// responsibility. Never accept global, transport, rate or unrelated failures.
function partialTargetReply(result,batch) {
  const response=responsePayload(result),aliases=new Set(batch.map(number=>`pr${number}`)),failure=pullFailure(result);
  return [0,1].includes(result.code) && !result.signal && !result.timed_out && !result.timedOut
    && !['cli','auth','unreachable'].includes(failure.kind) && !rateRefusal(result)
    && !/timeout|timed out|cannot start|failed to (?:start|spawn|execute)|process init|\bEAGAIN\b|\bENOMEM\b/i.test(result.stderr??'')
    && !/^HTTP[^\n]*\b[345]\d\d\b/im.test(result.stdout??'') && !/\bHTTP(?:\/[\d.]+)?\s+[345]\d\d\b/i.test(result.stderr??'')
    && response?.data?.repository && typeof response.data.repository==='object' && !Array.isArray(response.data.repository)
    && Array.isArray(response.errors) && response.errors.length>0
    && response.errors.every(error=>typeof error.message==='string' && error.path?.[0]==='repository' && aliases.has(error.path?.[1]));
}
export async function readTargetPulls(exec,numbers,repository,options={}) {
  const session=gitReads(exec),result=new Map(),waiting=[],fresh=[];
  // Do not revive a retired group batch by subscribing a newly expanded
  // group or the independent pin. Other live consumers still share normally.
  const live=job=>job?.consumers?.some(current=>current());
  const pendingList=options.skipList||options.fresh?null:session.lists.get(JSON.stringify([session.route(options),repository.toLowerCase()]));
  const list=live(pendingList)?pendingList:null;
  let covered=new Set();
  if(list) {list.consumers?.push(options.current??(()=>true));subscribeProgress(list,options);const page=await list;covered=new Set(page.rows.map(pr=>pr.number));}
  for(const number of numbers) {
    const key=factKey(session,repository,number,options),known=session.facts.get(key);
    if(known && !options.fresh && (finalPull(known)||covered.has(number)))result.set(number,{row:known});
    else if(!options.fresh && live(session.targets.get(key))) {const pending=session.targets.get(key);pending.consumers?.push(options.current??(()=>true));subscribeProgress(pending,options);waiting.push([number,pending]);}
    else fresh.push(number);
  }
  for(let at=0;at<fresh.length;at+=20) {
    const batch=fresh.slice(at,at+20),consumers=[options.current??(()=>true)],progressObservers=new Map();
    if(options.onProgress)progressObservers.set(options.onProgress,()=>readProgress(options));
    const shared={...options,generation:++session.generation,current:()=>consumers.some(current=>current()),onProgress:()=>{for(const observer of progressObservers.values())observer();}};
    const job=session.composedDiagnostics(shared,async active=>{
      const result=await repositoryRead(exec,targetPullArgs(batch,repository),repository,{...active,acceptResult:reply=>Boolean(partialTargetReply(reply,batch))});
      const response=partialTargetReply(result,batch)?responsePayload(result):JSON.parse(pullPayload(successful(result)));
      const repo=response.data?.repository,values=[],errors=new Map();
      for(const number of batch) {
        const alias=`pr${number}`,failures=(response.errors??[]).filter(e=>!e.path || e.path.length<2 || e.path[1]===alias);
        const value=repo?.[alias];
        if(failures.length || !value) {
          const stderr=failures.map(e=>e.message).join('; ')||'Incomplete targeted PR response';
          const failure={code:1,stderr};errors.set(number,session.defer(failure,`target:${number}`,repository,options)??failure);continue;
        }
        if(value.number!==number || typeof value.url!=='string' || value.url.toLowerCase()!==`https://github.com/${repository.toLowerCase()}/pull/${number}`) {
          errors.set(number,{code:1,stderr:'Pull request identity mismatch'});continue;
        }
        try {
          const candidate={...value,repositoryName:repositoryLabel(repository,repo.nameWithOwner,value.repository?.nameWithOwner,value.baseRepository?.nameWithOwner,value.url),checkSummary:summaryState(value.commits?.nodes?.[0]?.commit?.statusCheckRollup?.state),
            statusCheckRollup:value.commits?.nodes?.[0]?.commit?.statusCheckRollup?.contexts?.nodes ?? value.statusCheckRollup};
          // Validate normalization per alias before the shared detail pass. A
          // malformed sibling gains no facts and cannot poison healthy entries.
          if(!['OPEN','CLOSED','MERGED'].includes(candidate.state))throw Error('Unrecognized pull request state');
          if(candidate.title!=null && typeof candidate.title!=='string')throw Error('Invalid pull request title');
          pullRow(candidate,repository.split('/')[0]);values.push(candidate);
        } catch(error) {errors.set(number,{code:1,stderr:'Invalid pull request entry: '+String(error?.message??error)});}
      }
      const rows=await completePulls(exec,values,repository,active);
      return new Map(batch.map(number=>[number,errors.has(number)?{error:errors.get(number)}:{row:rows.find(row=>row.number===number)}]));
    });
    for(const number of batch) {
      const key=factKey(session,repository,number,options),value=job.then(rows=>rows.get(number));value.consumers=consumers;value.progressObservers=progressObservers;session.targets.set(key,value);waiting.push([number,value]);
      // Install a rejection handler immediately, including when an earlier chunk fails.
      value.catch(()=>{}).finally(()=>{if(session.targets.get(key)===value)session.targets.delete(key);});
    }
    await job; // Keep large targeted selections sequential within a repository.
  }
  for(const [number,promise]of waiting)result.set(number,await promise);
  return result;
}
export const REPO_ARGS = ['repo', 'view', '--json', 'nameWithOwner,owner,url'];
export function countArgs(nameWithOwner) {
  const [owner, name] = String(nameWithOwner).split('/');
  const query = `query($owner:String!,$name:String!){repository(owner:$owner,name:$name){open:pullRequests(states:OPEN){totalCount} closed:pullRequests(states:[CLOSED,MERGED]){totalCount}}}`;
  return ['api', 'graphql', '--include', '-f', `query=${query}`, '-F', `owner=${owner}`, '-F', `name=${name}`];
}
export function parseCounts(stdout) {
  try {
    const repo = JSON.parse(pullPayload(stdout))?.data?.repository;
    if (!repo) return null;
    return { open: repo.open?.totalCount ?? null, closed: repo.closed?.totalCount ?? null };
  } catch { return null; }
}

// "25 minutes ago", as GitHub writes it. Under a minute (and for a date
// ahead of this clock) one fixed text, so a row is not repainted per second.
export function ago(iso, now = Date.now()) {
  const at = Date.parse(iso);
  if (!Number.isFinite(at)) return '';
  const s = (now - at) / 1000;
  if (!(s >= 60)) return 'less than a minute ago';
  const units = [[3600, 60, 'minute'], [86400, 3600, 'hour'], [2592000, 86400, 'day'], [31536000, 2592000, 'month'], [Infinity, 31536000, 'year']];
  for (const [limit, size, name] of units) {
    if (s < limit) { const n = Math.max(1, Math.floor(s / size)); return `${n} ${name}${n === 1 ? '' : 's'} ago`; }
  }
  return '';
}

// "opened 25 minutes ago" -> "25m ago"; "less than a minute ago" -> "<1m ago".
const COMPACT_UNITS = {second:'s',minute:'m',hour:'h',day:'d',month:'mo',year:'y'};
export function compactWhen(when) {
  return String(when ?? '').replace(/^(?:opened|closed|merged) /, '').replace(/^less than a minute ago$/, '<1m ago')
    .replace(/ (second|minute|hour|day|month|year)s? ago$/, (_m, unit) => `${COMPACT_UNITS[unit]} ago`);
}

// GitHub-style body checklist: "3 tasks", "1 of 3 tasks", "3 tasks done".
export function tasks(body) {
  const text = String(body ?? '');
  const done = (text.match(/^\s*(?:[-*+]|\d+[.)])\s+\[[xX]\]/gm) ?? []).length;
  const open = (text.match(/^\s*(?:[-*+]|\d+[.)])\s+\[ \]/gm) ?? []).length;
  const total = done + open;
  const count = `${total} task${total === 1 ? '' : 's'}`;
  return total ? { done, total, label: done === 0 ? count : done === total ? `${count} done` : `${done} of ${total} tasks` } : null;
}

// gh includes checks from superseded workflow runs on the same commit. A job
// absent from the newest run must not survive just because its name is unique.
// The Actions run ID in detailsUrl identifies the run (including rerun attempts).
function workflowRun(check) {
  if (!check.workflowName) return null;
  const match = /^https:\/\/([^/]+\/[^/]+\/[^/]+)\/actions\/runs\/(\d+)(?:[/?#]|$)/.exec(check.detailsUrl ?? '');
  if (!match) return null;
  const id = Number(match[2]);
  return Number.isSafeInteger(id) ? { key: `${match[1]}/${check.workflowName}`, id } : null;
}

// Latest workflow run, then latest run per check name. Shared by row counts
// and the details dialog, so both apply the same superseded-run rule.
export function latestChecks(rollup) {
  if (!Array.isArray(rollup)) return [];
  const workflows = new Map();
  for (const c of rollup) {
    const run = workflowRun(c);
    if (run) workflows.set(run.key, Math.max(workflows.get(run.key) ?? 0, run.id));
  }
  const latest = new Map();
  for (const c of rollup) {
    const run = workflowRun(c);
    if (run && run.id !== workflows.get(run.key)) continue;
    const key = `${run?.key ?? c.workflowName ?? ''}/${c.name ?? c.context ?? ''}`;
    // Running checks can have a non-null year-0001 completion timestamp. Prefer
    // their start time; an older attempt finishing later must not win either.
    const at = Date.parse(c.startedAt ?? c.createdAt ?? '') || Date.parse(c.completedAt ?? '') || 0;
    const prev = latest.get(key);
    if (!prev || at >= prev.at) latest.set(key, { ...c, at });
  }
  return [...latest.values()];
}

// "14/14" and a state.
export function checks(rollup) {
  if (!Array.isArray(rollup) || !rollup.length) return null;
  let ok = 0, bad = 0, pending = 0;
  const details=[];
  for (const c of latestChecks(rollup)) {
    const name=c.name??c.context;
    const detail=state=>{if(typeof name==='string'&&name.trim())details.push(`${state}: ${c.workflowName?`${c.workflowName} / `:''}${name}`);};
    const conclusion = String(c.conclusion ?? c.state ?? '').toUpperCase();
    if (c.status && c.status !== 'COMPLETED') {pending++;detail('Pending');}
    else if (['SUCCESS', 'SKIPPED', 'NEUTRAL'].includes(conclusion)) ok++;
    else if (['', 'PENDING', 'EXPECTED', 'QUEUED', 'IN_PROGRESS', 'WAITING'].includes(conclusion)) {pending++;detail('Pending');}
    else {bad++;detail('Failed');}
  }
  const total = ok + bad + pending;
  return { ok, bad, pending, total, label: `${ok}/${total}`, state: bad ? 'failure' : pending ? 'pending' : 'success', ...(details.length?{details:details.sort()}:{}) };
}

// One row's facts from a gh JSON entry. `owner` is the repo owner's login.
export function pullRow(pr, owner, now = Date.now()) {
  const login = pr.author?.login ?? '',checkFacts=checks(pr.statusCheckRollup);
  const state = pr.state === 'MERGED' ? 'merged' : pr.state === 'CLOSED' ? 'closed' : pr.isDraft ? 'draft' : 'open';
  const when = state === 'merged' ? `merged ${ago(pr.mergedAt ?? pr.closedAt, now)}`
    : state === 'closed' ? `closed ${ago(pr.closedAt, now)}` : `opened ${ago(pr.createdAt, now)}`;
  return {
    number: pr.number, title: pr.title ?? '', url: pr.url, state, login,
    repositoryName:repositoryLabel(pr.url,pr.repositoryName,pr.repository?.nameWithOwner,pr.baseRepository?.nameWithOwner,pr.url),
    createdAt:pr.createdAt??null,mergedAt:pr.mergedAt??null,closedAt:pr.closedAt??null,
    headRefName: pr.headRefName ?? null, headRefOid: pr.headRefOid ?? null,
    mergeConflict: ['open','draft'].includes(state) && pr.mergeable === 'CONFLICTING',
    meta: `#${pr.number} · ${login ? `${login} ` : ''}${when}`,
    byline: `${login ? `${login} ` : ''}${when}`, when,
    compactWhen: compactWhen(when),
    checksKnown: Array.isArray(pr.statusCheckRollup),
    checksReadAt:Array.isArray(pr.statusCheckRollup)?now:null,
    owner: Boolean(owner && login && login.toLowerCase() === String(owner).toLowerCase()),
    tasks: tasks(pr.body), checks: checkFacts, checkSummary:pr.checkSummary??checkFacts?.state??null,
  };
}

// Relative wording is presentation, not a cached GitHub fact. Final rows age
// locally without rereading their body, state or checks.
export function retimePull(pr,now=Date.now()) {
  if(!pr || !(pr.createdAt || pr.closedAt || pr.mergedAt))return pr;
  const when=pr.state==='merged'?`merged ${ago(pr.mergedAt??pr.closedAt,now)}`:pr.state==='closed'?`closed ${ago(pr.closedAt,now)}`:`opened ${ago(pr.createdAt,now)}`;
  if(when===pr.when)return pr;
  return {...pr,when,byline:`${pr.login?`${pr.login} `:''}${when}`,meta:`#${pr.number} · ${pr.login?`${pr.login} `:''}${when}`,
    compactWhen:compactWhen(when)};
}
// Apply the deliberately narrow safety read without erasing tasks.
export function refreshPullFacts(pr, value) {
  const {state,meta,byline,when,compactWhen,mergeConflict,headRefName,headRefOid,createdAt,mergedAt,closedAt}=pullRow({...value,createdAt:pr.createdAt,headRefName:pr.headRefName,mergeable:pr.mergeConflict?'CONFLICTING':null,author:{login:pr.login}});
  return {...pr,state,meta,byline,when,compactWhen,mergeConflict,headRefName,headRefOid,createdAt,mergedAt,closedAt,checks:value.checks,checkSummary:value.checkSummary,checksKnown:true,checksReadAt:value.checksReadAt??pr.checksReadAt??null};
}

// Session-owned PR badges can differ from the parent shell's branch.
// Inspect only the current bottom footer, paired with the usage row; never
// match arbitrary PR mentions in conversation/history. No terminal input.
export {agentPullNumber} from './plugins/git/ci-footer.js';

export function parsePulls(stdout) {
  const list = JSON.parse(stdout || '[]');
  return Array.isArray(list) ? list : [];
}

// Keep command/response facts until classification; an empty abnormal exit is
// not evidence that GitHub is down. The string wrapper also serves folder Git.
export function pullFailure(e, stderr = '') {
  // Already classified at the repository boundary; don't erase its identity
  // when the controller applies its ordinary error presentation.
  if(/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(e?.repository??'') && ['access','auth','notfound'].includes(e.kind)) {
    const account=/^[a-z\d][a-z\d-]{0,38}(?:\[bot\])?$/i.test(e.account??'')?e.account:'(unknown)';
    return {...e,message:e.kind==='notfound'?`${e.repository} not found`:`${e.repository} not accessible with the GitHub account ${account}${e.kind==='auth'?'; sign in with gh auth login':''}`};
  }
  // Classified failures are facts, not display strings to parse a second time.
  const notices={cli:'GitHub CLI (gh) is not installed',auth:'Sign in first: gh auth login',access:'Repository or pull request is not accessible with the GitHub account',notfound:'Repository or pull request not found',repository:'No GitHub repository'};
  if(Object.prototype.hasOwnProperty.call(notices,e?.kind))return {kind:e.kind,message:notices[e.kind]};
  const detail = String(stderr || e?.stderr || e?.message || (typeof e === 'string' ? e : '')).trim();
  const text = `${e?.code ?? ''} ${detail}`;
  const failure = (kind, message) => ({kind, message:['cli','auth','access','notfound','repository'].includes(kind)?message:''});
  const transient = () => failure('transient', 'Could not read pull requests; refresh to retry');
  if (/program not found|not recognized|No such file|\bENOENT\b|\bgh:\s*(?:command )?not found\b/i.test(text)) return failure('cli', 'GitHub CLI (gh) is not installed');
  // Windows NTSTATUS (signed or unsigned), signals and start/exec failures are
  // local execution failures even if stderr happens to mention the network.
  const code = Number(e?.code);
  if (e?.signal || (Number.isInteger(code) && (code < 0 || code >= 0x80000000)) ||
      /cannot start gh|failed to (?:start|spawn|execute)|spawn.*(?:EAGAIN|ENOMEM|EPERM)|process init|0xc0000142|3221225794|\bEAGAIN\b|\bENOMEM\b|resource temporarily unavailable|insufficient system resources/i.test(text)) return transient();
  if (e?.timed_out || e?.timedOut || /execution timed out|command timed out|process timed out/i.test(text)) return transient();
  if (rateRefusal(e && typeof e==='object'?e:{stderr:text})) return failure('rate', 'Could not read pull requests: GitHub rate limit exceeded');
  if (/auth login|not logged in|authentication|HTTP 401|bad credentials/i.test(text)) return failure('auth', 'Sign in first: gh auth login');
  if (/no git remotes|could not determine|none of the git remotes|not a git repository|no remotes/i.test(text)) return failure('repository', 'No GitHub repository');
  // Explicit refusals/connectivity errors win even if stderr also quotes a
  // missing-resource message. Such failures must never enter a negative cache.
  if (/HTTP 403|not accessible|resource not accessible|permission denied/i.test(text)) return failure('access', 'Repository or pull request is not accessible with the GitHub account');
  if (/could not resolve host|no such host|\bENOTFOUND\b|\bEAI_AGAIN\b|network is unreachable|network is down|connection refused|connection reset|failed to connect|TLS handshake timeout|dial tcp.*(?:timeout|timed out)|connect(?:ion)?[^\n]*timed out/i.test(text)) return failure('unreachable', 'GitHub is unreachable');
  if (/HTTP 5\d\d/i.test(text)) return failure('response', 'Could not read pull requests: GitHub returned an error');
  if (/could not resolve to|could not resolve (?:repository|pull request)|HTTP 404|\bnot found\b/i.test(text)) return failure('notfound', 'Repository or pull request not found');
  if (/HTTP [45]\d\d|GraphQL:/i.test(text)) return failure('response', 'Could not read pull requests: GitHub returned an error');
  if (/timeout|timed out/i.test(text) || (e && typeof e === 'object' && 'code' in e && !detail)) return transient();
  if (e instanceof SyntaxError || /invalid GitHub response/i.test(text)) return failure('response', 'Could not read pull requests: invalid GitHub response');
  return failure('read', '');
}
export function pullError(e, stderr = '') { return pullFailure(e, stderr).message; }

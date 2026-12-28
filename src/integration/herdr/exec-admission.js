// One host-model ledger, not a module-local semaphore or policy-local storage.
// Only opaque expiring tickets cross mod boundaries; payloads stay in the caller.
export const EXEC_LEDGER = 'custom.exec.admission';
export const EXEC_LIMIT = 8;
export const EXEC_MARGIN = 15000;
export const EXEC_BUSY = 'App is busy. Try again shortly.';
const WAIT_LEASE = 3000;
const WAIT_RENEW = 2000; // 1s between writes; keep 2s of foreground wakeup margin.
const capacityText = value => /\bexecs? are running already\b/i.test(String(value??''));
const capacityMessage = value => /^(?:(?:Error:\s*)?['"]?herdr\.(?:exec|hc|knownAgents|readTextFile)['"]?:\s*)?\d+ execs are running already\s*$/i.test(String(value??'').trim());
const envelope = text => {if(typeof text!=='string'||text.length>4096)return null;try{return JSON.parse(text);}catch{return null;}};
// Only the outer RPC unavailable envelope (or the native thrown start refusal)
// proves non-start. Child stderr and decoded child output never grant replay.
export function executionCapacityRefusal(value) {
  if(Object.prototype.toString.call(value)==='[object Error]')return (!value.kind||value.kind==='unavailable')&&capacityMessage(value.message);
  const replies=[value,envelope(value?.stdout),envelope(value?.stderr)];
  return replies.some(r=>r?.error?.kind==='unavailable' && capacityMessage(r.error.message));
}
const busy = (notStarted = false) => Object.assign(new Error(EXEC_BUSY),{kind:'capacity', ...(notStarted ? {notStarted:true} : {})});
export const obsoleteExec = () => Object.assign(new Error('Read superseded'), {obsolete:true,quiet:true,quietCause:'obsolete',retryAt:Date.now()+10000});
const live = consumer => {
  try { return !consumer.signal?.aborted && !consumer.done?.() && consumer.current?.() !== false; } catch { return false; }
};
const timeoutFor = value => {
  if(value == null)return 30000;
  if(typeof value !== 'number' || !Number.isFinite(value) || value <= 0)throw Error('Execution timeout must be positive');
  return Math.min(value,600000);
};
// Match the diagnostic inside hc's base64 child streams at every three-byte
// alignment. This is presentation sanitization only, never retry evidence.
// Avoid decoding/parsing multi-MiB fleet output synchronously on the UI thread.
const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
function asciiBase64(text) {
  let result='';for(let i=0;i<text.length;i+=3){const a=text.charCodeAt(i),b=text.charCodeAt(i+1)||0,c=text.charCodeAt(i+2)||0,n=(a<<16)|(b<<8)|c;
    result+=alphabet[(n>>>18)&63]+alphabet[(n>>>12)&63]+(i+1<text.length?alphabet[(n>>>6)&63]:'=')+(i+2<text.length?alphabet[n&63]:'=');}
  return result;
}
const encodedCapacity=[0,1,2].map(n=>asciiBase64(' '.repeat(n)+'execs are running already').slice(4,-4));
function childCapacity(result) {
  for(const text of [result?.stdout,result?.stderr]) {
    if(typeof text!=='string' || !/"code"\s*:\s*-?[1-9]\d*/.test(text.slice(0,256)))continue;
    for(const match of text.matchAll(/"(?:stdout|stderr)"\s*:\s*"([A-Za-z0-9+/=]+)"/g))
      if(encodedCapacity.some(pattern=>match[1].includes(pattern)))return true;
  }
  return false;
}
function sanitizeResult(result) {
  if(!result || typeof result!=='object')return result;
  if(childCapacity(result) || (result.code!==0 || /"error"\s*:/.test(result.stdout??'')) && (capacityText(result.stdout)||capacityText(result.stderr)))
    return {code:result.code||1,stdout:'',stderr:EXEC_BUSY};
  return capacityText(result.stderr)?{...result,stderr:EXEC_BUSY}:result;
}

export function createExecAdmission({read,write,sleep,now=()=>Date.now(),onBusy=()=>{}}) {
  const flights = new Map();
  const state = () => {
    const raw=read(EXEC_LEDGER),time=now();
    if(raw?.version!==1)return {version:1,sequence:0,waiting:[],active:[]};
    return {version:1,sequence:raw.sequence??0,
      waiting:(raw.waiting??[]).filter(t=>t.expires>time).map(t=>({...t})),
      active:(raw.active??[]).filter(t=>t.expires>time).map(t=>({...t})),
      until:raw.until??0,delay:raw.delay??0,noticeAt:raw.noticeAt??null};
  };
  const save = s => write(EXEC_LEDGER,s);
  const retire = (s,id) => {
    const before=s.waiting.length+s.active.length;
    s.waiting=s.waiting.filter(t=>t.id!==id);s.active=s.active.filter(t=>t.id!==id);
    return s.waiting.length+s.active.length!==before;
  };
  const remove = id => {
    if(id==null)return;
    const s=state();if(retire(s,id))save(s);
  };
  async function perform(run,args,options,job) {
    const timeout=timeoutFor(options.timeout),current=()=>job.consumers.some(live),pause=options.sleep??sleep;
    const emit=key=>{let accepted=false;for(const consumer of job.consumers)if(live(consumer)){accepted=true;consumer[key]?.();}return accepted;};
    const reportBusy=()=>{
      if(options.read)return;
      const s=state();if(s.noticeAt==null || now()-s.noticeAt>=5000){s.noticeAt=now();save(s);try{onBusy(EXEC_BUSY);}catch{}}
    };
    let id;
    try {
      for(;;) {
        emit('onWait');job.phase='waiting';
        for(;;) {
          if(!current())throw obsoleteExec();
          job.expires=now()+timeout+EXEC_MARGIN;
          // Synchronous claim on the App foreground thread. No await, user
          // predicate or native dispatch splits this read/prune/write block.
          const s=state(),time=now();let ticket=s.waiting.find(t=>t.id===id),changed=false;
          if(!ticket) {
            if(s.waiting.length>=256){await pause(100);continue;}
            id=`${++s.sequence}:${time}`;ticket={id,expires:time+WAIT_LEASE};s.waiting.push(ticket);changed=true;
          }
          if(s.waiting[0]?.id===id && s.active.length<EXEC_LIMIT && !(s.until>time)) {
            s.waiting.shift();s.active.push({id,expires:time+timeout+EXEC_MARGIN});save(s);break;
          }
          if(ticket.expires-time<=WAIT_RENEW){ticket.expires=time+WAIT_LEASE;changed=true;}
          if(changed)save(s);
          await pause(100);
        }
        if(!current())throw obsoleteExec();
        const native={...(options.cwd!==undefined?{cwd:options.cwd}:{}),...(options.on!==undefined?{on:options.on}:{}),timeout};
        job.phase='dispatched';
        if(!emit('onDispatch'))throw obsoleteExec();
        let result,refused=false;
        try {result=await run(args,native);refused=executionCapacityRefusal(result);}
        catch(error) {
          refused=executionCapacityRefusal(error);
          if(!refused) {if(capacityText(error?.message??error)){reportBusy();throw busy();}throw error;}
        }
        if(!refused) {
          if(result?.code===0){
            const s=state(),removed=retire(s,id),reset=!(s.until>now())&&Boolean(s.delay);
            if(reset){s.delay=0;s.until=0;}
            if(removed||reset)save(s);
            id=null;
          }
          const sanitized=sanitizeResult(result);if(sanitized!==result)reportBusy();return sanitized;
        }
        if(!options.read){remove(id);id=null;reportBusy();throw busy(true);} // Even proven pre-start actions never replay.
        if(!current())throw obsoleteExec();
        // Release and install backoff in the same foreground ledger write.
        const s=state();retire(s,id);id=null;
        s.delay=Math.min(2000,Math.max(100,(s.delay||50)*2));s.until=Math.max(s.until??0,now()+s.delay);save(s);
        emit('onWait');job.phase='waiting';
        job.expires=now()+timeout+EXEC_MARGIN;
        await pause(s.delay); // Rejoin the tail; no native reservation during backoff.
      }
    } finally {remove(id);}
  }
  return async function admit(run,args,options={}) {
    args=[...args];options={...options};
    for(const [key,job] of flights)if(job.expires<=now() || !job.consumers.some(live))flights.delete(key);
    const consumer={current:options.current,done:options.done,signal:options.signal,onWait:options.onWait,onDispatch:options.onDispatch};
    const key=options.read===true && options.coalesce!==false?JSON.stringify([args,options.cwd??null,options.on??null,options.timeout??30000,options.key??null]):null;
    let job=key==null?null:flights.get(key);
    if(!job || !job.consumers.some(live) || job.expires<=now()) {
      job={consumers:[consumer],expires:now()+timeoutFor(options.timeout)+EXEC_MARGIN};
      job.promise=perform(run,args,options,job);
      if(key!=null){flights.set(key,job);job.promise.then(()=>{if(flights.get(key)===job)flights.delete(key);},()=>{if(flights.get(key)===job)flights.delete(key);});}
    } else {job.consumers=job.consumers.filter(live);job.consumers.push(consumer);if(live(consumer))consumer[job.phase==='dispatched'?'onDispatch':'onWait']?.();}
    return job.promise.then(result=>{if(!live(consumer))throw obsoleteExec();return result;});
  };
}

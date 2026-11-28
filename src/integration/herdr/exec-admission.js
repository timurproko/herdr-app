// One host-model ledger, not a module-local semaphore or policy-local storage.
// Only opaque expiring tickets cross mod boundaries; payloads stay in the caller.
export const EXEC_LEDGER = 'custom.exec.admission';
export const EXEC_LIMIT = 8;
export const EXEC_MARGIN = 15000;
const WAIT_LEASE = 3000;
export const obsoleteExec = () => Object.assign(new Error('Read superseded'), {obsolete:true,quiet:true,quietCause:'obsolete',retryAt:Date.now()+10000});
const live = consumer => {
  try { return !consumer.signal?.aborted && !consumer.done?.() && consumer.current?.() !== false; } catch { return false; }
};
const timeoutFor = value => {
  if(value == null)return 30000;
  if(typeof value !== 'number' || !Number.isFinite(value) || value <= 0)throw Error('Execution timeout must be positive');
  return Math.min(value,600000);
};

export function createExecAdmission({read,write,sleep,now=()=>Date.now()}) {
  const flights = new Map();
  const state = () => {
    const raw=read(EXEC_LEDGER),time=now();
    if(raw?.version!==1)return {version:1,sequence:0,waiting:[],active:[]};
    return {version:1,sequence:raw.sequence??0,
      waiting:(raw.waiting??[]).filter(t=>t.expires>time).map(t=>({...t})),
      active:(raw.active??[]).filter(t=>t.expires>time).map(t=>({...t})),
      until:raw.until??0,delay:raw.delay??0};
  };
  const save = s => write(EXEC_LEDGER,s);
  const remove = id => {
    if(id==null)return;
    const s=state();s.waiting=s.waiting.filter(t=>t.id!==id);s.active=s.active.filter(t=>t.id!==id);save(s);
  };
  async function perform(run,args,options,consumers) {
    const timeout=timeoutFor(options.timeout),current=()=>consumers.some(live),pause=options.sleep??sleep;
    let id;
    try {
      for(;;) {
        if(!current())throw obsoleteExec();
        // Synchronous claim; native shared/setShared run on the App foreground
        // thread. No await, user predicate or native dispatch splits this block.
        const s=state(),time=now();let ticket=s.waiting.find(t=>t.id===id);
        if(!ticket) {
          // Bound shared metadata. Overflow waits outside the ledger.
          if(s.waiting.length>=256){await pause(100);continue;}
          id=`${++s.sequence}:${time}`;ticket={id,expires:time+WAIT_LEASE};s.waiting.push(ticket);
        }
        ticket.expires=time+WAIT_LEASE;
        if(s.waiting[0]?.id===id && s.active.length<EXEC_LIMIT && !(s.until>time)) {
          s.waiting.shift();s.active.push({id,expires:time+timeout+EXEC_MARGIN});save(s);break;
        }
        save(s);await pause(100);
      }
      if(!current())throw obsoleteExec();
      const native={...(options.cwd!==undefined?{cwd:options.cwd}:{}),...(options.on!==undefined?{on:options.on}:{}),timeout};
      return await run(args,native);
    } finally {remove(id);}
  }
  return function admit(run,args,options={}) {
    // Capture payload/route before waiting; UI selection cannot retarget it.
    args=[...args];options={...options};
    const consumer={current:options.current,done:options.done,signal:options.signal};
    const key=options.read===true && options.coalesce!==false?JSON.stringify([args,options.cwd??null,options.on??null,options.timeout??30000,options.key??null]):null;
    let job=key==null?null:flights.get(key);
    if(!job || !job.consumers.some(live)) {
      job={consumers:[consumer]};
      job.promise=perform(run,args,options,job.consumers);
      if(key!=null){flights.set(key,job);job.promise.then(()=>{if(flights.get(key)===job)flights.delete(key);},()=>{if(flights.get(key)===job)flights.delete(key);});}
    } else job.consumers.push(consumer);
    return job.promise.then(result=>{if(!live(consumer))throw obsoleteExec();return result;});
  };
}

// Setup readiness is global; enrollment is per repository. Neither is a socket
// connection state. Checks run once per configuration/Settings change or explicit
// Refresh, never on a timer or merely because the selected agent changed.
import {exec,checking} from './host.js';
import {gitReads,quietRead,retryRead,clearReadWake} from './pulls.js';
import {pluginById,pluginSetting} from './plugins.js';
import {appHome,pluginFile} from './plugins/api.js';
import {relayURL,credentialPath,repositoryName} from './plugins/git/relay-config.js';
import {noticeState} from './plugins/git/notice-state.js';
export class GitNotices {
  constructor(){this.serial=0;this.message=null;this.members=new Map();this.jobs=new Set();}
  retire() {this.enrollmentTurn=null;this.enrollmentIncomplete=false;for(const job of this.jobs){job.flight?.task?.cancel?.();job.flight?.deadline?.cancel?.();}this.jobs.clear();clearReadWake(this);}
  stop(){if(this.active){this.serial++;this.scope=null;}this.active=false;this.retire();}
  retryNow(){this.force=(this.force??0)+1;}
  configuration(){
    const plugin=pluginById('git'),raw=pluginSetting(plugin,'relay')??'',account=pluginSetting(plugin,'githubAccount')??'',relay=relayURL(raw),state=noticeState();
    const snapshot=state?.version===1&&state.relay===raw?state:null;
    return {raw,account,relay,snapshot,scope:JSON.stringify([raw,account,snapshot?.revision??0,this.force??0])};
  }
  // Pure cached presentation, also safe inside a popup callback. Never starts a check.
  presentation(repositories,configuration){
    if(!this.active || checking() || (configuration??this.configuration()).scope!==this.scope)return null;
    const choices=this.setup===true && this.relay ? [...new Set(repositories.map(repo=>repositoryName(repo)?.toLowerCase()).filter(name=>name&&this.members.get(name)===false))] : [];
    return {choices,key:JSON.stringify([this.scope,this.serial,this.setup,choices])};
  }
  discard(job) {
    this.jobs.delete(job);
    if(this.members.get(job.repository)==='pending') {
      this.members.delete(job.repository);
      // A refused dispatch is not a result. Only the next paint may offer
      // still-wanted enrollment again; never wake or poll from this guard.
      if(this.enrollAll&&this.demand.has(job.repository))this.enrollmentIncomplete=true;
    }
  }
  setDemand(source,isRelevant) {
    this.isRelevant=isRelevant;
    const previous=this.demandSource;
    if(this.demand&&(previous===source||Array.isArray(previous)&&Array.isArray(source)&&previous.length===source.length&&source.every((repo,i)=>repo===previous[i])))return false;
    this.demandSource=source;
    this.demand=new Set((Array.isArray(source)?source:[source]).flatMap(repo=>{
      const name=repositoryName(repo)?.toLowerCase();return name?[name]:[];
    }));
    let pruned=false;
    for(const job of this.jobs)if(job.repository&&!this.demand.has(job.repository)&&!job.flight?.dispatched){
      this.discard(job);job.flight?.task?.cancel?.();job.flight?.deadline?.cancel?.();pruned=true;
    }
    if(pruned)clearReadWake(this);
    return pruned;
  }
  request(cx,mode,repository,callback){this.jobs.add({mode,repository,callback});this.pump(cx);}
  queueEnrollment(cx) {
    if(!this.enrollAll||!this.active||this.setup!==true||this.enrollmentTurn)return;
    const turn=this.enrollmentTurn={};
    cx.spawn(async view=>{
      await Promise.resolve();
      if(this.enrollmentTurn!==turn)return;
      this.enrollmentTurn=null;
      if(!this.active||!this.enrollAll||this.setup!==true)return;
      this.enrollmentIncomplete=false;
      for(const name of this.demand)this.addEnrollment(name);
      this.pump(view);
    });
  }
  addEnrollment(name) {
    if(this.members.has(name))return false;
    this.members.set(name,'pending');
    this.jobs.add({mode:'notice-repository',repository:name,callback:result=>{
      if(result.status==='ready')this.members.set(name,true);
      else if(result.status==='missing'&&result.fix!==null)this.members.set(name,false);
      else {this.members.set(name,'unknown');if(result.status==='missing'&&result.fix===null)this.setup=false;}
    }});
    return true;
  }
  pump(cx) {
    if(!this.active)return;
    let running=[...this.jobs].filter(job=>job.flight).length,due=Infinity;
    const readiness=[...this.jobs].some(job=>job.mode==='notice');
    for(const job of this.jobs) {
      if(job.flight)continue;
      if(job.mode==='notice-repository') {
        if(!this.demand.has(job.repository)||this.setup!==true){this.discard(job);continue;}
        if(readiness)continue;
      }
      if(job.retryAt>Date.now()){due=Math.min(due,job.retryAt);continue;}
      if(running>=2)continue;
      const attempt=job.flight={};running++;
      attempt.task=cx.spawn(async view=>{
        await Promise.resolve();await this.read(job,attempt,view);
      });
    }
    if(Number.isFinite(due))retryRead(this,cx,{quiet:true,retryAt:due},view=>this.pump(view));else clearReadWake(this);
  }
  async read(job,attempt,cx) {
    const {mode,repository,callback}=job,account=this.account;
    const owned=()=>this.active&&this.jobs.has(job)&&job.flight===attempt;
    const wanted=()=>!repository||this.demand.has(repository)&&this.isRelevant?.(repository)!==false;
    const current=()=>owned()&&(attempt.dispatched||wanted());
    if(!owned())return;
    if(!wanted()){this.discard(job);this.pump(cx);return;}
    const reads=gitReads(exec),deadline=new Promise((_,reject)=>{attempt.deadline=cx.timer?.after(60000,()=>reject(reads.interrupted()));});
    let result;
    try {
      const args=[pluginFile('git','setup.cjs'),mode,credentialPath(appHome()),this.relay,repository??'',account];
      const read=async()=>{
        // A dispatched read can still populate its repository cache. The
        // facade's waiting phase must keep checking current demand, though.
        attempt.dispatched=true;
        const reply=await exec('node',args,{timeout:45000,read:true,current,sleep:ms=>cx.sleep(ms),
          onWait:()=>{attempt.dispatched=false;},onDispatch:()=>{attempt.dispatched=true;}});
        let payload;try{payload=JSON.parse(reply.stdout);}catch{}
        return payload?.readFailure??reply;
      };
      const reply=await Promise.race([reads.read(args,repository,{credentialScope:account,current,lane:'notice'},read),deadline]);
      result=JSON.parse(reply.stdout);
    } catch(error) {
      if(quietRead(error)){job.retryAt=error.retryAt??Date.now()+10000;return;}
      result=mode==='notice'?{setup:'unknown'}:{};
    } finally {
      attempt.deadline?.cancel?.();
      if(owned()) {
        const publish=result&&current();job.flight=null;
        if(publish){this.jobs.delete(job);callback(result,cx);cx.notify();}
        else if(!wanted())this.discard(job);
        this.pump(cx);
      }
    }
  }
  sync(cx,{enabled,repository,repositories,isRelevant,configuration,enrollAll=false}){
    if(!enabled||checking()){this.stop();return null;}this.active=true;
    const enrollmentChanged=this.enrollAll!==enrollAll,previousDemand=this.demand;
    this.enrollAll=enrollAll;
    const pruned=this.setDemand(repositories??repository,isRelevant);
    // Enrollment belongs only to the currently resolved repository. Never carry
    // its banner through another folder's root lookup or membership check.
    if(this.message==='repository')this.message=null;
    const {raw,account,relay,snapshot,scope}=configuration??this.configuration();
    const newScope=scope!==this.scope;
    if(newScope){
      this.retire();this.scope=scope;this.serial++;this.relay=relay;this.account=account;this.members=new Map();
      // Preserve the last confirmed global result while rechecking. Unknown
      // initialization is quiet; it must not briefly claim setup is missing.
      if(this.previousRelay!==raw)this.setup=undefined;
      this.previousRelay=raw;
      const forced=(this.force??0)!==(this.checkedForce??0);this.checkedForce=this.force??0;
      if(snapshot&&!forced)for(const [name,value]of Object.entries(snapshot.members??{}))if(repositoryName(name)&&typeof value==='boolean')this.members.set(name,value);
      if(relay)this.request(cx,'notice',null,(result,view)=>{
        if(result.setup==='ready'){this.setup=true;this.queueEnrollment(view);}
        else if(result.setup==='missing')this.setup=false;
      });
    }
    if(pruned)this.pump(cx);
    if(!relay||this.setup===false){this.message='setup';return this.message;}
    if(this.setup!==true)return this.message;
    if(this.message==='setup')this.message=null;
    if(enrollAll) {
      if(newScope||enrollmentChanged||previousDemand!==this.demand||this.enrollmentIncomplete)this.queueEnrollment(cx);
      return this.message=null;
    }
    const name=repositoryName(repository)?.toLowerCase();
    if(!name)return this.message=null;
    if(this.addEnrollment(name))this.pump(cx);
    // Pending/unknown enrollment stays quiet. Cached results for the same repo
    // still render synchronously, without another check or an empty frame.
    return this.message=this.members.get(name)===false?'repository':null;
  }
}

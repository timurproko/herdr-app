// Repository-wide pages for a verified coordinator. Task membership is still
// the sole source of repository identity and worker action authority.
import {exec,spaces} from './host.js';
import * as host from './host.js';
import {sidebarPanelEnabled} from './plugins.js';
import {AggregatePulls,repositorySpaceOrder} from './aggregate.js';
import {gitReads,readPullPage,repositoryFailure,quietRead,retryRead,clearReadWake,actionableRead,readOutage,READ_RECHECK_INTERVAL} from './pulls.js';
const states=['open','closed'];
const empty=()=>({keys:null,count:null,cursor:null,hasMore:false,depth:1,dirty:true});
const stateOf=pr=>['open','draft'].includes(pr.state)?'open':'closed';

export class CoordinatorPages extends AggregatePulls {
  constructor(options) {
    super(options);this.mode='all';this.view=options.view;this.pages=new Map();this.seed=options.seed;this.presentedViews=new Map();
    const readToken=options.readToken??(()=>0);
    // Borrowed initialized sections stay quiet when folded. A genuinely cold
    // repository gets only its bounded first page before saved folds apply.
    // Page states and transitions: design.md "All-scope repository page states".
    // A folded repository whose selected-tab total is unknown is admitted for its
    // first page (the bootstrap probe), also after a failure, so the retry
    // deadline and Refresh can recover it. The probe keeps its admission until it
    // settles, so it is not read twice. A known total keeps a folded group quiet.
    this.readToken=(repo,sync)=>{const record=this.pages.get(repo),token=readToken(repo,sync);
      if(!record)return token;if(!record.initialized||this.pending.get(repo)?.probe)return 0;
      return token===null&&record[this.view()].count===null?0:token;};
    this.foldedProbe=repo=>{const record=this.pages.get(repo);return Boolean(record?.initialized&&readToken(repo)===null&&record[this.view()].count===null);};
  }
  sync(cx,snapshot) {
    const context=snapshot?.pullToken?(this.frameContext(snapshot)??this.frameContext(snapshot,true)):this.currentContext({presentation:true}),previous=this.context;
    const generation=JSON.stringify([this.presentationEpoch(snapshot),context?.presentationGeneration??this.providerGeneration??0]);
    if(this.presentationGeneration!==generation){this.presentations.clear();}
    const newScope=context?.scope!==previous?.scope || this.presentationGeneration!==generation;
    if(newScope) {
      this.retireSafety(cx,new Set([this.fallbackBusy]),false);
      if(previous && this.presentationGeneration===generation)this.rememberPresentation();
      this.serial++;this.clearPending();this.pages.clear();this.entries.clear();this.frozen.clear();this.presentedViews.clear();this.published=null;this.factOrder.reset();this.fallbackBusy=false;gitReads(exec).retireObsolete();
      this.contextSince=Date.now();clearReadWake(this);this.readRevision=(this.readRevision??0)+1;
      const saved=context&&this.presentations.get(context.scope);
      if(saved){this.presentedViews=new Map(saved.presentedViews??[]);this.pages=new Map(saved.pages.map(([repo,pages])=>[repo,{...pages,open:{...pages.open,dirty:true},closed:{...pages.closed,dirty:true}}]));this.entries=new Map(saved.entries.map(([key,e])=>[key,{...e,link:{...e.link,targets:[...e.link.targets]}}]));this.published=saved.published?new Map(saved.published):null;}
    }
    this.presentationGeneration=generation;this.providerGeneration=context?.presentationGeneration??this.providerGeneration;this.context=context?{...context}:null;
    if(!context){if(!sidebarPanelEnabled('changes'))this.stop();return false;}
    if(context.stale||!this.shown()){if(!previous?.stale||this.pending.size||this.fallbackBusy)this.pause({retainFacts:context.stale});return true;}
    const {links,repositories}=this.taskLinks(context),changed=newScope||Boolean(this.seed)||this.links!==links;
    if(this.seed?.context?.scope===context.scope && (this.seed.context.machine??null)===(context.machine??null)
      && (this.seed.context.presentationGeneration??0)===(context.presentationGeneration??0)) {
      this.entries=new Map(this.seed.entries.map(([key,e])=>[key,{...e,link:{...e.link,targets:[...e.link.targets]}}]));this.published=new Map(this.entries);
      // Agent-only facts are not a read of a repository-wide list: pages stay
      // unread (keys null) while the seeded publication keeps rows warm.
      // Totals last read in All scope may carry over; lists never do.
      const totals=new Map(this.seed.totals??[]);
      for(const repo of repositories)if(this.seed.initialized.includes(repo)){const record={open:empty(),closed:empty(),initialized:true};for(const state of states)record[state].count=totals.get(repo)?.[state]??null;this.pages.set(repo,record);}
    }
    if(this.seed)for(const state of states)if([...this.entries.values()].some(entry=>entry.pr&&stateOf(entry.pr)===state))this.presentedViews.set(state,'rows');
    this.seed=null;
    if(changed) {
      for(const repo of this.pages.keys())if(!repositories.has(repo)){this.pages.delete(repo);this.dropPending(repo);}
      for(const repo of repositories)if(!this.pages.has(repo))this.pages.set(repo,{open:empty(),closed:empty(),initialized:false});
      for(const [key,e]of this.entries){if(!repositories.has(e.link.repo))this.entries.delete(key);else e.link={...e.link,targets:links.get(key)?.targets??[]};}
      this.links=links;
    }
    if(this.shown(snapshot))this.pump(cx,snapshot,context,changed);
    return true;
  }
  interruptLoading(cx,cold,tokens) {
    for(const [repo,record]of this.pages){
      const token=this.pending.get(repo),page=record[token?.state??this.view()];
      if(!(cold&&page.keys===null) && !tokens.has(token))continue;
      this.dropPending(repo);page.dirty=false;
      page.error={kind:'read',inventory:page.keys===null,message:'Pull request read interrupted; refresh to retry'};
      page.retryAt=Math.max(Date.now(),page.deferred?.retryAt??Date.now()+READ_RECHECK_INTERVAL);
      retryRead(this,cx,{quiet:true,retryAt:page.retryAt},next=>this.pump(next));
    }
    this.retireSafety(cx,tokens);
  }
  rememberPresentation() {
    if(!this.context)return;
    this.presentations.set(this.context.scope,{scope:this.context.scope,parent:this.context.parent,machine:this.context.machine,providerGeneration:this.context.presentationGeneration??0,
      allScope:true,presentedViews:[...this.presentedViews],totals:[...this.pages].map(([repo,p])=>[repo,{open:p.open.count,closed:p.closed.count}]),
      pages:[...this.pages].map(([repo,p])=>[repo,{...p,open:{...p.open},closed:{...p.closed}}]),entries:[...this.entries].map(([key,e])=>[key,{...e,link:{...e.link,targets:[...e.link.targets]}}]),published:this.published?[...this.published]:null});
  }
  stop(){super.stop();this.pages?.clear();this.presentedViews?.clear();this.seed=null;}
  eligible(entry){return Boolean(entry.pr);}
  online(snapshot){return !this.context?.machine||(snapshot?.hosts??host.machines?.()??[]).some(machine=>machine.name===this.context.machine&&machine.layout==='ready');}
  repositories(snapshot){return repositorySpaceOrder([...this.pages.keys()].sort(),this.context,this.entries.values(),snapshot?.groups??spaces());}
  get dirty(){return [...this.pages].some(([repo,p])=>this.readToken(repo)!==null&&p[this.view()].dirty);}
  get busy(){return this.pending.size>0||Boolean(this.fallbackBusy);}
  get publicationDirty(){return [...this.pages].some(([repo,p])=>{const page=p[this.view()];return this.readToken(repo)!==null&&page.dirty&&!(page.deferred?.kind==='rate'&&page.deferred.retryAt>Date.now());});}
  get loadingFailed(){return super.loadingFailed||[...this.pages.values()].some(p=>p[this.view()].error?.inventory);}
  get returningLive(){return false;}
  // An Open publication does not establish an unread Closed presentation.
  get hasPresentation(){const ready=this.presentedViews.get(this.view());return ready==='rows'||ready==='header'&&!this.waiting||!this.publicationPending&&!this.waiting;}
  foldedHeader(repo,state){const page=this.pages.get(repo)?.[state];return page?.keys===null&&page.count>0&&this.readToken(repo)===null;}
  get waiting(){return [...this.pages].some(([repo,p])=>this.readToken(repo)!==null&&p[this.view()].keys===null&&!p[this.view()].error&&p[this.view()].deferred?.kind!=='rate');}
  // The selected tab is known empty only when every repository's total is 0.
  get deferredUnknown(){return [...this.pages.values()].some(p=>p[this.view()].keys===null&&p[this.view()].count!==0);}
  get countsLoading(){return [...this.pages.values()].some(p=>p[this.view()].count===null);}
  get blockedLoading(){return [...this.pages].some(([repo,p])=>{const page=p[this.view()];return this.readToken(repo)===null&&page.keys===null&&page.count===null&&!page.error&&page.deferred?.kind!=='rate';});}
  loading(repo){const page=this.pages.get(repo)?.[this.view()];return Boolean(page&&page.count===null&&this.readToken(repo)!==null);}
  sectionCount(repo,state){const page=this.pages.get(repo)?.[state];return page?.count??this.pageKeys(repo,state).filter(key=>{const pr=this.entries.get(key)?.pr;return pr&&stateOf(pr)===state;}).length;}
  // A read page owns its keys. An unread page shows R's retained facts in that
  // tab (seeded task rows or last-good rows) until R's own read replaces them.
  pageKeys(repo,state){const keys=this.pages.get(repo)?.[state]?.keys;return keys??[...this.entries].filter(([,e])=>e.pr&&e.link.repo===repo&&stateOf(e.pr)===state).map(([key])=>key);}
  counts(){return Object.fromEntries(states.map(state=>[state,[...this.pages.values()].every(p=>p[state].count!==null)?[...this.pages.values()].reduce((sum,p)=>sum+p[state].count,0):null]));}
  noticeRepositories(state,candidates){
    const repos=new Set(super.noticeRepositories(state,candidates));
    for(const [repo,record] of this.pages)if(record[state]?.error||record[state]?.deferred)repos.add(repo);
    return repos;
  }
  readNotice(repo,state,candidates){const page=this.pages.get(repo)?.[state];return page?.error?.message??(page?.deferred?.kind==='rate'?'Could not read pull requests: GitHub rate limit exceeded':page?.deferred?readOutage({...page.deferred,since:Math.max(page.deferred.since,this.contextSince??0)}):null)??super.readNotice(repo,state,candidates);}
  sectionEntries(){
    const entries=new Map(),unread=new Map();
    // Page keys own GitHub order. Gather any retained facts for unread pages
    // in one pass instead of filtering the entire inventory per repository.
    for(const [repo,record]of this.pages)if(states.some(state=>record[state].keys===null))unread.set(repo,{open:[],closed:[]});
    if(unread.size)for(const [key,entry]of this.entries)if(entry.pr)unread.get(entry.link.repo)?.[stateOf(entry.pr)].push(key);
    for(const [repo,record]of this.pages)for(const state of states)for(const key of record[state].keys??unread.get(repo)?.[state]??[]){
      const entry=this.entries.get(key);if(entry?.pr&&stateOf(entry.pr)===state)entries.set(key,entry);
    }
    return entries;
  }
  rememberCounts(){
    if(!this.context)return;
    // Safety reads can move a known row between tabs without another list read.
    for(const [key,e]of this.entries)if(e.pr){const state=stateOf(e.pr),record=this.pages.get(e.link.repo);if(!record)continue;
      if(e.knownState && e.knownState!==state){
        const old=record[e.knownState],next=record[state];old.keys=old.keys?.filter(id=>id!==key)??null;
        if(next.keys&&!next.keys.includes(key))next.keys=[...next.keys,key];
        if(old.count!==null)old.count=Math.max(0,old.count-1);if(next.count!==null)next.count++;
      }e.knownState=state;
    }
    if(!this.publicationPending&&!this.waiting){
      this.publication.commit(new Map([...this.sectionEntries()].map(([key,e])=>[key,{...e,link:{...e.link,targets:[...e.link.targets]}}])));
      const rowsReady=[...this.pages.values()].every(record=>record[this.view()].keys!==null||record[this.view()].count===0||record[this.view()].error);
      if(rowsReady||!this.presentedViews.has(this.view()))this.presentedViews.set(this.view(),rowsReady?'rows':'header');
    }
  }
  reconcileDisclosure(){
    let changed=false;
    for(const [repo,token]of this.pending)if(!this.pages.has(repo)||token.state!==this.view()||this.readToken(repo)===null){
      const page=this.pages.get(repo)?.[token.state];if(page)page.dirty=true;this.dropPending(repo);changed=true;
    }
    for(const [repo,record]of this.pages){const folded=this.readToken(repo)===null;if(record.folded&&!folded)record[this.view()].dirty=true;changed ||= folded!==record.folded;record.folded=folded;}
    if(this.fallbackBusy?.repository&&this.readToken(this.fallbackBusy.repository)===null){this.retireSafety(undefined,new Set([this.fallbackBusy]),false);changed=true;}
    return changed;
  }
  resumeDemand(repo=null){for(const [name,p]of this.pages)if(!repo||name===repo.toLowerCase())for(const state of states)p[state].dirty=true;}
  invalidate(repo=null){this.resumeDemand(repo);}
  refresh(cx){for(const p of this.pages.values()){p[this.view()].depth=1;p[this.view()].append=false;}super.refresh(cx);}
  pageTail(repo,state){const page=this.pages.get(repo)?.[state];return page?.hasMore?page.keys?.at(-1):null;}
  autoAppend(repo,cx){const page=this.pages.get(repo)?.[this.view()];if(page&&!page.error&&!page.deferred)this.append(repo,cx);}
  append(repo,cx){const record=this.pages.get(repo),page=record?.[this.view()];if(!page?.hasMore||!page.cursor||this.pending.has(repo)||this.readToken(repo)===null)return;page.append=true;page.dirty=true;page.deferred=null;page.retryAt=null;this.pump(cx);}
  pump(cx,snapshot,latest,changed=true){
    const disclosureChanged=this.reconcileDisclosure();
    let retired=false;
    for(const [repo,token]of this.pending)if(token.task?.is_done?.()) {retired=true;token.retired=true;this.pending.delete(repo);const page=this.pages.get(repo)?.[token.state];if(page){page.dirty=false;page.error={kind:'read',message:'Pull request read interrupted; refresh to retry'};page.retryAt=Date.now()+READ_RECHECK_INTERVAL;}}
    if(retired){gitReads(exec).finishManual(this.manualRead,false);this.manualRead=null;gitReads(exec).retireObsolete();}
    if(!this.context||this.context.stale||!this.shown(snapshot)||!this.online(snapshot)){gitReads(exec).finishManual(this.manualRead,false);this.manualRead=null;return;}
    const indexed=Boolean(latest);
    latest??=this.currentContext();
    if(!latest||latest.scope!==this.context.scope||latest.stale||latest.displayOnly
      || (latest.presentationGeneration??0)!==(this.context.presentationGeneration??0)){gitReads(exec).finishManual(this.manualRead,false);this.manualRead=null;return;}
    // Retry/finally can run before another render. Current provider membership,
    // not the last painted catalog, must gate every dependent page read too.
    if(!indexed) {
      const {repositories}=this.taskLinks(latest);
      for(const repo of this.pages.keys())if(!repositories.has(repo)){this.dropPending(repo);this.pages.delete(repo);for(const [key,e]of this.entries)if(e.link.repo===repo)this.entries.delete(key);}
    }
    const state=this.view(),scope=this.context.scope,serial=this.serial,revision=this.readRevision,generation=this.context.presentationGeneration??0,manual=this.manualRead;
    for(const [repo,record]of this.pages){
      const page=record[state];if(page.retryAt&&page.retryAt<=Date.now()){page.retryAt=null;page.dirty=true;}
      const due=page.retryAt??page.deferred?.retryAt;
      if(due>Date.now()&&!gitReads(exec).manualCurrent(manual)){if(this.readToken(repo)!==null)retryRead(this,cx,{quiet:true,retryAt:due},next=>this.pump(next));continue;}
      if(!page.dirty||this.pending.has(repo)||this.readToken(repo)===null||this.pending.size>=3||this.fallbackBusy)continue;
      const token={state,startedAt:Date.now(),probe:this.foldedProbe(repo)},admission=this.readToken(repo,true),append=page.append===true,depth=append?1:page.depth;
      page.dirty=false;this.pending.set(repo,token);
      const current=()=>!token.retired&&this.serial===serial&&this.readRevision===revision&&this.pending.get(repo)===token&&this.pages.get(repo)===record&&this.shown()&&this.online()&&this.view()===state
        &&this.readToken(repo,true)===admission&&admission!==null&&this.presentationGeneration===JSON.stringify([this.presentationEpoch(),generation])
        &&(()=>{const fresh=this.currentContext();return fresh?.scope===scope&&(fresh.presentationGeneration??0)===generation&&this.taskLinks(fresh).repositories.has(repo);})();
      token.task=cx.spawn(async view=>{
        try {
          await Promise.resolve();if(!current())return;view.notify();
          let cursor=append?page.cursor:null,rows=[],last;
          for(let index=0;index<depth;index++){
            last=await readPullPage(exec,state,repo,cursor,{on:this.context.machine,timeout:30000,current,manual,fresh:Boolean(manual?.fresh),onProgress:()=>{if(current())this.readProgress(token,view);}});
            if(!current())return;rows.push(...last.rows);cursor=last.cursor;if(!last.hasMore)break;
          }
          if(!current())return;
          const keys=[];
          for(const row of rows){const key=`${repo}#${row.number}`,link=this.links.get(key)??{repo,key,number:row.number,targets:[]};keys.push(key);this.entries.set(key,{link,pr:{...row,repo,key},knownState:stateOf(row)});}
          if(last.repositoryName?.toLowerCase()===repo)record.repositoryName=last.repositoryName;
          page.keys=[...new Set([...(append?page.keys??[]:[]),...keys])];page.cursor=last.cursor;page.hasMore=last.hasMore;page.append=false;if(append)page.depth++;
          if(last.counts)for(const s of states)record[s].count=last.counts[s];else page.count=last.total;
          page.error=null;page.deferred=null;page.retryAt=null;token.succeeded=true;this.progressRevision=(this.progressRevision??0)+1;
          // Bound R's facts to R's read lists; a sibling's read never prunes R,
          // and facts of R's unread tab stay retained until that tab is read.
          for(const [key,e]of this.entries)if(e.link.repo===repo){const list=e.pr?record[stateOf(e.pr)].keys:null;if(!e.pr||list&&!list.includes(key))this.entries.delete(key);}
        } catch(error){
          if(current()){
            gitReads(exec).finishManual(manual,false);
            if(quietRead(error)){page.deferred=error;page.dirty=true;retryRead(this,view,error,next=>this.pump(next));}
            else {const failure=await repositoryFailure(exec,error,repo,{on:this.context.machine,current});if(current()){page.error=failure;page.retryAt=actionableRead(failure)?Date.now()+READ_RECHECK_INTERVAL:null;if(page.retryAt)retryRead(this,view,{quiet:true,retryAt:page.retryAt},next=>this.pump(next));}}
          }
        } finally {
          if(this.pending.get(repo)===token){const live=current();if(!live)page.dirty=true;this.pending.delete(repo);if(live&&token.succeeded)record.initialized=true;}
          if(this.serial===serial&&this.shown())this.pump(view);
          this.rememberCounts();this.syncLoading(view);view.notify();
        }
      });
    }
    if(!this.pending.size&&!this.dirty){gitReads(exec).finishManual(this.manualRead);this.manualRead=null;}
    if(changed||retired||disclosureChanged||!this.presentedViews.has(state)&&!this.publicationPending&&!this.waiting)this.rememberCounts();
    this.syncLoading(cx,snapshot);
  }
}

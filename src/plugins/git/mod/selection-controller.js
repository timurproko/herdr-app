// Selected/held association only: no page inventory, native geometry or renderer.
import { hc } from './host.js';
import { agentPullNumber } from './pulls.js';
import { snapshotValue } from './snapshot-values.js';

export const ASSOCIATION_TTL = 10000;
const DEADLINE = 15000;
export const selectionKey = target => JSON.stringify(target);
const folderKey = target => JSON.stringify([target.cwd,target.on]);

// Public native reports invalidate an association, never authorize one. Ignore
// heartbeat timestamps: another report from the same runtime is not replacement.
export function selectionTarget(target,list=[]) {
  const terminal=list.find(item=>item.address===target.terminal),labels=terminal?.labels??{};
  const incarnation=[labels['a1.runtime'],labels['a1.session'],labels['custom.claude.session'],labels['crew.pr'],terminal?.state]
    .map(value=>typeof value==='string'&&value.length<=512?value:null);
  return incarnation.some(Boolean)?{...target,incarnation:JSON.stringify(incarnation)}:target;
}

// Pure precedence against read-only inventory. Unknown is not an unpinned
// decision and cannot become targeted-read permission via an old retained pin.
export function selectedPullNumber(selection,repository,view) {
  if(selection.resolved!==selection.key)return undefined;
  if(selection.number!=null)return selection.number;
  if(selection.identity.pullNumber!=null)return selection.identity.pullNumber;
  const order=view==='closed'?['closed','open']:['open','closed'];
  return order.flatMap(state=>repository.pulls?.[state]??[])
    .find(pr=>selection.branch&&pr.headRefName===selection.branch)?.number;
}

export class SelectionController {
  constructor(adapters) {
    this.adapters=adapters;this.history=new Map();this.revision=0;this.reset();
  }

  reset() {
    this.request?.timeout?.cancel?.();this.request=null;
    this.scope=null;this.identity=null;this.resolved=null;this.number=null;this.branchHint=null;
    this.pending=null;this.refresh=null;this.failure=null;this.retry=null;this.evidence=null;
    this.admitted={target:{},context:null,repository:null,generation:null};this.commit(this.admitted);
  }

  stop() {this.history.clear();this.reset();}

  commit(input) {
    const value={identity:input.target,key:selectionKey(input.target),context:input.context,
      repository:input.repository??null,generation:input.generation??null,
      number:this.number,branchHint:this.branchHint,branch:this.branchHint??input.branch??null,resolved:this.resolved,pending:this.pending,
      failure:this.failure,retryUntil:this.retry?.until??null,busy:Boolean(this.request)};
    const stamp=JSON.stringify(value);
    if(stamp===this.stamp)return this.published;
    this.stamp=stamp;this.published=snapshotValue({...value,revision:++this.revision});
    return this.published;
  }

  current(request) {
    const live=this.adapters.current();
    return this.adapters.enabled() && this.request===request
      && live.context===request.context && folderKey(live.target)===request.context
      && selectionKey(live.target)===request.selection
      && (live.repository??null)===request.repository && (live.generation??null)===request.generation;
  }

  fail(request) {
    if(!this.current(request))return false;
    request.timeout?.cancel?.();this.request=null;this.pending=null;
    this.retry={selection:request.selection,until:Date.now()+ASSOCIATION_TTL};
    this.failure={selection:request.selection,message:'Could not read selected agent pull request; refresh to retry'};
    this.commit(this.admitted);return true;
  }

  // Lifecycle/event callers provide fresh captured facts. Completion guards
  // always use current(), never the input that admitted the original read.
  sync(cx,force=false,frame) {
    if(!this.adapters.enabled())return;
    const raw=this.adapters.input(frame),target=snapshotValue(raw.target),input={...raw,target},selection=selectionKey(target),context=input.context;
    if(folderKey(target)!==context)return;
    const scope=JSON.stringify([context,input.repository??null,input.generation??null]);
    if(scope!==this.scope){this.scope=scope;this.resolved=null;this.branchHint=null;this.request?.timeout?.cancel?.();this.request=null;}
    this.admitted={target,context,repository:input.repository??null,generation:input.generation??null,branch:input.branch??null};
    try {
      if(this.request?.task?.is_done?.())this.fail(this.request);
      force ||= this.refresh?.selection===selection && this.refresh.context===context;
      if(folderKey(target)!==context)return;
      // Revocation/remapping is also a change, not just a different number.
      const evidence=JSON.stringify([input.labelled??null,input.cached?.number??null,input.cached?.branch??null]);
      const evidenceChanged=this.evidence!==evidence;this.evidence=evidence;
      if(!force && !evidenceChanged && selection===this.identity && this.resolved===selection)return;
      if(evidenceChanged)this.resolved=null;
      if(force){this.refresh={selection,context};this.branchHint=null;}
      if(selection!==this.identity){this.resolved=null;this.branchHint=null;this.request?.timeout?.cancel?.();this.request=null;}
      this.identity=selection;
      const resolve=(number,preserveQueued=false)=>{
        this.request?.timeout?.cancel?.();this.request=null;this.number=number;this.resolved=selection;
        this.pending=null;if(!preserveQueued)this.refresh=null;this.failure=null;
      };
      if(!target.cwd){resolve(null);return;}
      if(input.labelled!=null){resolve(input.labelled);return;}
      if(!force && input.cached){this.branchHint=input.cached.branch??null;resolve(input.cached.number);return;}
      const associationKey=JSON.stringify([selection,input.repository?.toLowerCase()]);
      const saved=this.history.get(associationKey);
      if(!force && saved && Date.now()-saved.at<ASSOCIATION_TTL){resolve(saved.number);return;}
      if(selection!==this.resolved)this.pending=selection;
      if(input.error&&!input.loading || !input.root || input.rootPending || input.loading)return;
      if(!['a1','claude-code'].includes(target.app) || !target.terminal){resolve(null);return;}
      if(this.request?.selection===selection || !force&&this.retry?.selection===selection&&this.retry.until>Date.now())return;
      const request=this.request={selection,context,repository:input.repository??null,generation:input.generation??null};
      this.refresh=null;
      const deadline=view=>{if(this.fail(request))view.notify();};
      request.timeout=cx.timer?.after(DEADLINE,deadline);
      request.task=cx.spawn(async view=>{
        try {
          const screen=await Promise.resolve().then(()=>hc(['read',target.terminal,'--json','--lines','0'],{
            read:true,current:()=>this.current(request),sleep:ms=>view.sleep(ms),
            onWait:()=>request.timeout?.cancel?.(),
            onDispatch:()=>{request.timeout?.cancel?.();request.timeout=view.timer?.after(DEADLINE,deadline);},
          })).catch(()=>null);
          if(!this.current(request))return;
          if(screen?.code!==0 || screen.timed_out || screen.timedOut || screen.signal){this.fail(request);return;}
          this.retry=null;const number=agentPullNumber(screen.stdout,target.app);resolve(number,true);
          this.history.delete(associationKey);this.history.set(associationKey,{number,at:Date.now()});
          while(this.history.size>256)this.history.delete(this.history.keys().next().value);
        } finally {
          request.timeout?.cancel?.();if(this.request===request)this.request=null;
          const live=this.adapters.current();this.commit(this.admitted);
          if(this.refresh?.selection===selectionKey(live.target) && this.refresh.context===live.context && !live.loading)this.sync(view,true);
          view.notify();
        }
      });
    } finally {this.commit(this.admitted);}
  }
}

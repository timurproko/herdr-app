// The render context describes work; only layout receipts, events and the
// existing view's heartbeat may actually register it with the host scheduler.
const FRAME=Symbol('git-work-frame');
const PRESSURE=/\bexceeded the per-runtime outstanding host task limit\b/;
export const hostTaskPressure=error=>error?.name==='RangeError'&&PRESSURE.test(String(error.message));

export class TaskTurns {
  constructor(){this.waiting=new Set();this.native=new Set();this.revision=0;}
  context() {
    return {[FRAME]:true,spawn:(fn,...opts)=>this.enqueue('spawn',[fn,...opts]),notify:()=>this.repaint=true,
      timer:{after:(ms,fn,...opts)=>this.enqueue('after',[ms,fn,...opts])}};
  }
  enqueue(kind,args) {
    const job={kind,args};this.waiting.add(job);this.revision++;
    return {cancel:()=>{job.cancelled=true;this.waiting.delete(job);job.task?.cancel?.();},is_done:()=>Boolean(job.cancelled||job.task?.is_done?.())};
  }
  start(cx,kind,args) {
    const phase=cx.phase?.();if(cx[FRAME]||phase==='render'||phase==='layout')return this.enqueue(kind,args);
    try{return this.dispatch(cx,kind,args);}catch(error){
      if(!hostTaskPressure(error))throw error;
      this.pressure=true;return this.enqueue(kind,args);
    }
  }
  dispatch(cx,kind,args) {
    const task=kind==='spawn'?cx.spawn(...args):cx.timer?.after(...args);
    if(task?.is_done)this.native.add(task);
    return task;
  }
  flush(cx) {
    for(const task of this.native)if(task.is_done())this.native.delete(task);
    let admitted=false;
    for(const job of this.waiting) {
      try{job.task=this.dispatch(cx,job.kind,job.args);}catch(error){
        if(hostTaskPressure(error)){this.pressure=true;break;}
        this.waiting.delete(job);job.cancelled=true;throw error;
      }
      this.waiting.delete(job);admitted=true;
      if(job.cancelled)job.task?.cancel?.();
    }
    if(this.repaint||this.pressure&&admitted){this.repaint=false;this.pressure=false;cx.notify();}
  }
  clear() {
    for(const job of this.waiting)job.cancelled=true;this.waiting.clear();
    for(const task of this.native)task.cancel?.();this.native.clear();
    this.repaint=false;this.pressure=false;
  }
}

export function servicePanelTasks(panel,cx) {
  const shown=panel.shown(),wasShown=panel.tasksShown;panel.tasksShown=shown;
  if(!shown) {
    if(wasShown===false)return;
    panel.taskTurns.clear();panel.entryAdapter.retire();panel.loadingLineState?.task?.cancel?.();panel.loadingLineState=null;
    panel.discoveryTurn?.task?.cancel?.();panel.discoveryTurn=null;panel.agentLinks?.stop?.();
    panel.repositoryOwner().pause();panel.selectionOwner().pause();panel.aggregate?.pause?.();
    panel.notices?.stop();panel.webhooks?.stop();panel.checksFallback?.stop();
    return;
  }
  if(wasShown===false){panel.repositoryOwner().rootRetryAuthorized=true;panel.refresh(cx,false);}
  if(wasShown===false||panel.entryAdapter.requested?.task?.is_done?.())panel.entryAdapter.request(panel.controllerContext(cx,true));
  panel.taskTurns.flush(cx);
  const view=panel.controllerContext(cx,true);
  panel.checksFallback?.recover?.(view);
  panel.repositoryOwner().expireReads(view);
}
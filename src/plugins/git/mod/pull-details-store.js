// In-memory bridge between the Git panel and its details dialog. Each copy of a
// mod (the panel, the dialog overlay) gets its own module instances but they run
// in one script realm, so the single store lives on globalThis under a private
// key. The panel publishes the open PR's latest row and an identity check here;
// nothing is written to persisted shared state.
export class PullDetailsStore {
  constructor() {this.target=null;this.revision=0;this.waiters=[];}
  // The panel opens a dialog: remember what it shows and how to re-verify it.
  open(target,row,verify) {
    this.target={...target,row,listed:true,verify};this.revision++;this.wake();
    return this.target;
  }
  close(target) {if(this.target===target){this.target=null;this.revision++;this.wake();}}
  current(url) {return this.target&&this.target.url===url?this.target:null;}
  // The panel's latest facts for the open PR, or null when it left the list.
  publish(row) {
    const target=this.target;if(!target)return false;
    const listed=Boolean(row);
    const changed=listed!==target.listed||listed&&revisionOf(row)!==revisionOf(target.row);
    if(!changed)return false;
    target.listed=listed;if(row)target.row=row;this.revision++;this.wake();return true;
  }
  // Fresh identity at the moment of a read or merge; any failure refuses.
  authority(target=this.target) {
    try {return target?.verify?.()??null;} catch {return null;}
  }
  changed() {return new Promise(resolve=>this.waiters.push(resolve));}
  wake() {const waiters=this.waiters;this.waiters=[];for(const resolve of waiters)resolve(this.revision);}
}
// Facts whose change should refresh the dialog (and, for head/state/checks,
// GitHub's merge state).
export function revisionOf(row) {
  return row?JSON.stringify([row.state,row.headRefOid,row.title,row.checks?.state,row.checks?.label,row.checkSummary,row.tasks?.label,row.mergeConflict]):null;
}
export function mergeFactsOf(row) {
  return row?JSON.stringify([row.state,row.headRefOid,row.checks?.state,row.checks?.label,row.checkSummary,row.mergeConflict]):null;
}
const STORE=Symbol.for('herdr.git.pull-details-store');
export const pullDetailsStore=globalThis[STORE]??=new PullDetailsStore();

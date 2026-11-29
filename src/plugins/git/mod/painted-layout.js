// A native post-layout receipt, not a render-attempt cache or read permission.
// Keep one last-shown value; row facts already owned by publishers are shared.
// Publisher revisions reactivate the existing observer for same-size fact
// replacements, without changing measurement scope or the parent scroll owner.
import {snapshotValue,snapshotRevision} from './snapshot-values.js';
export function layoutKey(layout) {
  return JSON.stringify([layout.context,layout.repo??null,layout.state,layout.generation??null,
    [layout.pinned?.number??null,snapshotRevision(layout.pinned)],layout.rows.map(pr=>[pr.number,snapshotRevision(pr)])]);
}
export class PaintedLayout {
  constructor(){this.value=null;}
  close(){this.closed=true;this.value=null;}
  rebase(from,context,repo) {
    if(this.value?.context===from&&this.value.repo===repo)this.accept({...this.value,context});
  }
  accept(layout) {
    if(this.closed)return this.value;
    if(!layout){this.value=null;return null;}
    const previous=this.value,pinned=layout.pinned??null;
    if(previous&&layoutKey(previous)===layoutKey(layout)&&previous.pinned===pinned
      &&previous.rows.every((pr,index)=>pr===layout.rows[index]))return previous;
    return this.value=snapshotValue({...layout,pinned});
  }
}

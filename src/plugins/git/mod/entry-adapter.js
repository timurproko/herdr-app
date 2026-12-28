// The only permitted render-entry effect: record one coalesced wake-up when
// live identity differs from the publication. Domain work starts after yielding.
// This module has no host, reader, provider, geometry or persistence dependency.
export function entryIdentity(place) {
  return Object.freeze({cwd:place?.cwd??null,on:place?.on??null,
    terminal:place?.terminal??null,space:place?.space??null,tab:place?.tab??null,revision:place?.revision??null});
}
export function entryKey(place) {
  return JSON.stringify([place?.cwd??null,place?.on??null,place?.terminal??null,place?.space??null,place?.tab??null,place?.revision??null]);
}

export class EntryAdapter {
  constructor(turn) { this.turn=turn;this.requested=null;this.closed=false;this.started=false; }
  start(){this.started=true;}

  observe(identity, publishedIdentity, cx) {
    const mismatch=!publishedIdentity||entryKey(identity)!==entryKey(publishedIdentity);
    if(mismatch)this.request(cx);
    return mismatch;
  }

  request(cx) {
    if(this.requested?.task?.is_done?.())this.retire();
    if(this.closed||this.requested)return false;
    this.started=true;
    const request=this.requested={};
    try {
      request.task=cx.spawn(async view=>{
        // Native spawn may call its body inline. Absolutely no controller
        // access, admission or dispatch is allowed before this await.
        await Promise.resolve();
        if(this.closed||this.requested!==request)return;
        // Release before advancing: a completion inside the turn may request
        // a subsequent turn, which must not be swallowed by this request.
        this.requested=null;
        await this.turn(view);
      });
    } catch(error) {
      if(this.requested===request)this.requested=null;
      throw error;
    }
    return true;
  }

  retire() {this.requested?.task?.cancel?.();this.requested=null;}
  close() {this.closed=true;this.retire();}
}

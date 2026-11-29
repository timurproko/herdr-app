// The only permitted render-entry effect: record one coalesced wake-up when
// live identity differs from the publication. Domain work starts after yielding.
// This module has no host, reader, provider, geometry or persistence dependency.
const EMPTY_ROWS = Object.freeze([]);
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
    if(this.closed||this.requested)return false;
    this.started=true;
    const request=this.requested={};
    try {
      cx.spawn(async view=>{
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

  close() { this.closed=true;this.requested=null; }
}

// Values only. A mismatched frame must never expose an idle Refresh or borrow
// another folder's rows. Same-folder association retains the actual painted
// pin/list, including an unpinned source, independently of click-motion state.
export function catchingUp(publication, place) {
  if(publication&&entryKey(publication.identity)===entryKey(place))return publication;
  const identity=entryIdentity(place),source=publication?.identity;
  const retain=Boolean(publication?.painted&&publication?.committed&&publication.rows?.length
    && (source?.on??null)===identity.on&&(source?.cwd??null)===identity.cwd);
  return Object.freeze({identity,catchingUp:true,busy:true,cold:!retain,
    rows:retain?publication.rows:EMPTY_ROWS,pinned:retain?publication.pinned??null:null,
    feedback:retain?null:'Loading…',
    refresh:Object.freeze({visible:true,busy:true,disabled:true})});
}

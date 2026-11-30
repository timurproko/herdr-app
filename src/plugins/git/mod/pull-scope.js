// Only a view choice, never a repository inventory or fresh authority.
export const PULL_SCOPE_KEY='custom.git.coordinator.scope';
export class PullScope {
  constructor(storage=globalThis.localStorage){this.storage=storage;this.value='tasks';this.revision=0;this.sync();}
  sync(){
    let raw;try{raw=this.storage.getItem(PULL_SCOPE_KEY);}catch{return false;}
    if(raw===this.source)return false;
    let saved;try{saved=JSON.parse(raw);}catch{}
    const revision=Number.isSafeInteger(saved?.revision)?saved.revision:0;
    if(revision<this.revision)return false;
    this.source=raw;this.revision=revision;const before=this.value;
    this.value=saved?.version===1&&['tasks','all'].includes(saved.scope)?saved.scope:'tasks';
    return before!==this.value;
  }
  set(value){
    if(!['tasks','all'].includes(value))return;
    this.sync();this.value=value;this.revision=Math.max(this.revision+1,Date.now());
    const raw=JSON.stringify({version:1,revision:this.revision,scope:value});
    try{this.storage.setItem(PULL_SCOPE_KEY,raw);if(this.storage.getItem(PULL_SCOPE_KEY)===raw)this.source=raw;}catch{}
  }
}

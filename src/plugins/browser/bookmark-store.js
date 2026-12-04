import {appHome,exec,checking,shared,setShared} from '../api.js';
import {BookmarkClient,bookmarkPayload} from './bookmark-client.js';
export function bookmarkStore(current) {
  return new BookmarkClient({storage:{getItem:key=>{const value=shared(key);return typeof value==='string'?value:null;},setItem:(key,value)=>setShared(key,value)},current,wake:()=>globalThis.window?.refresh?.(),request:async payload=>{
    if(checking())throw Error('Bookmark storage unavailable during native checking.');
    const result=await exec('node',[`${appHome()}/.customizations/runtime/lib/browser/bookmarks.cjs`,appHome(),bookmarkPayload(payload)],{on:null,timeout:10000,current,...(payload.op==='read'?{read:true}: {})});
    try{return JSON.parse(result.stdout);}catch{throw Error('Bookmark operation did not finish. Refresh before trying again.');}
  }});
}

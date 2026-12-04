import {validateBookmarks} from './bookmark-model.js';
export const BOOKMARK_REVISION='custom.browser.bookmarks.revision';
// Session invalidations contain no browsing data. Transport/current are injected
// so all views share the same transaction protocol without a second disk writer.
export class BookmarkClient {
  constructor({request,storage,wake=()=>{},current=()=>true}){Object.assign(this,{request,storage,wake,current});this.epoch=0;}
  stamp(){try{return this.storage?.getItem(BOOKMARK_REVISION)??'';}catch{return '';}}
  invalidate(revision){try{this.storage?.setItem(BOOKMARK_REVISION,`${revision}:${Date.now()}:${Math.random()}`);}catch{}this.seen=this.stamp();try{this.wake();}catch{}}
  retired(){this.epoch++;}
  async read(){
    if(this.reading)return this.reading;
    const epoch=this.epoch,stamp=this.stamp();
    const job=this.fetch({op:'read'},epoch).then(collection=>{if(epoch===this.epoch&&this.current()){this.collection=collection;this.seen=stamp;this.error=null;this.uncertain=false;}return collection;});
    this.reading=job;try{return await job;}finally{if(this.reading===job)this.reading=null;}
  }
  async fetch(payload,epoch){
    if(!this.current())throw Error('Bookmark view is no longer active.');
    const result=await this.request(payload);
    if(epoch!==this.epoch||!this.current())throw Error('Bookmark view is no longer active.');
    if(!result?.ok)throw Error(result?.error||'Bookmark operation did not finish. Refresh before trying again.');
    return validateBookmarks(result.collection);
  }
  async mutate(change){
    if(this.busy||!this.collection||this.uncertain||!this.current())throw Error('Refresh bookmarks before trying again.');
    const epoch=this.epoch;this.busy=true;
    try{
      const collection=await this.fetch({...change,revision:this.collection.revision},epoch);
      this.collection=collection;this.error=null;this.invalidate(collection.revision);return collection;
    }catch(error){if(epoch===this.epoch){this.uncertain=true;this.error=error.message;}throw error;}
    finally{this.busy=false;}
  }
}
export function bookmarkPayload(value){
  const bytes=encodeURIComponent(JSON.stringify(value)).replace(/%([0-9A-F]{2})/g,(_m,n)=>String.fromCharCode(parseInt(n,16)));
  const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';let out='';
  for(let i=0;i<bytes.length;i+=3){const a=bytes.charCodeAt(i),b=bytes.charCodeAt(i+1),c=bytes.charCodeAt(i+2),n=(a<<16)|((b||0)<<8)|(c||0);out+=alphabet[(n>>>18)&63]+alphabet[(n>>>12)&63]+(i+1<bytes.length?alphabet[(n>>>6)&63]:'=')+(i+2<bytes.length?alphabet[n&63]:'=');}
  return out;
}

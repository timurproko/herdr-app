import {bookmarkUrl,bookmarkTitle} from './bookmark-model.js';
const PAGE='custom.browser.bookmarks.page:',NAV='custom.browser.bookmarks.navigate:';
// Exact-pane session-only facts and single-use requests. No durable shared URL
// projection, polling, shell transport, fallback target or action replay.
export class BookmarkBridge {
  constructor(storage,{now=()=>Date.now(),wake=()=>{}}={}){Object.assign(this,{storage,now,wake});}
  read(key){try{return JSON.parse(this.storage?.getItem(key)??'null');}catch{return null;}}
  write(key,value){try{this.storage?.setItem(key,JSON.stringify(value));return Boolean(this.storage);}catch{return false;}}
  pending(pane){return Boolean(this.read(NAV+pane));}
  drop(pane,instance){try{const page=this.read(PAGE+pane);if(page?.instance===instance){this.storage?.removeItem(PAGE+pane);this.storage?.removeItem(NAV+pane);}}catch{}}
  publish({pane,tab,instance,generation,url,title,ready}){
    const value={pane,tab,instance,generation,url:bookmarkUrl(url),title:bookmarkTitle(title),ready:ready===true};
    const old=this.read(PAGE+pane);
    if(old&&old.expires>this.now()+30000&&Object.keys(value).every(key=>old[key]===value[key]))return true;
    return this.write(PAGE+pane,{...value,expires:this.now()+45000});
  }
  page(pane,tab,generation){const page=this.read(PAGE+pane);return page&&page.pane===pane&&page.tab===tab&&page.generation===generation&&typeof page.instance==='string'&&page.expires>this.now()&&page.expires<=this.now()+45000?page:null;}
  request({pane,tab,generation,url}){
    const page=this.page(pane,tab,generation),address=bookmarkUrl(url);
    if(!address||!page?.ready)return false;
    if(this.read(NAV+pane)?.expires>this.now())return false;
    const written=this.write(NAV+pane,{pane,tab,generation,instance:page.instance,url:address,expires:this.now()+3000});
    if(written)this.wake();return written;
  }
  consume({pane,tab,generation,instance,active},navigate){
    const request=this.read(NAV+pane);if(!request)return false;
    // Retire before dispatch, including rejected stale requests. An uncertain
    // navigate cannot be silently retried by another render or safety tick.
    try{this.storage.removeItem(NAV+pane);}catch{return false;}
    if(!active||request.pane!==pane||request.tab!==tab||request.generation!==generation||request.instance!==instance||!(request.expires>this.now()&&request.expires<=this.now()+3000)||bookmarkUrl(request.url)!==request.url)return false;
    navigate(request.url);return true;
  }
}

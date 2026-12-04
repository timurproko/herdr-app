// Public passive identity only. URLs stay in the private collection/Browser view;
// transient native mod commands carry bookmark IDs, never URLs or capabilities.
export const BOOKMARK_PAGES='custom.browser.bookmarks.pages';
const PREFIX='bookmark-open:';
export class BookmarkBridge {
  constructor({read=()=>null,write=()=>{},send=()=>{},now=()=>Date.now()}={}){Object.assign(this,{read,write,send,now});this.seen=new Map();}
  records(){const value=this.read();return value&&typeof value==='object'&&!Array.isArray(value)?value:{};}
  publish({pane,tab,instance,generation,ready}){
    if(!pane||!tab||!instance)return;
    const old=this.records(),value={pane,tab,instance,generation,ready:ready===true};
    if(old[pane]?.expires>this.now()+30000&&Object.keys(value).every(key=>old[pane][key]===value[key]))return;
    const live=Object.entries(old).filter(([id,p])=>id!==pane&&p?.expires>this.now()).slice(-255);
    this.write(Object.fromEntries([...live,[pane,{...value,expires:this.now()+45000}]]));
  }
  drop(pane,instance){const records=this.records();if(pane&&typeof instance==='string'&&records[pane]?.instance===instance){const next={...records};delete next[pane];this.write(next);}}
  page(pane,tab,generation){const page=this.records()[pane];return page&&page.pane===pane&&page.tab===tab&&page.generation===generation&&typeof page.instance==='string'&&page.expires>this.now()&&page.expires<=this.now()+45000?page:null;}
  request({pane,tab,space,generation,id}){
    const page=this.page(pane,tab,generation);if(!page?.ready||typeof space!=='string'||!space||!/^[a-zA-Z0-9_-]{1,96}$/.test(id??''))return false;
    const request={pane,tab,space,generation,instance:page.instance,id,nonce:`${this.now()}-${Math.random()}`,expires:this.now()+3000};
    this.send(PREFIX+encodeURIComponent(JSON.stringify(request)));return true;
  }
  consume(command,{pane,tab,space,generation,instance,active},accept){
    if(typeof command==='string'&&command.startsWith('custom-browser.'))command=command.slice('custom-browser.'.length);
    if(typeof command!=='string'||!command.startsWith(PREFIX)||command.length>4096)return false;
    let request;try{request=JSON.parse(decodeURIComponent(command.slice(PREFIX.length)));}catch{return false;}
    if(!active||request?.pane!==pane||request.tab!==tab||request.space!==space||request.generation!==generation||request.instance!==instance||!(request.expires>this.now()&&request.expires<=this.now()+3000)||!/^[a-zA-Z0-9_-]{1,96}$/.test(request.id??'')||typeof request.nonce!=='string'||request.nonce.length>128)return false;
    for(const [nonce,expires]of this.seen)if(expires<=this.now())this.seen.delete(nonce);
    if(this.seen.has(request.nonce)||this.seen.size>=256)return false;
    this.seen.set(request.nonce,request.expires); // consumed before any read or dispatch
    accept(request.id,request.expires);return true;
  }
}

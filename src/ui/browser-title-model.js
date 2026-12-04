// GUI-local display facts, never machine/Core names or portable preferences.
export const BROWSER_TITLES='custom.browser.titles';
export const cleanTitle=value=>Array.from(Array.from(typeof value==='string'?value:'').slice(0,2048).join('').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2060-\u206f\ufeff]/g,'').replace(/\s+/gu,' ').trim()).slice(0,256).join('');
export const pageHostname=value=>/^https?:\/\/(\[[0-9a-f:.]+\]|[^:/?#@\s]+)(?::\d+)?(?:[/?#]|$)/i.exec(value??'')?.[1]??'';
export class BrowserTitles{
  constructor(read,write,clock=()=>Date.now()){this.read=read;this.write=write;this.clock=clock;}
  update(pane,tab,token,facts){
    if(![pane,tab,token].every(s=>typeof s==='string'&&s.length>0&&s.length<=256))return;
    const r=this.read();if(r&&r.version!==1)return;
    const entries=Object.entries(r?.entries??{}).filter(([key,v])=>key!==pane&&v?.expires>this.clock()).slice(-255);
    const previous=r?.entries?.[pane],hostname=cleanTitle(facts.hostname);
    // The URL may change before the new document commits. Keep its established
    // hostname fallback just like documentTitle, scoped to this live instance.
    const fallback=facts.loading&&hostname&&previous?.tab===tab&&previous.token===token&&previous.expires>this.clock()
      ? cleanTitle(previous.hostname):hostname;
    this.write({version:1,entries:Object.fromEntries([...entries,[pane,{tab,token,title:cleanTitle(facts.title),hostname:fallback,loading:Boolean(facts.loading),at:this.clock(),expires:this.clock()+45000}]])});
  }
  remove(pane,token){const r=this.read();if(r?.version!==1||r.entries?.[pane]?.token!==token)return;this.write({version:1,entries:Object.fromEntries(Object.entries(r.entries).filter(([key])=>key!==pane))});}
}
export function browserTabTitle(tab,panes,record,now=Date.now(),after=0){
  if(tab.named!==false)return null;
  const owned=panes.filter(p=>p.tab===tab.id);if(owned.length!==1||owned[0].mod!=='custom-browser')return null;
  const entry=record?.version===1?record.entries?.[owned[0].pane]:null;
  if(!entry||entry.tab!==tab.id||entry.expires<=now||!Number.isFinite(entry.at)||entry.at<after)return 'Browser';
  return cleanTitle(entry.title)||cleanTitle(entry.hostname)||'Browser';
}

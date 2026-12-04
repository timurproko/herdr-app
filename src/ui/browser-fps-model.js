// Bounded GUI-local presentation facts only, never URLs, frame paths or portable data.
export const BROWSER_FPS='custom.browser.fps';
const validId=value=>typeof value==='string'&&value.length>0&&value.length<=256;
const validGeneration=value=>value===null||(Number.isSafeInteger(value)&&value>=0);
const plain=(value,max)=>typeof value==='string'&&value.length>0&&value.length<=max&&!/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/.test(value);
const validPresentation=value=>value&&plain(value.text,16)&&plain(value.label,128);
const validEntry=value=>value&&validId(value.tab)&&validId(value.token)&&validGeneration(value.generation)&&((Number.isFinite(value.rate)&&value.rate>=0&&value.rate<=2048)||(value.rate===null&&validPresentation(value)))&&Number.isFinite(value.at)&&Number.isFinite(value.expires)&&value.expires>value.at&&value.expires<=value.at+2500&&Object.keys(value).every(key=>['tab','token','generation','rate','at','expires','text','label'].includes(key));
export class BrowserFps{
  constructor(read,write,clock=()=>Date.now()){this.read=read;this.write=write;this.clock=clock;}
  update(pane,tab,token,generation,rate,presentation=null){
    if(![pane,tab,token].every(validId)||!validGeneration(generation??null)||!((Number.isFinite(rate)&&rate>=0&&rate<=2048)||(rate===null&&validPresentation(presentation))))return;
    const record=this.read();if(record&&record.version!==1)return;
    const now=this.clock(),entries=Object.entries(record?.entries??{}).filter(([id,value])=>id!==pane&&validId(id)&&validEntry(value)&&value.expires>now).slice(-255);
    this.write({version:1,entries:Object.fromEntries([...entries,[pane,{tab,token,generation:generation??null,rate,...(validPresentation(presentation)?{text:presentation.text,label:presentation.label}:{}),at:now,expires:now+2500}]])});
  }
  remove(pane,token){const record=this.read();if(record?.version!==1||record.entries?.[pane]?.token!==token)return;this.write({version:1,entries:Object.fromEntries(Object.entries(record.entries).filter(([id])=>id!==pane))});}
}
// A status instance may not inherit pre-mount/persisted facts. A live Browser
// renews its own fact through the existing safety callback, without per-frame IO.
export function activeBrowserFps(spaces,panes,record,{enabled,showFps,generation,now=Date.now(),after=0}){
  if(!enabled||showFps===false||record?.version!==1)return null;
  const space=spaces.find(s=>s.active),tab=space?.tabs?.find(t=>t.active)?.id;if(!tab)return null;
  const candidates=panes.filter(p=>p.tab===tab&&p.mod==='custom-browser');
  const pane=candidates.find(p=>p.focused)??(candidates.length===1?candidates[0]:null);if(!pane)return null;
  const entry=record.entries?.[pane.pane];
  if(!validEntry(entry)||entry.tab!==tab||entry.generation!==(generation??null)||entry.at<after||entry.at>now||entry.expires<=now)return null;
  return {pane:pane.pane,...entry,label:validPresentation(entry)?entry.text:`${entry.rate.toFixed(1)} fps`,accessibility:validPresentation(entry)?entry.label:'Published frames per second'};
}

// Local display intent only; never URLs, history, credentials or portable plugin settings.
export const QUALITY = ['low','medium','high','max'];
export const ZOOMS = [.5,.75,1,1.25,1.5,1.75,2];
export const DISPLAY_KEY = 'custom.browser.display';
const valid = r => r && ZOOMS.includes(r.zoom) && QUALITY.includes(r.quality);
export class DisplayPreferences {
  constructor(store=globalThis.localStorage,live=null){this.store=store;this.live=live;}
  read(){
    try{
      const raw=this.store?.getItem(DISPLAY_KEY);let r=raw?JSON.parse(raw):{version:1,quality:'high',tabs:{}};
      if(r?.version!==1||!r.tabs||typeof r.tabs!=='object'||Array.isArray(r.tabs))return null;
      // Host Storage is scoped by mod props and contexts can hold older
      // snapshots. The local shared revision carries intent across those views.
      const live=this.live?.read();
      if(live!==null&&live!==undefined&&(live.version!==1||!live.tabs||typeof live.tabs!=='object'||Array.isArray(live.tabs)))return null;
      if(live&&(live.revision??0)>=(r.revision??0))r=live;
      return r;
    }catch{return null;}
  }
  get(key){const r=this.read();return valid(r?.tabs?.[key])?{zoom:r.tabs[key].zoom,quality:r.tabs[key].quality}:{zoom:1,quality:QUALITY.includes(r?.quality)?r.quality:'high'};}
  showFps(){return this.read()?.showFps===true;}
  setShowFps(value){
    const r=this.read();if(!r||typeof value!=='boolean')return false;
    return this.save({...r,showFps:value,revision:Math.max(Date.now(),(r.revision??0)+1)});
  }
  save(next){try{this.live?.write(next);this.store?.setItem(DISPLAY_KEY,JSON.stringify(next));return Boolean(this.store||this.live);}catch{return false;}}
  set(key,choice,rememberQuality=false){
    if(typeof key!=='string'||!key||key.length>256||!valid(choice))return false;
    const r=this.read();if(!r)return false;
    const entries=Object.entries(r.tabs).filter(([k,v])=>k!==key&&k.length<=256&&valid(v)).slice(-255);
    const next={version:1,showFps:r.showFps===true,revision:Math.max(Date.now(),(r.revision??0)+1),quality:rememberQuality?choice.quality:QUALITY.includes(r.quality)?r.quality:'high',tabs:Object.fromEntries([...entries,[key,{zoom:choice.zoom,quality:choice.quality}]])};
    return this.save(next);
  }
}

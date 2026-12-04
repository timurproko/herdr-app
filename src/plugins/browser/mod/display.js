// Local display intent only; never URLs/history/cookies or portable settings.
export const QUALITY=['low','medium','high','max'];
export const ZOOMS=[.5,.75,1,1.25,1.5,1.75,2];
export const DISPLAY_KEY='custom.browser.display';
const valid=r=>r&&ZOOMS.includes(r.zoom)&&QUALITY.includes(r.quality);
const fresh=()=>({version:2,quality:'high',showFps:false,tabs:{}});
export class DisplayPreferences{
  constructor(store=globalThis.localStorage,live=null){this.store=store;this.live=live;}
  record(){
    try{
      const raw=this.store?.getItem(DISPLAY_KEY),local=raw?JSON.parse(raw):null,live=this.live?.read();
      const supported=r=>r&&[1,2].includes(r.version)&&r.tabs&&typeof r.tabs==='object'&&!Array.isArray(r.tabs)&&(r.revision===undefined||(Number.isSafeInteger(r.revision)&&r.revision>=0))&&(r.quality===undefined||QUALITY.includes(r.quality))&&(r.showFps===undefined||typeof r.showFps==='boolean')&&Object.keys(r).every(k=>['version','revision','quality','showFps','tabs'].includes(k));
      if((local&&!supported(local))||(live&&!supported(live)))return null;
      if(!local&&!live)return fresh();if(!local)return live;if(!live)return local;
      return (live.revision??0)>(local.revision??0)||((live.revision??0)===(local.revision??0)&&live.version>=local.version)?live:local;
    }catch{return null;}
  }
  read(){
    const r=this.record();if(!r)return null;if(r.version===2)return r;
    const map=q=>QUALITY.includes(q)?q==='low'?'low':'medium':'high';
    return {version:2,revision:r.revision??0,showFps:r.showFps===true,quality:map(r.quality),tabs:Object.fromEntries(Object.entries(r.tabs).filter(([k,v])=>k.length<=256&&valid(v)).slice(-256).map(([k,v])=>[k,{zoom:v.zoom,quality:map(v.quality)}]))};
  }
  upgrade(){const r=this.record();if(r?.version!==1)return false;const next=this.read();return this.save({...next,revision:Math.max(Date.now(),(r.revision??0)+1)});}
  get(key){const r=this.read();return valid(r?.tabs?.[key])?{zoom:r.tabs[key].zoom,quality:r.tabs[key].quality}:{zoom:1,quality:QUALITY.includes(r?.quality)?r.quality:'high'};}
  showFps(){return this.read()?.showFps===true;}
  setShowFps(value){const r=this.read();if(!r||typeof value!=='boolean')return false;return this.save({...r,showFps:value,revision:Math.max(Date.now(),(r.revision??0)+1)});}
  save(next){try{this.live?.write(next);this.store?.setItem(DISPLAY_KEY,JSON.stringify(next));return Boolean(this.store||this.live);}catch{return false;}}
  set(key,choice,rememberQuality=false){
    if(typeof key!=='string'||!key||key.length>256||!valid(choice))return false;
    const r=this.read();if(!r)return false;
    const entries=Object.entries(r.tabs).filter(([k,v])=>k!==key&&k.length<=256&&valid(v)).slice(-255);
    return this.save({version:2,showFps:r.showFps===true,revision:Math.max(Date.now(),(r.revision??0)+1),quality:rememberQuality?choice.quality:QUALITY.includes(r.quality)?r.quality:'high',tabs:Object.fromEntries([...entries,[key,{zoom:choice.zoom,quality:choice.quality}]])});
  }
}

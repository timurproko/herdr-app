// Screencast image/input mechanism adapted from herdr-browser, Copyright 2026 Sina Dilek.
// MIT license and pinned provenance are beside this file in LICENSE.txt and UPSTREAM.txt.
import { View, div, image } from 'gpui-kit';
import { v_flex, h_flex, InputState, Input } from 'gpui-base';
import { exec, theme, props, appHome, panes, checking, shared, setShared, settings, run, nextCommand, window as win } from './host.js';
import { pluginIsEnabled, pluginById, pluginSetting, pluginEvent, runPluginHook } from './plugins.js';
import {activePanelContext} from './panel-state.js';
import {BookmarkBridge,BOOKMARK_PAGES} from './plugins/browser/bookmark-bridge.js';
import {bookmarkStore} from './plugins/browser/bookmark-store.js';
import {bookmarkUrl} from './plugins/browser/bookmark-model.js';
import { WebSocket } from 'websocket';
import { iconButton, button, menuFootprint } from './ui.js';
import { divider, dividerHeight } from './modal-layout.js';
import { panelMessage, optionsPopover, optionsMenu } from './panel-kit.js';
import { zoomRow } from './zoom-row.js';
import { DisplayPreferences, QUALITY, ZOOMS } from './display.js';
import { toUrl, externalUrl, keyToCdp, fit, toPage } from './input.js';
import { FrameRate } from './fps.js';
import { FrameHandoff } from './frame-handoff.js';
import {syncLoadingLine,loadingLine,syncMotionPreference} from './loading-line.js';
import {BrowserTitles,BROWSER_TITLES,cleanTitle,pageHostname} from './browser-title-model.js';
import {BrowserFps,BROWSER_FPS} from './browser-fps-model.js';
import {failure,fromError,cliFailure,exception} from './browser-failure.js';
const BAR = 34;
const BROWSER_PROTOCOL = 3;
// Keep the original retained entities only for non-negotiated/unsupported peers.
class FrameLayer extends View {
  init(p){this.path=p?.path;}
  update(p){this.path=p?.path;}
  render(){return this.path?image(this.path).id('browser-layer-image').size_full():div();}
}
export default class Browser extends View {
  init(_p, cx) {
    this.pluginGeneration=shared('custom.browser.generation');
    this.bookmarkBridge=new BookmarkBridge({read:()=>shared(BOOKMARK_PAGES),write:value=>setShared(BOOKMARK_PAGES,value)});
    this.bookmarks=bookmarkStore(()=>this.current());
    this.titleStore=new BrowserTitles(()=>shared(BROWSER_TITLES),value=>setShared(BROWSER_TITLES,value));
    this.fps=new FrameRate();this.received=0;this.handoff=new FrameHandoff();this.handoffToken=Math.random().toString(36);this.frameCandidates=new Map();
    this.fpsStore=new BrowserFps(()=>shared(BROWSER_FPS),value=>setShared(BROWSER_FPS,value));
    this.preferences=new DisplayPreferences(globalThis.localStorage,{read:()=>shared('custom.browser.display'),write:value=>setShared('custom.browser.display',value)});this.display=this.preferences.get('');
    this.menuFocus=cx.focus_handle();this.menuTriggerFocus=cx.focus_handle();
    cx.bind_keys?.([{keystroke:'enter',action:'custom-browser.options.choose',context:'CustomBrowserDisplay'}]);
    this.cx=cx; this.gen=0; this.seq=0; this.pending=new Map(); this.queue=Promise.resolve();this.queued=0;
    this.url=props()?.url || 'about:blank';this.state='starting';this.nav={};this.mac=win()?.platform==='macos';
    this.handle=cx.focus_handle();this.address=InputState.new({placeholder:'Type a URL or localhost port'});
    this.address.set_value(this.url==='about:blank'?'':this.url);
    this.address.on('submit',(_e,cx)=>this.go(this.address.value(),cx));
    if(checking()){this.state='blank';return;}
    this.preferences.upgrade();this.display=this.preferences.get('');
    cx.spawn(async cx=>{for(;;){const command=await nextCommand();if(!this.current())return;await this.navigateBookmark(command,cx);}});
    syncMotionPreference(this,cx,{explicit:settings()?.reduced_motion??settings()?.reducedMotion,shown:()=>win()?.visible!==false,closed:()=>this.closed,platform:win()?.platform,exec:(command,args,options)=>exec(command,args,{...options,on:null})});
    cx.timer.every(500,cx=>{if(!this.current()&&!this.disabled){this.disabled=true;this.close();}if(this.pressed&&win()?.active===false)this.release(this.pressed,{});
      // This existing timer owns disable/focus safety, never a hidden FPS poll.
      pluginEvent('browser.tick',{owner:this,cx});
      if(this.ws&&this.state==='ready'){this.syncDisplay();if(Date.now()>=(this.titleRenewAt??0))this.publishTitle();this.readTitle();}
      this.publishBookmarkIdentity();this.publishFps();});
    this.start(cx);
  }
  current(gen=this.gen) { return !this.closed && gen===this.gen && pluginIsEnabled('browser') && shared('custom.browser.generation')===this.pluginGeneration; }
  start(cx,recoveryAttempt=0,until=Date.now()+50000) {
    if(!pluginIsEnabled('browser')||this.starting)return;
    this.pluginGeneration=shared('custom.browser.generation');
    this.closed=false;this.disabled=false;this.preloadDisabled=false;this.starting=true;this.state='starting';this.error=null;this.startFailure=null;this.bookmarkError=null;this.pageLoading=false;this.loadEpoch=0;this.displayKey=null;this.monitorInfo=null;
    this.titleStore.remove(this.pane,this.titleToken);this.fpsStore.remove(this.pane,this.titleToken);this.fpsAt=0;this.fpsLabel=null;
    const gen=++this.gen;this.titleToken=`${gen}-${Date.now()}-${Math.random()}`;this.documentTitle='';this.fps.reset(Date.now(),this.frame?.path);cx.notify();
    const initialPane=props()?.pane?panes().find(p=>p.pane===props().pane&&p.mod==='custom-browser'):panes().find(p=>p.mod==='custom-browser'&&p.focused);
    if(initialPane?.tab){this.pane=initialPane.pane;this.bookmarkBridge.publish({pane:this.pane,tab:initialPane.tab,instance:this.titleToken,generation:this.pluginGeneration,ready:false});}
    const deadline={gen};this.startDeadline=deadline;
    deadline.timer=cx.timer.after(Math.max(1,until-Date.now()),()=>{
      if(this.startDeadline!==deadline||!this.current(gen)||!this.starting)return;
      this.startDeadline=null;this.gen++;this.starting=false;this.state='error';
      this.startFailure=failure('START_TIMEOUT','ready');this.error=this.startFailure.message;
      this.disconnect().finally(()=>this.publishBookmarkIdentity());cx.notify();
    });
    cx.spawn(async cx=>{
      await cx.sleep(0);
      let step='control',restart=false;
      try {
        const list=panes(),pane=props()?.pane ? list.find(p=>p.pane===props().pane&&p.mod==='custom-browser') : list.find(p=>p.mod==='custom-browser'&&p.focused);
        if(!pane)throw exception('PANE_MISSING','acquire');
        this.pane=pane.pane;this.display=this.preferences.get(this.pane);
        pluginEvent('browser.pane',{owner:this,props:props(),cx});
        step='requirements';const r=await exec('node',[`${appHome()}/.customizations/runtime/lib/browser/browser.cjs`,'start',appHome()],{on:null,timeout:45000});
        if(!this.current(gen))return;
        if(r.code!==0)throw Object.assign(Error('Browser startup failed'),{browserFailure:cliFailure(r)});
        step='control';const info=JSON.parse(r.stdout);
        if(info.upgradeRequired||info.protocol!==BROWSER_PROTOCOL)throw exception('UPDATE_REQUIRED','ready');
        if(!Number.isInteger(info.port)||info.port<1||info.port>65535||!/^[a-f0-9]{64}$/.test(info.capability))throw Error('Invalid local browser response.');
        step='connect';const ws=await WebSocket.connect(`ws://127.0.0.1:${info.port}/`);
        if(!this.current(gen)){await ws.close();return;}
        this.connecting=ws;
        step='authenticate';await ws.write(JSON.stringify({auth:info.capability}));
        const authenticated=JSON.parse(await ws.read());
        if(!authenticated.authenticated)throw Error('Browser connection refused.');
        if(authenticated.protocol!==BROWSER_PROTOCOL||info.revision&&authenticated.revision!==info.revision)throw exception('UPDATE_REQUIRED','authenticate');
        if(!this.current(gen)){await ws.close();return;}
        this.connecting=null;this.ws=ws;
        cx.spawn(async cx=>this.pump(cx,ws,gen));
        const initial=toUrl(this.url,pluginSetting(pluginById('browser'),'searchEngine'));
        if(!initial)throw Error('Only HTTP and HTTPS addresses are supported.');
        step='acquire';const acquisition={pane:this.pane,url:initial};
        await runPluginHook('browser.acquire',{owner:this,args:acquisition,props:props()});
        if(!this.current(gen))return;
        const result=await this.send('acquire',acquisition);
        if(!this.current(gen))return;
        pluginEvent('browser.acquired',{owner:this,result,cx});
        this.state='ready';if((result.loadEpoch??0)>=(this.loadEpoch??0)){this.loadEpoch=result.loadEpoch??0;this.pageLoading=Boolean(result.loading);}this.documentTitle=cleanTitle(result.title);this.setUrl(result.url);if(result.frame)this.present(result.frame,cx);
        step='viewport';await this.syncDisplay(false);await this.resize();this.history(cx);
        if(this.url==='about:blank')this.address.focus();this.publishTitle();this.readTitle(true);
      } catch(error) {
        if(this.current(gen)){this.startFailure=fromError(error,step);restart=recoveryAttempt===0&&Date.now()<until&&(this.startFailure.code==='APP_BUSY'||['connect','authenticate'].includes(step)&&['UPDATE_REQUIRED','CONNECTION_FAILED'].includes(this.startFailure.code));this.state=restart?'starting':'error';this.error=restart?null:this.startFailure.message;if(restart)this.startFailure=null;await this.disconnect();}
      } finally {
        if(this.startDeadline===deadline){deadline.timer.cancel();this.startDeadline=null;}
        if(gen===this.gen){this.starting=false;this.publishBookmarkIdentity();this.publishTitle();this.publishFps();}cx.notify();
        if(restart&&this.current(gen)&&Date.now()<until){await cx.sleep(250);if(this.current(gen))this.start(cx,recoveryAttempt+1,until);}
      }
    });
  }
  publishBookmarkIdentity() {
    if(!this.current()||!this.titleToken||!this.pane)return;
    const pane=panes().find(row=>row.pane===this.pane&&row.mod==='custom-browser');
    if(pane?.tab)this.bookmarkBridge.publish({pane:this.pane,tab:pane.tab,instance:this.titleToken,generation:this.pluginGeneration,ready:this.state==='ready'});
  }
  retry(cx=this.cx,gen=this.gen) {
    if(!this.current(gen)||this.starting||!this.startFailure)return false;
    this.start(cx);return true;
  }
  copyDiagnostic(cx=this.cx,gen=this.gen) {
    if(!this.current(gen)||!this.startFailure)return false;
    cx.write_to_clipboard(this.startFailure.diagnostic);return true;
  }
  send(op,args={},releaseSlot=null) {
    // The single coalesced frame-ack flight owns a reserved slot beyond input's bound.
    // Ack bypasses input FIFO; the authenticated service has a matching one-flight
    // control lane. Slow input cannot hold frame publication hostage.
    if(!['frameAck','title','display'].includes(op)&&!(op==='mouse'&&args.type==='mouseWheel'))this.flushWheel(true,1);
    const release=releaseSlot&&op==='mouse'&&args.type==='mouseReleased';
    const finalMove=releaseSlot&&op==='mouse'&&args.type==='mouseMoved';
    // One final retained point plus one up per admitted gesture. Both remain in
    // FIFO order; final motion must never consume the up's separate reservation.
    const cleanup=release||finalMove,control=['frameAck','title','display'].includes(op);
    const invalidCleanup=cleanup&&(releaseSlot!==this.pressReleaseToken||releaseSlot.used||
      (release?(this.releaseQueued??0)>=32:releaseSlot.finalUsed||(this.finalMoveQueued??0)>=32));
    if(invalidCleanup||(!cleanup&&this.queued>=32&&!control))return Promise.reject(Error('Browser is busy'));
    if(release){releaseSlot.used=true;this.releaseQueued=(this.releaseQueued??0)+1;}
    if(finalMove){releaseSlot.finalUsed=true;this.finalMoveQueued=(this.finalMoveQueued??0)+1;}
    this.queued++;
    const gen=this.gen;
    const dispatch=async()=>{
      if(!this.ws || gen!==this.gen || (op!=='release'&&!this.current(gen)))throw Error('Browser disconnected');
      const id=++this.seq,ws=this.ws;
      return new Promise((resolve,reject)=>{
        const timer=this.cx.timer.after(10000,()=>{this.pending.delete(id);reject(Error('Browser request timed out'));});
        this.pending.set(id,{resolve,reject,timer});
        ws.write(JSON.stringify({id,op,args})).catch(()=>{const p=this.pending.get(id);if(p){p.timer.cancel();this.pending.delete(id);reject(Error('Browser disconnected'));}});
      });
    };
    const job=control?dispatch():this.queue.catch(()=>{}).then(dispatch),settled=job.finally(()=>{this.queued--;if(release)this.releaseQueued--;if(finalMove)this.finalMoveQueued--;this.flushMove();});
    if(!control)this.queue=settled;settled.catch(()=>{});return job;
  }
  action(op,args={},cx=this.cx) {
    const navigation=['navigate','step','reload'].includes(op);
    if(navigation){this.navigationIntent=(this.navigationIntent??0)+1;this.pageLoading=true;this.publishTitle();cx.notify();}
    this.send(op,args).then(()=>{if(navigation)this.history(cx);}).catch(()=>{if(this.current()){if(navigation)this.pageLoading=false;this.error='Browser action did not finish. Try again.';cx.notify();}});
  }
  loadState(message,cx=this.cx) {
    if(!Number.isSafeInteger(message.epoch)||message.epoch<(this.loadEpoch??0))return;
    if(message.loading&&message.epoch>(this.loadEpoch??0)){this.clearFrameCandidate();this.handoff.cancel();if(this.consumerFrames)this.layers=this.handoff.layers();}
    this.loadEpoch=message.epoch;this.pageLoading=message.loading===true;
    if(!message.loading&&typeof message.title==='string')this.documentTitle=cleanTitle(message.title);
    if(message.error)this.error=message.error;this.publishTitle();if(!this.pageLoading)this.readTitle(true);cx.notify();
  }
  readTitle(force=false){
    if(this.titleFlight||this.displayFlight||!this.ws||!this.current()||this.state!=='ready'||this.pageLoading||this.url==='about:blank'||(!force&&Date.now()<(this.titleAt??0)+1000))return;
    const gen=this.gen,ws=this.ws,epoch=this.loadEpoch??0,intent=this.navigationIntent??0;this.titleAt=Date.now();
    const flight=this.titleFlight={};
    this.send('title').then(result=>{if(this.current(gen)&&this.ws===ws&&!this.pageLoading&&intent===(this.navigationIntent??0)&&epoch===(this.loadEpoch??0)&&result.epoch===epoch){this.documentTitle=cleanTitle(result.title);this.publishTitle();}}).catch(()=>{}).finally(()=>{if(this.titleFlight===flight)this.titleFlight=null;});
  }
  publishTitle(){
    if(!this.current()||!this.ws||!this.titleToken)return;
    const pane=panes().find(p=>p.pane===this.pane&&p.mod==='custom-browser');if(!pane?.tab)return;
    const hostname=pageHostname(this.url);
    this.titleStore.update(this.pane,pane.tab,this.titleToken,{title:this.documentTitle,hostname,loading:this.starting||this.state!=='ready'||this.pageLoading||this.url==='about:blank'});
    this.bookmarkBridge.publish({pane:this.pane,tab:pane.tab,instance:this.titleToken,generation:this.pluginGeneration,url:this.url,title:this.documentTitle,ready:this.state==='ready'&&!this.starting});
    this.titleRenewAt=Date.now()+15000;
  }
  async navigateBookmark(command,cx=this.cx){
    if(!this.current())return false;
    const target=activePanelContext(),gen=this.gen,instance=this.titleToken,ws=this.ws,space=target.space?.id,tab=target.tab?.id;
    // Native links/reloads bypass toolbar intent; URL revisions also catch A-B-A.
    let id,expires;const intent=this.navigationIntent??0,epoch=this.loadEpoch??0,url=this.url,urlRevision=this.urlRevision??0;
    if(!this.bookmarkBridge.consume(command,{pane:this.pane,tab,space,generation:this.pluginGeneration,instance,active:target.pane?.pane===this.pane},(value,deadline)=>{id=value;expires=deadline;}))return false;
    try{
      const collection=await this.bookmarks.read();
      const live=activePanelContext();
      if(!this.current(gen)||this.ws!==ws||this.titleToken!==instance||live.pane?.pane!==this.pane||live.space?.id!==space||live.tab?.id!==tab||this.bookmarkBridge.now()>=expires)return false;
      if((this.navigationIntent??0)!==intent||(this.loadEpoch??0)!==epoch||this.url!==url||(this.urlRevision??0)!==urlRevision)return false;
      const bookmark=collection.bookmarks.find(row=>row.id===id);
      if(!bookmark){this.bookmarkError='Bookmark no longer exists. Refresh bookmarks.';cx.notify();return false;}
      this.go(bookmark.url,cx);return true;
    }catch{if(this.current(gen)){this.bookmarkError='Bookmark could not be opened. Refresh bookmarks and try again.';cx.notify();}return false;}
  }
  loadBookmarks(cx=this.cx,force=false){
    if(checking()||this.bookmarks.reading||!this.current()||!force&&this.bookmarkStamp===this.bookmarks.stamp())return;
    this.bookmarkStamp=this.bookmarks.stamp();
    cx.spawn(async cx=>{await cx.sleep(0);try{await this.bookmarks.read();}catch{}finally{cx.notify();}});
  }
  async toggleBookmark(opening,item,cx=this.cx){
    if(!this.current(opening.gen)||opening.pane!==this.pane||opening.url!==this.url||opening.epoch!==(this.loadEpoch??0)||this.pageLoading||!bookmarkUrl(this.url)||!this.bookmarks.collection)return false;
    const existing=this.bookmarks.collection.bookmarks.find(row=>row.url===bookmarkUrl(opening.url));
    if((existing?.id??null)!==(item.bookmarkId??null))return false;
    try{await this.bookmarks.mutate(existing?{op:'delete',id:existing.id}:{op:'add',url:opening.url,title:this.documentTitle||pageHostname(opening.url),folderId:null});this.bookmarkError=null;cx.notify();return true;}
    catch{if(this.current()){this.bookmarkError='Bookmark change did not finish. Reopen the menu to refresh before trying again.';cx.notify();}return false;}
  }
  publishFps(){
    if(!this.current()||!this.preferences.showFps()){this.fpsStore.remove(this.pane,this.titleToken);this.fpsLabel=null;this.fpsAt=0;return;}
    this.fps.setSource?.(this.state==='ready'&&!!this.ws&&this.url!=='about:blank');
    const presentation=typeof this.fps.displayText==='function'&&typeof this.fps.displayLabel==='function'?{text:this.fps.displayText(),label:this.fps.displayLabel()}:null;
    // Older policy models keep their explicitly labelled publication fallback.
    const rate=presentation?(this.fps.deliveryValue?.()??null):this.state==='ready'?this.fps.value():0,label=JSON.stringify(presentation??rate.toFixed(1)),now=Date.now();
    if(label===this.fpsLabel&&now<(this.fpsAt??0)+1000)return;
    const pane=panes().find(p=>p.pane===this.pane&&p.mod==='custom-browser');if(!pane?.tab||!this.titleToken)return;
    this.fpsStore.update(this.pane,pane.tab,this.titleToken,this.pluginGeneration,rate,presentation);this.fpsLabel=label;this.fpsAt=now;
  }
  lineContext(){return {scope:()=>String(this.gen),shown:()=>!this.closed&&win()?.visible!==false,closed:()=>this.closed};}
  async pump(cx,ws,gen) {
    try {
      while(this.current(gen)&&this.ws===ws){
        const message=JSON.parse(await ws.read());
        if(!this.current(gen))break;
        if(message.id){const p=this.pending.get(message.id);if(p){this.pending.delete(message.id);p.timer.cancel();message.error?p.reject(Object.assign(Error(message.error),message.failure?{browserFailure:failure(message.failure.code,message.failure.step,message.failure)}:{})):p.resolve(message.result);}continue;}
        if(message.event==='frame'){this.received=message.received;this.present(message.frame,cx,gen);}
        else if(message.event==='url'){this.setUrl(message.url);this.history(cx);cx.notify();}
        else if(message.event==='retired'){
          this.state='gone';
          if(message.privacy){
            this.clearFrameCandidate?.();this.handoff?.clear();this.consumerFrames=false;this.preloadReady=false;
            this.frame=null;this.layers=[];this.url='about:blank';this.address.set_value('');
          }
          break;
        }
        else if(message.event==='targets'){this.iframeCount=message.iframes;}
        else if(message.event==='cursor')this.updateCursor(message);
        else if(message.event==='loading')this.loadState(message,cx);
        else if(message.event==='title')this.readTitle(true);
        else if(message.event==='notice'){this.frameNotice=message.text;cx.notify();}
      }
    } catch { if(this.current(gen)){this.state='gone';this.error='The browser closed. Submit an address to reopen.';} }
    finally {if(this.ws===ws){await this.disconnect();cx.notify();}}
  }
  async disconnect() {
    pluginEvent('browser.close',{owner:this});
    this.bookmarkBridge.drop(this.pane,this.titleToken);
    this.titleStore.remove(this.pane,this.titleToken);this.fpsStore.remove(this.pane,this.titleToken);this.fpsAt=0;this.fpsLabel=null;
    this.clearFrameCandidate();this.handoff.cancel();if(this.consumerFrames)this.layers=this.handoff.layers();
    const ws=this.ws,connecting=this.connecting;this.ws=null;this.connecting=null;this.pageLoading=false;
    this.wheelTimer?.cancel();this.wheelTimer=null;this.wheelPending=null;this.wheelFlight=null;
    this.moveDemand=null;this.pressed=null;this.pressReleaseToken=null;this.pointerInside=false;
    this.frameAck=null;this.ackRetry?.cancel();this.ackRetry=null;
    for(const p of this.pending.values()){p.timer.cancel();p.reject(Error('Browser disconnected'));}this.pending.clear();
    // Clear old queues before yielding: a slow socket close must not erase a
    // newer Retry's pending operations or leave its startup latch stuck.
    if(connecting&&connecting!==ws)await connecting.close().catch(()=>{});
    if(ws)await ws.close().catch(()=>{});
  }
  present(frame,cx,gen=this.gen) {
    if(!this.current(gen)||frame.retention===1&&this.handoff.obsolete(frame))return;
    if(this.fps.add(frame.path)){
      const matching=!(this.viewportGeneration>0&&(frame.retention===1?frame.viewport?.generation!==this.viewportGeneration:frame.viewport?.generation!==undefined&&frame.viewport.generation!==this.viewportGeneration));
      if(frame.retention===1&&matching&&!this.preloadDisabled&&(this.consumerFrames||!this.layers?.length)){
        // Never reinterpret an unconfirmed legacy stack as a decoded current.
        // An already-live legacy consumer stays conservative until view reopen.
        if(!this.consumerFrames&&this.frameViews){for(const view of this.frameViews)view.release?.();this.frameViews=null;this.layerPaths=[];}
        this.consumerFrames=true;
        this.handoff.offer(frame);if(!this.frame)this.frame=frame;this.syncHandoff();
      }else if(matching){
        this.legacyFrame(frame);
      }
      cx.notify();
    }
    if(this.frameAck?.path!==frame.path||this.frameAck?.gen!==gen||this.frameAck?.ws!==this.ws)this.frameAck={path:frame.path,gen,ws:this.ws};
    this.flushFrameAck();
  }
  legacyFrame(frame){
    this.clearFrameCandidate();this.handoff.clear();this.consumerFrames=false;this.preloadReady=false;
    this.frame=frame;this.layers=frame.layers??[frame];this.frameNotice=null;
    if(!this.frameViews&&this.cx.new){this.frameViews=Array.from({length:3},()=>this.cx.new(FrameLayer,{path:null}));this.layerPaths=[];}
    for(const [index,layer]of this.layers.entries()){const slot=layer.slot??index;if(this.frameViews?.[slot]&&this.layerPaths[slot]!==layer.path){this.layerPaths[slot]=layer.path;this.frameViews[slot].set_props({path:layer.path});}}
  }
  clearFrameCandidate(){this.frameGate?.timer.cancel();this.frameGate=null;for(const c of this.frameCandidates.values()){c.timer.cancel();c.probeTimer?.cancel();}this.frameCandidates.clear();}
  syncHandoff(){
    for(const [serial,c]of this.frameCandidates)if(c.expired)this.handoff.expire(c.frame.path,serial);
    for(const [serial,c]of this.frameCandidates)if(!this.handoff.pending.includes(c.frame)){c.timer.cancel();c.probeTimer?.cancel();this.frameCandidates.delete(serial);}
    for(const frame of this.handoff.pending)if(!this.frameCandidates.has(frame.serial)){
      const c={frame,key:`${this.handoffToken}:${frame.serial}`,gen:this.gen,ws:this.ws,started:Date.now()};this.frameCandidates.set(frame.serial,c);
      // Avoid shipping an unnecessary zero-height callback over the native JS
      // bridge. Delay subscription, never readiness: only real geometry promotes.
      c.probeTimer=this.cx.timer.after(33,()=>{if(this.frameCandidates.get(frame.serial)===c&&this.current(c.gen)&&this.ws===c.ws){c.observing=true;this.cx.notify();}});
      c.timer=this.cx.timer.after(1000,()=>{
        if(this.frameCandidates.get(frame.serial)!==c||!this.current(c.gen)||this.ws!==c.ws)return;
        if(!this.handoff.current){const fallback=this.handoff.latest??this.handoff.pending.at(-1)??frame;this.preloadDisabled=true;this.legacyFrame({...fallback,layers:(fallback.layers??[fallback]).slice(-2)});this.cx.notify();return;}
        c.expired=true;this.frameNotice='A browser image is taking longer to load. Reload if it does not recover.';
        this.handoff.expire(frame.path,frame.serial);this.syncHandoff();this.cx.notify();
      });
    }
    this.layers=this.handoff.layers();
    const current=this.handoff.current;if(current)this.frame=current;
    if(this.handoff.applying&&this.frameGate?.frame!==current){
      this.frameGate?.timer.cancel();const gate=this.frameGate={frame:current,gen:this.gen,ws:this.ws};
      gate.timer=this.cx.timer.after(1000,()=>this.frameApplied(gate));
    }
  }
  framePrepared(c){
    if(this.frameCandidates.get(c.frame.serial)!==c||!this.current(c.gen)||this.ws!==c.ws)return;
    if(this.viewportGeneration>0&&c.frame.viewport?.generation!==this.viewportGeneration){this.handoff.discard(c.frame.path,c.frame.serial);this.syncHandoff();this.cx.notify();return;}
    const frame=this.handoff.prepared(c.frame.path,c.frame.serial);if(!frame)return;
    c.ready=true;c.expired=false;c.timer.cancel();this.preloadReady=true;this.frameNotice=null;this.syncHandoff();this.cx.notify();return frame;
  }
  frameApplied(gate){
    if(this.frameGate!==gate||!this.current(gate.gen)||this.ws!==gate.ws)return;
    gate.timer.cancel();this.frameGate=null;this.handoff.applied(gate.frame.path,gate.frame.serial);this.syncHandoff();this.cx.notify();
  }
  frameElements(){
    const layers=(this.layers??[this.frame]).filter(Boolean).filter((f,i,all)=>f.path!==all[i+1]?.path);
    const elements=layers.map((f,i)=>{
      if(!this.consumerFrames&&this.frameViews?.[f.slot??i])return div().id(this.frameIdentity(f,i)).absolute().inset_0().size_full().child(this.frameViews[f.slot??i]);
      const c=f.preload?this.frameCandidates.get(f.serial):null;
      if(!c){
        const node=image(f.path).id(this.frameIdentity(f,i)).absolute().inset_0().size_full(),gate=this.frameGate;
        // Layout admission paces ready promotions across native snapshots, not
        // timer ticks. This is deliberately NOT a presentation or delivery-rate signal.
        return gate?.frame===f?div().id(`browser-visible-${f.serial}`).absolute().inset_0().size_full().child(node).on_size_change(size=>{if(size.width>0&&size.height>0)this.frameApplied(gate);}):node;
      }
      // Image itself ignores size observers in this host. Its intrinsic Div is
      // zero-height until decode; self-start prevents stretch faking readiness.
      const probe=div().id(c.key).absolute().top(0).left(0).w(16).h_auto().self_start().flex_none().opacity(.001)
        .child(image(f.path).id(`browser-preload-${f.slot}`).w(16).h_auto().self_start().flex_none());
      return c.observing?probe.on_size_change(size=>{this.probeSize={...size,ratio:f.height/f.width};if(size.width>0&&size.height>0&&Math.abs(size.height/size.width-f.height/f.width)<.03)this.framePrepared(c);}):probe;
    });
    const current=this.consumerFrames?this.handoff.current:this.frame;
    // The returned current-image description is the post-coalescing handoff to
    // the view, NOT presentation. Never count retained/preload layers or a
    // promotion overwritten before this snapshot was requested by the host.
    if(this.current()&&this.state==='ready'&&this.ws&&win()?.visible!==false&&current&&
      !(this.viewportGeneration>0&&current.viewport?.generation!==undefined&&current.viewport.generation!==this.viewportGeneration)&&
      layers.some(f=>!f.preload&&f.path===current.path))this.fps.deliver?.(current.path);
    return elements;
  }
  flushFrameAck() {
    const ack=this.frameAck;
    if(!ack||this.ackFlight||this.ackRetry||!this.current(ack.gen)||this.ws!==ack.ws)return;
    this.ackFlight=ack;
    this.send('frameAck',{path:ack.path,...(this.consumerFrames?{keep:this.handoff.keep(ack.path),ready:this.preloadReady?1:0}:{})}).then(()=>{
      if(this.frameAck===ack)this.frameAck=null;
    },()=>{
      // Only this idempotent, exact-frame acknowledgement retries, never user actions.
      if(this.frameAck===ack&&this.current(ack.gen)&&this.ws===ack.ws)
        this.ackRetry=this.cx.timer.after(250,()=>{this.ackRetry=null;this.flushFrameAck();});
    }).finally(()=>{
      if(this.ackFlight===ack)this.ackFlight=null;
      if(this.frameAck&&this.frameAck!==ack)this.flushFrameAck();
    });
  }
  setUrl(url) {if(this.url!==url){this.fps.reset(Date.now(),this.frame?.path);this.urlRevision=(this.urlRevision??0)+1;}this.url=url||'about:blank';if(this.url==='about:blank')this.documentTitle='';this.address.set_value(this.url==='about:blank'?'':this.url);}
  go(text,cx) {
    const url=toUrl(text,pluginSetting(pluginById('browser'),'searchEngine'));if(!url){this.error='Only HTTP and HTTPS addresses are supported.';cx.notify();return;}
    this.error=null;this.bookmarkError=null;this.fps.reset(Date.now(),this.frame?.path);this.handle.focus();
    if(this.state!=='ready'){this.url=url;return this.start(cx);}
    this.action('navigate',{url},cx);
  }
  history(cx) {this.send('history').then(h=>{this.nav={back:h.currentIndex>0,forward:h.currentIndex<h.entries.length-1};cx.notify();}).catch(()=>{});}
  size() {return this.pageSize ?? null;}
  scale() {return settings()?.zoom > 0 ? settings().zoom : 1;}
  box() {return fit(this.size(),this.frame);}
  async syncDisplay(resize=true){
    if(this.displayFlight||!this.ws||!this.current())return;
    let bounds;try{const b=globalThis.window.bounds();bounds={x:b.x,y:b.y,width:b.width,height:b.height};}catch{return;}
    const key=JSON.stringify(bounds);if(key===this.displayKey)return;
    const gen=this.gen,ws=this.ws,flight={};this.displayFlight=flight;
    try{const info=await this.send('display',{bounds});if(this.current(gen)&&this.ws===ws){this.displayKey=key;this.monitorInfo=info;if(resize)await this.resize();}}
    catch{}finally{if(this.displayFlight===flight)this.displayFlight=null;}
  }
  async resize() {
    const size=this.size();if(!size||!this.ws)return;
    const width=Math.max(1,Math.min(4096,size.width)),height=Math.max(1,Math.min(4096,size.height));
    const key=`${this.gen}:${width}:${height}:${this.display.zoom}:${this.display.quality}:${JSON.stringify(this.monitorInfo??null)}`;if(key===this.sized)return;this.sized=key;
    this.flushWheel(true);
    // Finish the accepted gesture in FIFO order before changing its geometry.
    if(this.pressed)await this.release(this.pressed,{});else if(this.releaseFlight)await this.releaseFlight;
    if(key!==this.sized||!this.current())return;
    const generation=(this.viewportGeneration??0)+1;this.viewportGeneration=generation;
    this.clearFrameCandidate();this.handoff.cancel();if(this.consumerFrames)this.layers=this.handoff.layers();
    try{this.capture=await this.send('resize',{width,height,generation,zoom:this.display.zoom,quality:this.display.quality});}catch{this.sized=null;}
  }
  changeDisplay(patch,cx=this.cx,pane=this.pane,gen=this.gen) {
    if(pane!==this.pane||!this.current(gen)||this.state!=='ready')return;
    if(this.pressed)this.release(this.pressed,{});
    const choice={...this.display,...patch};if(!ZOOMS.includes(choice.zoom)||!QUALITY.includes(choice.quality))return;
    this.display=choice;this.preferences.set(pane,this.display,Object.hasOwn(patch,'quality'));
    this.resize();cx.notify();
  }
  openExternal(cx,url=this.url,pane=this.pane,gen=this.gen){
    if(!this.current(gen)||pane!==this.pane||url!==this.url)return false;
    const valid=externalUrl(url);if(!valid)return false;cx.open_url(valid);return true;
  }
  displayMenu(t) {
    const pane=this.pane,gen=this.gen,step=(by,cx)=>{const at=ZOOMS.indexOf(this.display.zoom),zoom=ZOOMS[at+by];if(zoom){this.changeDisplay({zoom},cx,pane,gen);this.menuFocus.focus();}};
    const controls=[{heading:'Zoom',render:()=>zoomRow(t,{id:'browser-zoom',minusIcon:'mods/custom-browser/minus.svg',plusIcon:'mods/custom-workspace-chrome/plus.svg',value:`${Math.round(this.display.zoom*100)}%`,minus:this.state==='ready'&&this.display.zoom>ZOOMS[0],plus:this.state==='ready'&&this.display.zoom<ZOOMS.at(-1),onMinus:cx=>step(-1,cx),onPlus:cx=>step(1,cx)})}];
    const saved=this.bookmarks.collection?.bookmarks.find(row=>row.url===bookmarkUrl(this.url));
    const rows=[{id:'bookmark',rowId:'browser-bookmark',icon:`mods/custom-workspace-chrome/star${saved?'-filled':''}.svg`,label:saved?'Remove bookmark':'Add bookmark',bookmarkId:saved?.id??null,available:Boolean(this.bookmarks.collection&&!this.bookmarks.busy&&!this.bookmarks.uncertain&&bookmarkUrl(this.url)&&!this.pageLoading)},
      ...QUALITY.map((quality,index)=>({id:quality,rowId:`browser-quality-${quality}`,heading:index===0?'Quality':null,label:quality[0].toUpperCase()+quality.slice(1),selected:this.display.quality===quality,checked:true,
      available:this.state==='ready'})),
      {id:'show-fps',rowId:'browser-show-fps',heading:'Other',label:'Show FPS',checked:true,selected:this.preferences.showFps()},
      {id:'external',rowId:'browser-open-external',label:'Open in system browser',available:Boolean(externalUrl(this.url))}];
    return optionsPopover(t,{id:'browser-options',triggerId:'browser-more',label:'Browser options',focus:this.menuFocus,triggerFocus:this.menuTriggerFocus,state:this,
      key:`${pane}:${gen}`,currentKey:()=>`${this.pane}:${this.gen}`,canOpen:()=>this.current(gen),capture:()=>{this.menuFocus.focus();this.loadBookmarks(this.cx,true);return {url:this.url,pane,gen,epoch:this.loadEpoch??0};},rows,controls,zoom:this.scale(),
      onChoose:(item,cx,opening)=>{if(item.id==='bookmark')cx.spawn(async task=>{await task.sleep(0);await this.toggleBookmark(opening,item,task);});else if(item.id==='external')this.openExternal(cx,opening.url,pane,gen);else if(item.id==='show-fps'){this.preferences.setShowFps(!item.selected);this.fpsLabel=null;this.publishFps();cx.notify();}else this.changeDisplay({quality:item.id},cx,pane,gen);},
      menuHeight:menuFootprint(rows.length+controls.length,{headings:3,gaps:rows.length+controls.length+3})+dividerHeight(true),
      renderContent:o=>optionsMenu(t,{...o,primaryRows:1,separator:divider(t,{id:'browser-bookmark-separator',compact:true,inset:8}),onKeyDown:(e,cx)=>this.menuKey(e,cx,o,step,rows)})
        .key_context('CustomBrowserDisplay').on_action('custom-browser.options.choose',(_e,cx)=>o.onKeyDown({key:'enter'},cx))
    });
  }
  menuKey(e,cx,o,step,rows) {
    if(['left','-','right','+','='].includes(e.key)){cx.stop_propagation();step(['left','-'].includes(e.key)?-1:1,cx);}
    else if(['home','end'].includes(e.key)){cx.stop_propagation();this.options.at=e.key==='home'?0:rows.length-1;this.options.keyboard=true;cx.notify();}
    else o.onKeyDown(e,cx);
  }
  inputReady() {return this.state==='ready'&&!(this.viewportGeneration>0&&this.frame?.viewport?.generation!==this.viewportGeneration);}
  updateCursor(result) {
    if(result?.cursor&&(result.generation===undefined||result.generation===this.viewportGeneration)&&this.cursor!==result.cursor){this.cursor=result.cursor;this.cx.notify();}
  }
  mouse(type,e,extra={}) {
    const outside=type==='mouseMoved'&&e.offContent,at=outside?{x:-1,y:-1}:toPage(e.local_position,this.box());
    if(!at||this.state!=='ready'||(!outside&&!this.inputReady()))return Promise.resolve();
    const m=e.modifiers??{},modifiers=(m.alt?1:0)|(m.control?2:0)|(m.platform?4:0)|(m.shift?8:0);
    if(type==='mouseWheel'){this.wheel({type,...at,modifiers,...extra});return Promise.resolve();}
    return this.send('mouse',{type,...at,modifiers,...extra}).then(result=>this.updateCursor(result)).catch(()=>{});
  }
  wheel(args){
    const scope={gen:this.gen,viewport:this.viewportGeneration,ws:this.ws},pending=this.wheelPending;
    const reverse=(a,b)=>a&&b&&Math.sign(a)!==Math.sign(b);
    if(pending&&(pending.gen!==scope.gen||pending.viewport!==scope.viewport||pending.ws!==scope.ws||pending.args.modifiers!==args.modifiers||Math.abs(pending.args.x-args.x)>1||Math.abs(pending.args.y-args.y)>1||reverse(pending.args.deltaX,args.deltaX)||reverse(pending.args.deltaY,args.deltaY)))this.flushWheel(true);
    const sum=(a,b)=>Math.max(-16384,Math.min(16384,(a??0)+(b??0)));
    const previous=this.wheelPending?.args;
    this.wheelPending={...scope,args:{...args,deltaX:sum(previous?.deltaX,args.deltaX),deltaY:sum(previous?.deltaY,args.deltaY)}};
    this.scheduleWheel();
  }
  scheduleWheel(){
    if(this.wheelTimer||this.wheelFlight||!this.wheelPending)return;
    this.wheelTimer=this.cx.timer.after(8,()=>{this.wheelTimer=null;this.flushWheel();});
  }
  flushWheel(force=false,reserve=0){
    if(!this.wheelPending||this.wheelFlight&&!force)return;
    this.wheelTimer?.cancel();this.wheelTimer=null;
    const pending=this.wheelPending;this.wheelPending=null;
    if(!this.current(pending.gen)||this.ws!==pending.ws||this.viewportGeneration!==pending.viewport||this.queued>=32-reserve)return;
    const flight={};this.wheelFlight=flight;
    this.send('mouse',pending.args).catch(()=>{}).finally(()=>{if(this.wheelFlight===flight){this.wheelFlight=null;this.scheduleWheel();}});
  }
  dragPoint(e,token=this.pressReleaseToken) {
    const point=token?.origin&&e.position?{x:e.position.x-token.origin.x,y:e.position.y-token.origin.y}:e.local_position;
    return toPage(point,token?.box,true);
  }
  gestureCurrent(token) {
    return token&&this.current(token.gen)&&this.ws===token.ws&&this.viewportGeneration===token.viewport&&this.inputReady();
  }
  moveCurrent(move) {
    return this.current(move.gen)&&this.ws===move.ws&&this.viewportGeneration===move.viewport&&this.inputReady()&&
      (move.token?this.gestureCurrent(move.token)&&this.pressReleaseToken===move.token&&!move.token.used&&this.pressed===move.args.button:!this.pressed);
  }
  move(e) {
    // The host omits pressed_button (rather than setting null) when none is
    // held. A re-entry after an unobserved up must finish, not resume, the drag.
    if(this.pressed&&e.pressed_button!==this.pressed)this.release(this.pressed,e);
    const inside=Boolean(toPage(e.local_position,this.box())),token=this.pressed?this.pressReleaseToken:null;
    if(!token&&!inside&&!this.pointerInside)return;
    this.pointerInside=inside;
    const at=token?this.dragPoint(e,token):inside?toPage(e.local_position,this.box()):{x:-1,y:-1};
    if(!at)return;
    const m=e.modifiers??{},modifiers=(m.alt?1:0)|(m.control?2:0)|(m.platform?4:0)|(m.shift?8:0),button=this.pressed??'none';
    // Freeze CSS coordinates at receipt. A newer capture's raster/fit must not
    // remap an old pending point, especially during a scrollbar-thumb drag.
    this.moveDemand={args:{type:'mouseMoved',...at,modifiers,button,buttons:button==='left'?1:button==='right'?2:0},token,gen:this.gen,ws:this.ws,viewport:this.viewportGeneration};
    this.flushMove();
  }
  flushMove() {
    if(!this.moveDemand)return;
    if(!this.moveCurrent(this.moveDemand)){this.moveDemand=null;return;}
    // Keep the latest point while admission is full; queue settlement wakes
    // this once capacity exists, without replay or a busy retry timer.
    if(this.moving||this.queued>=32)return;
    const move=this.moveDemand;this.moveDemand=null;this.moving=true;
    this.send('mouse',move.args).then(result=>{if(this.moveCurrent(move))this.updateCursor(result);}).catch(()=>{}).finally(()=>{this.moving=false;this.flushMove();});
  }
  press(button,e) {
    if(!this.inputReady()||this.pressed||this.queued>=32||!toPage(e.local_position,this.box()))return;
    this.moveDemand=null;this.handle.focus();this.pressed=button;
    this.pressReleaseToken={used:false,gen:this.gen,ws:this.ws,viewport:this.viewportGeneration,box:{...this.box()},origin:e.bounds?{x:e.bounds.x,y:e.bounds.y}:null};this.pressCount=e.click_count||1;
    this.mouse('mousePressed',e,{button,buttons:button==='left'?1:2,clickCount:this.pressCount});
  }
  release(button,e) {
    if(this.pressed!==button)return this.releaseFlight??Promise.resolve();
    const token=this.pressReleaseToken,move=this.moveDemand;
    // Seal the final retained point synchronously into FIFO, even behind a
    // held move/full ordinary queue. Its completion cannot restart old motion.
    if(move?.token===token&&this.moveCurrent(move))this.send('mouse',move.args,token).catch(()=>{});
    this.moveDemand=null;
    const at=this.gestureCurrent(token)?this.dragPoint(e,token):null;
    // One single-use reservation per admitted gesture, still in input FIFO: never overtake its press,
    // reject it at saturation, or remap it through a replacement viewport.
    const m=e.modifiers??{},modifiers=(m.alt?1:0)|(m.control?2:0)|(m.platform?4:0)|(m.shift?8:0);
    const job=this.send('mouse',{type:'mouseReleased',...(at??{x:-1,y:-1}),button,buttons:0,clickCount:this.pressCount||1,modifiers},token);
    this.pressed=null;this.pressReleaseToken=null;
    const flight=job.catch(()=>{if(this.current()){this.error='Pointer release did not finish. Reopen this Browser tab to reset input.';this.cx.notify();}}).finally(()=>{if(this.releaseFlight===flight)this.releaseFlight=null;});
    this.releaseFlight=flight;return flight;
  }
  key(e,cx) {
    const k=keyToCdp(e,this.mac);if(!k||this.state!=='ready')return;cx.stop_propagation();
    if(k.paste){const text=cx.read_from_clipboard();if(text)this.action('paste',{text});}
    else if(k.copy||k.cut){
      const gen=this.gen,ws=this.ws;
      this.send('copy').then(r=>{
        if(!this.current(gen)||this.ws!==ws||!r.text)return;
        cx.write_to_clipboard(r.text); // A failed clipboard write must never remove text.
        if(k.cut)this.action('cut',{text:r.text}); // The worker rechecks the selected range atomically.
      }).catch(()=>{});
    }
    else for(const event of k.send)this.action('key',event);
  }
  async close() {
    if(this.closed)return;this.closed=true;
    this.startDeadline?.timer.cancel();this.startDeadline=null;
    if(this.ws)await this.send('release').catch(()=>{});
    this.gen++;await this.disconnect();
  }
  frameIdentity(frame,index) {return `browser-image-${frame.slot??index}`;}
  render(cx=this.cx) {
    if(this.options)this.loadBookmarks(cx);
    const t=theme(),enabled=pluginIsEnabled('browser')&&shared('custom.browser.generation')===this.pluginGeneration,ready=enabled&&this.state==='ready',box=this.box();
    const tool=(id,icon,label,op,args={},available=true)=>iconButton(t,{id,icon:`mods/custom-browser/${icon}.svg`,label,enabled:true,available:ready&&available,onClick:()=>this.action(op,args)});
    const message=!enabled?'Enable Browser in Settings → Plugins.':this.reviewError??this.error??this.bookmarkError??this.frameNotice??(this.state==='gone'?'The browser closed. Submit an address to reopen.':null);
    return v_flex().id('browser-root').size_full().min_w(0).min_h(0).bg(t.background).text_color(t.foreground)
      .on_size_change((size)=>{this.root=size;})
      .child(h_flex().id('browser-address-bar').flex_none().h(BAR).px(6).gap(2).items_center().bg(t.surface??t.background).border_b_1().border_color(t.border)
        .child(tool('browser-back','back','Back','step',{by:-1},this.nav.back))
        .child(tool('browser-forward','forward','Forward','step',{by:1},this.nav.forward))
        .child(tool('browser-reload','reload','Reload','reload'))
        .child(h_flex().flex_1().min_w(0).h(24).mx(4).px(8).items_center().rounded(4).bg(t.background).border_1().border_color(t.border)
          .child(Input.new(this.address).id('browser-address').flex_1().h_full().text_size(12.5).accessibility_label('Browser address')))
        .child(this.displayMenu(t)))
      .when(Boolean(this.reviewActive),el=>el.child(button(t,'lavish-full-editor','Show full Lavish editor',(_e,cx)=>{this.reviewFullEditor=true;pluginEvent('browser.tick',{owner:this,cx});cx.notify();}).flex_none()))
      .child(div().id('browser-page').relative().flex_1().min_h(0).bg(t.background).overflow_hidden().track_focus(this.handle)
        .on_size_change((size,cx)=>{this.pageSize=size;this.resize();cx.notify();})
        .on_mouse_down('left',e=>this.press('left',e)).on_mouse_down('right',e=>this.press('right',e))
        .on_window_mouse_up('left',e=>this.release('left',e))
        .on_window_mouse_up('right',e=>this.release('right',e))
        .on_window_mouse_move(e=>this.move(e))
        .when(this.cursor==='pointer',el=>el.cursor_pointer()).when(this.cursor==='text',el=>el.cursor_text()).when(this.cursor==='crosshair',el=>el.cursor_crosshair())
        .when(this.cursor==='not-allowed',el=>el.cursor_not_allowed()).when(this.cursor==='grab',el=>el.cursor_grab()).when(this.cursor==='grabbing',el=>el.cursor_grabbing())
        .on_scroll_wheel(e=>this.mouse('mouseWheel',e,{deltaX:-e.delta.x,deltaY:-e.delta.y}))
        .on_key_down((e,cx)=>this.key(e,cx))
        .child(enabled&&box?div().id('browser-frame-stack').relative().w(box.width/this.scale()).h(box.height/this.scale())
          .children(this.frameElements())
          :message?panelMessage(t,'browser-message',{text:message}):div())
        .when(syncLoadingLine(this,enabled&&(this.starting||this.state==='starting'||this.pageLoading),cx,this.lineContext()),el=>el.child(loadingLine(this,t,cx,{...this.lineContext(),id:'browser-loading-track',pulseId:'browser-loading-line',label:'Loading Browser'})))
        .when(Boolean(enabled&&this.startFailure),el=>{const gen=this.gen;return el.child(v_flex().absolute().bottom(8).left(8).right(8).gap(4).bg(t.surface??t.background).p(8).rounded(4)
          .child(div().text_size(11).child(this.startFailure.diagnostic))
          .child(h_flex().flex_wrap().gap(8).items_center()
            .child(button(t,'browser-error-retry','Retry',(_e,cx)=>this.retry(cx,gen)))
            .child(button(t,'browser-error-copy','Copy diagnostic',(_e,cx)=>this.copyDiagnostic(cx,gen)))
            .when(Boolean(externalUrl(this.url)),row=>row.child(button(t,'browser-error-external','Open in system browser',(_e,cx)=>this.openExternal(cx))))));})
        .when(Boolean(enabled&&this.error&&!this.startFailure&&externalUrl(this.url)),el=>el.child(button(t,'browser-error-external','Open in system browser',(_e,cx)=>this.openExternal(cx)).absolute().bottom(8).right(8)))
        .when(Boolean(enabled&&box&&message),el=>el.child(div().absolute().top(4).left(8).right(8).bg(t.surface??t.background).child(panelMessage(t,'browser-notice',{text:message})))));
  }
}

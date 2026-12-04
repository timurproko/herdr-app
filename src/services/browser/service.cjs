const fs = require('node:fs/promises');
const path = require('node:path');
const { randomBytes, timingSafeEqual, createHash } = require('node:crypto');
const { spawn } = require('node:child_process');
const { WebSocketServer, WebSocket } = require('../private-actions/vendor/ws');
const { Frames, directory, recoverFrames, jpegSize } = require('./frames.cjs');
const { FRAME_INTERVAL_MS, FRAME_FORMAT='svg', FRAME_DIAGNOSTICS=false, LEGACY_FRAME_INTERVAL_MS=50 } = require('./config.cjs');
const {performance}=require('node:perf_hooks');
const {capturePlan,displayScale}=require('./capture.cjs');
const {monitor}=require('./monitor.cjs');
const {LavishAdapter,route:lavishRoute}=require('../lavish/adapter.cjs');
const previews=require('../previews/previews.cjs');
const profiles=require('./profile.cjs');
const ownership=require('./ownership.cjs');
const {boot}=require('./launch.cjs');
// Captured once, before a deployment can replace files beneath a live worker.
const BROWSER_REVISION=createHash('sha256').update(Buffer.concat(['service.cjs','browser.cjs','profile.cjs','ownership.cjs','launch.cjs','failure.mjs','transport.cjs','capture.cjs','frames.cjs','config.cjs','monitor.cjs'].map(file=>require('node:fs').readFileSync(path.join(__dirname,file))))).digest('hex');
// Bump with incompatible resize/quality/event/operation contracts; negotiate before acquire.
const BROWSER_PROTOCOL = 3;
const LEASE_MS = 45000;
const id = () => randomBytes(16).toString('hex');
const delay = ms => new Promise(resolve => setTimeout(resolve,ms));
const motionCapture=plan=>{const scale=.75;return {format:'jpeg',quality:80,maxWidth:Math.max(1,Math.round(plan.maxWidth*scale)),maxHeight:Math.max(1,Math.round(plan.maxHeight*scale))};};
const validPane = value => typeof value === 'string' && value.length > 0 && value.length <= 256 && !/[\x00-\x20]/.test(value);
function pageURL(value) {
  if (value === 'about:blank') return value;
  if (typeof value !== 'string' || value.length > 8192) throw Error('Unsupported address');
  const url = new URL(value);
  if (!['http:','https:'].includes(url.protocol) || url.username || url.password) throw Error('Only HTTP and HTTPS addresses are supported');
  return url.href;
}
function browserArgs(profile,scale=2,keep=true) {
  if(!Number.isFinite(scale)||scale<1||scale>4)throw Error('Invalid capture display scale');
  return ['--headless=new',`--force-device-scale-factor=${scale}`,'--remote-debugging-pipe',`--user-data-dir=${profile}`,...(keep?['--restore-last-session']:[]),'--disk-cache-size=134217728','--media-cache-size=33554432','--no-first-run','--no-default-browser-check','--disable-extensions','--disable-background-networking','--disable-component-update','about:blank'];
}
async function restoreSession(cdp) {
  // Retain one inert window so closing restored pages does not end the session.
  const {targetInfos=[]}=await cdp.send('Target.getTargets');
  const blank=targetInfos.find(t=>t.type==='page'&&t.url==='about:blank');
  const sentinel=blank?.targetId??(await cdp.send('Target.createTarget',{url:'about:blank'})).targetId;
  for(const target of targetInfos)if(target.type==='page'&&target.targetId!==sentinel)await cdp.send('Target.closeTarget',{targetId:target.targetId});
}
const same = (a,b) => typeof a === 'string' && typeof b === 'string' && a.length === b.length && timingSafeEqual(Buffer.from(a),Buffer.from(b));
async function read(file) { try { return JSON.parse(await fs.readFile(file,'utf8')); } catch { return null; } }
async function publish(file,data) { const temp = `${file}.${id()}.tmp`; await fs.writeFile(temp,JSON.stringify(data),{mode:0o600,flag:'wx'}); await fs.rename(temp,file); }

class BrowserService {
  constructor(home, cdp, options = {}) {
    this.home = home; this.cdp = cdp; this.tabs = new Map(); this.sockets = new Set(); this.capability = randomBytes(32).toString('hex');
    this.lastSync = Date.now(); this.created = Date.now(); this.stopping = false; this.options = options;this.previews=options.previews??previews;
    cdp.on('event', message => this.event(message));
    cdp.on('closed', () => this.stop());
  }
  async listen() {
    this.server = new WebSocketServer({host:'127.0.0.1',port:0,maxPayload:128*1024,perMessageDeflate:false,
      verifyClient: info => !info.origin && !info.req.headers.origin && this.sockets.size < 16 });
    await new Promise((resolve,reject) => { this.server.once('listening',resolve); this.server.once('error',reject); });
    this.server.on('connection', socket => this.connection(socket));
    this.timer = setInterval(() => {
      const now = Date.now();
      for(const tab of this.tabs.values())if(tab.reviewLease&&!tab.reviewKeepFlight&&now>(tab.reviewKeepAt??0)){
        tab.reviewKeepAt=now+15000;tab.reviewKeepFlight=this.previews.heartbeat(this.home,tab.reviewLease).catch(()=>{}).finally(()=>{tab.reviewKeepFlight=null;});
      }
      if (now - this.lastSync > LEASE_MS || (!this.tabs.size && now - this.created > 15000)) this.stop();
    },1000);
    return this.server.address().port;
  }
  connection(socket) {
    this.sockets.add(socket); let authenticated = false, busy = false, acking = false, reading = false;
    const timer = setTimeout(() => { if (!authenticated) socket.terminate(); },2000);
    socket.on('close',() => { clearTimeout(timer); this.sockets.delete(socket); });
    socket.on('error',() => {});
    socket.on('message',async bytes => {
      let msg, lane;
      try {
        msg = JSON.parse(bytes.toString());
        if (!authenticated) {
          let review=typeof msg.review==='string'?[...this.tabs.values()].find(tab=>tab.review?.current()&&tab.socket?.readyState===1&&same(msg.review,tab.review.token)):null;
          if(msg.reviewPane!=null){
            const tab=this.tabs.get(msg.reviewPane);
            if(!same(msg.auth,this.capability)||!tab?.review?.current()||tab.socket?.readyState!==1||tab.review.hostNonce!==msg.reviewNonce||tab.review.binding.epoch!==msg.epoch)return socket.close(1008);
            review=tab;
          }
          if(review){socket.review=review;review.reviewSocket?.close(1000);review.reviewSocket=socket;}
          else if (!same(msg.auth,this.capability)) return socket.close(1008);
          authenticated = true; clearTimeout(timer); socket.send(JSON.stringify({authenticated:true,protocol:BROWSER_PROTOCOL,revision:BROWSER_REVISION,...(review?{reviewToken:review.review.token}:{})})); return;
        }
        const ack=msg.op==='frameAck',read=['title','display'].includes(msg.op);
        if ((ack?acking:read?reading:busy) || !Number.isSafeInteger(msg.id) || msg.id < 1 || this.stopping) throw Error('Browser is busy');
        lane=ack?'ack':read?'read':'input';if(ack)acking=true;else if(read)reading=true;else busy=true;
        const result = socket.review ? await this.reviewOperation(socket,msg.op,msg.args??{}) : await this.operation(socket,msg.op,msg.args ?? {});
        if (socket.readyState === 1) socket.send(JSON.stringify({id:msg.id,result}));
      } catch (e) { if (socket.readyState === 1) {const detail=msg?.op==='acquire'?(await import('./failure.mjs')).fromError(e,'acquire'):null;socket.send(JSON.stringify({id:msg?.id,error:detail?.message??(e.message === 'Unsupported address' ? e.message : 'Browser operation did not finish. Try again.'),...(detail?{failure:detail}:{})}));} }
      finally { if(lane==='ack')acking=false;else if(lane==='read')reading=false;else if(lane==='input')busy=false; }
    });
  }
  async acquire(socket, args) {
    if(this.options.maintenance&&await this.options.maintenance())throw Error('Browsing data is changing');
    if (!validPane(args.pane)) throw Error('Invalid pane');
    let url = pageURL(args.url || 'about:blank');
    const reviewRoute=args.lavish?lavishRoute(args.lavish,this.options.reviewPort??4387):null;
    if(args.lavish&&!reviewRoute)throw Error('Invalid Lavish route');
    if (socket.tab && socket.tab.pane !== args.pane) throw Error('Connection already owns a page');
    let tab = this.tabs.get(args.pane);
    if (tab) {
      if(tab.reviewRoute&&tab.acquiring)throw Error('Lavish page is still starting');
      if(reviewRoute&&(!tab.reviewRoute||reviewRoute.key!==tab.reviewRoute.key||reviewRoute.machine!==tab.reviewRoute.machine))throw Error('Lavish source changed');
      this.clearCursor(tab);
      if (tab.socket && tab.socket !== socket) { tab.socket.tab = null; tab.socket.close(1000); }
      tab.socket = socket; socket.tab = tab;
      return {ready:true,url:tab.url,frame:tab.frame ?? null,loading:Boolean(tab.loading),loadEpoch:tab.loadEpoch??0,title:tab.title??''};
    }
    if (this.tabs.size >= 8) throw Error('Too many browser tabs');
    tab = {pane:args.pane,socket,url,captureRequested:false,frames:new Frames(this.home,id()),closed:false,received:0,published:0,lastAck:0};
    this.tabs.set(tab.pane,tab); socket.tab = tab;
    try {
      if(reviewRoute){
        tab.reviewRoute=reviewRoute;tab.acquiring=true;tab.reviewLease=`lavish-${id()}`;
        const resolved=await this.previews.openPreview(this.home,tab.reviewLease,reviewRoute.machine,reviewRoute.url);
        if(tab.closed||this.stopping||socket.tab!==tab||socket.readyState!==1)throw Error('Lavish opening retired');
        url=tab.url=pageURL(resolved.url);tab.reviewURL=url;
      }
      await tab.frames.init();
      const target = await this.cdp.send('Target.createTarget',{url:'about:blank',newWindow:true}); tab.target = target.targetId;
      const attached = await this.cdp.send('Target.attachToTarget',{targetId:tab.target,flatten:true}); tab.session = attached.sessionId;
      tab.iframes=new Map();
      await this.cdp.send('Target.setAutoAttach',{autoAttach:true,waitForDebuggerOnStart:false,flatten:true},tab.session);
      await this.cdp.send('Page.enable',{},tab.session);
      await this.cdp.send('Page.setLifecycleEventsEnabled',{enabled:true},tab.session);
      const tree=await this.cdp.send('Page.getFrameTree',{},tab.session);
      tab.mainFrame=tree.frameTree?.frame?.id;tab.mainLoader=tree.frameTree?.frame?.loaderId;
      await this.cdp.send('Page.setInterceptFileChooserDialog',{enabled:true},tab.session);
      // An empty tab has no document to present. Do not start a frame producer
      // until navigation requests content (including after a resize of the empty pane).
      if (url !== 'about:blank') await this.navigate(tab,'Page.navigate',{url});
      tab.acquiring=false;
      return {ready:true,url,loading:Boolean(tab.loading),loadEpoch:tab.loadEpoch??0,title:tab.title??''};
    } catch (error) {
      // A failed cold acquisition has not exposed a page. Do not send retired
      // ahead of its cause reply: that made the view close before reading it.
      tab.socket=null;if(socket.tab===tab)socket.tab=null;
      await this.release(tab);throw error;
    }
  }
  beginLoad(tab,loaderId=null,details={}) {
    clearTimeout(tab.loadTimer);this.clearMotion(tab);this.clearContentMotion(tab);tab.frameEpoch=(tab.frameEpoch??0)+1;tab.latest=null;this.clearCursor(tab);this.invalidateRefinement(tab);this.setCapture(tab,false).catch(()=>{});
    tab.title='';
    const loading=tab.loading={epoch:tab.loadEpoch=(tab.loadEpoch??0)+1,loaderId,kind:'pending',frameId:tab.mainFrame,documentLoader:tab.mainLoader,...details};
    this.emit(tab,{event:'loading',loading:true,epoch:loading.epoch});
    tab.loadTimer=setTimeout(()=>this.endLoad(tab,loading,'Page load timed out. Reload or open in system browser.'),this.options.loadTimeout??30000);tab.loadTimer.unref?.();
    return loading;
  }
  endLoad(tab,loading,error=null) {
    if(tab.closed||tab.loading!==loading)return;
    clearTimeout(tab.loadTimer);tab.loadTimer=null;tab.loading=null;this.queueRefinement(tab);
    this.emit(tab,{event:'loading',loading:false,epoch:loading.epoch,title:tab.title??'',...(error?{error}:{})});
  }
  async finishStoppedLoad(tab){
    const loading=tab.loading,frame=tab.mainFrame,loader=tab.mainLoader;
    // Stops carry no loader/URL. Never let an old stop finish an uncommitted navigation.
    if(tab.closed||!loading||!loading.committed||loading.loaderId!==loader)return;
    if(tab.stopFlight){tab.stopDemand=loading;return;}
    const flight=tab.stopFlight={};
    try{const result=await this.cdp.send('Runtime.evaluate',{expression:'({url:location.href,ready:document.readyState})',returnByValue:true,timeout:100},tab.session);
      if(!tab.closed&&tab.loading===loading&&tab.mainFrame===frame&&tab.mainLoader===loader&&result.result?.value?.ready==='complete'&&result.result.value.url===loading.url)this.endLoad(tab,loading);
    }finally{
      if(tab.stopFlight===flight)tab.stopFlight=null;
      const demand=tab.stopDemand;tab.stopDemand=null;
      if(demand&&demand===tab.loading)this.finishStoppedLoad(tab).catch(()=>{});
    }
  }
  async navigate(tab,method,args={},url=args.url??tab.url) {
    const loading=this.beginLoad(tab,null,{command:true,url,kind:method==='Page.reload'?'document':'pending'});
    try{
      if(!tab.captureRequested&&url!=='about:blank'){
        tab.captureRequested=true;
        const plan=tab.capture;
        try{await this.cdp.send('Page.startScreencast',plan?{format:plan.format,quality:plan.jpegQuality,maxWidth:plan.maxWidth,maxHeight:plan.maxHeight,everyNthFrame:1}:{format:FRAME_FORMAT==='png'?'png':'jpeg',quality:90,maxWidth:3840,maxHeight:2400},tab.session);}catch(error){tab.captureRequested=false;throw error;}
      }
      const result=await this.cdp.send(method,args,tab.session);
      if(tab.loading===loading){if(result.errorText)this.endLoad(tab,loading,'Page could not load. Check the address, then reload or open in system browser.');else if(result.loaderId){loading.loaderId=result.loaderId;loading.kind='document';}}
      return result;
    }catch(error){this.endLoad(tab,loading,'Page could not load. Reload or open in system browser.');throw error;}
  }
  async retireReview(tab){
    const lease=tab.reviewLease,adapter=tab.review;tab.reviewLease=null;tab.review=null;tab.reviewRoute=null;
    tab.reviewSocket?.close(1000);tab.reviewSocket=null;
    await adapter?.restore().catch(()=>{});
    if(lease)await this.previews.heartbeat(this.home,lease,true);
  }
  async reviewOperation(socket,op,args){
    const tab=socket.review,adapter=tab?.review;
    if(!adapter?.current()||tab.socket?.readyState!==1||tab.reviewSocket!==socket||op!=='lavish'||args.token!==adapter.token)throw Error('Lavish review retired');
    if(!['read','draft','send','sendEnd','annotation','uploadBegin','uploadChunk','uploadCommit','uploadAbort','attachmentRemove','attachmentRetry','queueRemove','reload','snapshot','end','exportBegin','exportChunk','exportRelease','publish','publishStatus'].includes(args.action))throw Error('Unsupported Lavish action');
    return adapter.call(args.action,args.text??'',args.offset?? -1,args.pages??{});
  }
  async operation(socket, op, args) {
    if(op==='shutdown'){
      if(!this.options.maintenance||!await this.options.maintenance())throw Error('No privacy operation');
      this.privacyStop=true;setImmediate(()=>this.stop());return {};
    }
    if (op === 'sync') {
      if (!Array.isArray(args.panes) || args.panes.length > 1024 || !args.panes.every(validPane) || typeof args.enabled !== 'boolean') throw Error('Invalid lifecycle');
      this.lastSync = Date.now();
      if(!args.enabled){setImmediate(()=>this.stop());return {};}
      for (const tab of [...this.tabs.values()]) if (!args.enabled || !args.panes.includes(tab.pane)) await this.release(tab);
      if (!args.enabled || (!this.tabs.size && args.panes.length === 0)) setImmediate(() => this.stop());
      return {};
    }
    if (op === 'acquire') return this.acquire(socket,args);
    const tab = socket.tab;
    if (!tab || tab.closed || tab.socket !== socket || this.tabs.get(tab.pane) !== tab) throw Error('Page retired');
    if(op==='lavishAttach'){
      if(typeof args.nonce!=='string'||args.nonce.length<1||args.nonce.length>128)throw Error('Missing review instance');
      if(!tab.reviewRoute||tab.url!==tab.reviewURL||tab.loading)throw Error('Not a ready Lavish page');
      if(!tab.review?.current()){
        tab.reviewSocket?.close(1000);tab.reviewSocket=null;
        const adapter=new LavishAdapter(this.cdp,tab);
        await adapter.attach(tab.url,tab.reviewRoute.key);tab.review=adapter;tab.reviewInitialized=true;
      }
      if(tab.review.hostNonce!==args.nonce){tab.reviewSocket?.close(1000);tab.reviewSocket=null;tab.review.hostNonce=args.nonce;tab.review.token=randomBytes(32).toString('hex');}
      return {port:this.server.address().port,token:tab.review.token,key:tab.reviewRoute.key};
    }
    if(op==='lavishDetach'){
      if(tab.review?.current())await tab.review.call('detach');
      tab.reviewSocket?.close(1000);tab.reviewSocket=null;tab.review=null;return {};
    }
    if(op==='display'){
      const value=await (this.options.monitor??monitor)(args.bounds);
      if(tab.closed)return {exact:false};
      if(value.exact)tab.displayScale=value.scale;
      tab.monitor=value;return value;
    }
    if(op==='title'){
      const epoch=tab.loadEpoch??0,session=tab.session;
      const result=await this.cdp.send('Runtime.evaluate',{expression:'String(document.title)',returnByValue:true,timeout:200},session);
      if(tab.closed||tab.session!==session||(tab.loadEpoch??0)!==epoch)return {stale:true};
      tab.title=typeof result.result?.value==='string'?result.result.value.slice(0,4096):'';
      return {title:tab.title,epoch};
    }
    if (op === 'frameAck') {
      if(args.path===tab.frame?.path){
        if(args.keep!==undefined){
          if((args.ready!==undefined&&args.ready!==0&&args.ready!==1)||!Array.isArray(args.keep)||args.keep.length>4||!args.keep.every(p=>typeof p==='string'&&p.startsWith(tab.frames.relative+'/')&&tab.frames.files.includes(p.slice(tab.frames.relative.length+1))))throw Error('Invalid retained frames');
          tab.frames.retained=new Set(args.keep.map(p=>p.slice(tab.frames.relative.length+1)));tab.consumerFrames=args.ready===1;
        }else {tab.frames.retained=null;tab.consumerFrames=false;} // Older UI keeps legacy layers and pacing.
        tab.waiting=false;this.publishFrame(tab);
      }
      return {};
    }
    if (op === 'release') { await this.release(tab); if (!this.tabs.size) setImmediate(() => this.stop()); return {}; }
    if (op === 'navigate') { const url=pageURL(args.url); return this.navigate(tab,'Page.navigate',{url}); }
    if (op === 'reload') return this.navigate(tab,'Page.reload');
    if (op === 'history') return this.cdp.send('Page.getNavigationHistory',{},tab.session);
    if (op === 'step') {
      const history=await this.cdp.send('Page.getNavigationHistory',{},tab.session);
      const entry=history.entries[history.currentIndex + (args.by === -1 ? -1 : 1)];
      return entry ? this.navigate(tab,'Page.navigateToHistoryEntry',{entryId:entry.id},entry.url) : {};
    }
    if (op === 'resize') {
      if (![args.width,args.height].every(x=>Number.isFinite(x)&&x>=1&&x<=4096)) throw Error('Invalid viewport');
      if(args.generation!==undefined&&(!Number.isSafeInteger(args.generation)||args.generation<1))throw Error('Invalid viewport generation');
      tab.dragBounds=null;
      tab.resizing=true;tab.latest=null;tab.frameEpoch=(tab.frameEpoch??0)+1;this.clearMotion(tab);this.clearContentMotion(tab);this.invalidateRefinement(tab);this.clearCursor(tab);
      try {
        await tab.captureFlight;
        const plan=capturePlan(args,tab.displayScale??this.options.displayScale??1,this.options.displayScale??1);if(FRAME_FORMAT==='png')plan.format='png';
        await this.cdp.send('Page.stopScreencast',{},tab.session);
        await this.cdp.send('Emulation.setDeviceMetricsOverride',{width:plan.width,height:plan.height,deviceScaleFactor:plan.deviceScaleFactor,mobile:false,scale:plan.viewScale,dontSetVisibleSize:true},tab.session);
        await this.cdp.send('Emulation.setVisibleSize',{width:plan.surfaceWidth,height:plan.surfaceHeight},tab.session);
        tab.viewport={width:plan.inputWidth,height:plan.inputHeight,layoutWidth:plan.width,layoutHeight:plan.height,zoom:plan.zoom,surfaceWidth:plan.surfaceWidth,surfaceHeight:plan.surfaceHeight,displayWidth:args.width,displayHeight:args.height,generation:args.generation};tab.capture=plan;tab.lastData=null;tab.sourceData=null;tab.refined=false;tab.wantRefined=false;tab.refineFresh=false;tab.captureMode='base';tab.wantMode='base';
        if(tab.captureRequested)await this.cdp.send('Page.startScreencast',{format:plan.format,quality:plan.jpegQuality,maxWidth:plan.maxWidth,maxHeight:plan.maxHeight,everyNthFrame:1},tab.session);
        return {...plan,monitor:tab.monitor??{exact:false}};
      } finally {tab.resizing=false;this.queueRefinement(tab);}
    }
    if (op === 'mouse') {
      if (!['mouseMoved','mousePressed','mouseReleased','mouseWheel'].includes(args.type) || ![args.x,args.y].every(x=>Number.isFinite(x)&&Math.abs(x)<=8192)) throw Error('Invalid pointer');
      const viewScale=tab.capture?.viewScale??1,p={type:args.type,x:args.x*viewScale,y:args.y*viewScale,...(args.type==='mouseWheel'?{deltaX:0,deltaY:0}:{})};
      if (['left','right','none'].includes(args.button)) p.button=args.button;
      for (const k of ['modifiers','buttons','clickCount','deltaX','deltaY']) if (args[k] != null && Number.isFinite(args[k]) && Math.abs(args[k])<=16384) p[k]=args[k];
      if(p.type==='mouseWheel'||p.type==='mouseMoved'&&p.buttons>0)this.markMotion(tab);
      this.invalidateRefinement(tab);this.setCapture(tab,false).catch(()=>{});this.queueRefinement(tab);
      if(p.type==='mousePressed'){
        await this.cdp.send('Page.bringToFront',{},tab.session);
        tab.dragBounds=null;
        // A text drag clamped onto the scrollbar still loses Chromium's
        // selection hit-test. Read CSS content bounds once per press, not per
        // move. A press IN a scrollbar instead keeps the full widget bounds.
        const v=tab.viewport;let metrics=null,timer;
        if(v&&!tab.dragMetricsFlight){
          const flight=this.cdp.send('Page.getLayoutMetrics',{},tab.session).catch(()=>null);tab.dragMetricsFlight=flight;
          flight.then(()=>{if(tab.dragMetricsFlight===flight)tab.dragMetricsFlight=null;});
          try{metrics=await Promise.race([flight,new Promise(resolve=>{timer=setTimeout(()=>resolve(null),200);})]);}
          finally{clearTimeout(timer);}
        }
        const c=metrics?.cssLayoutViewport;
        if(v&&c&&[c.clientWidth,c.clientHeight].every(n=>Number.isFinite(n)&&n>0)&&c.clientWidth<=v.width&&c.clientHeight<=v.height){
          const scrollbar=args.x>=c.clientWidth||args.y>=c.clientHeight;
          tab.dragBounds=scrollbar?{width:v.width,height:v.height}:{width:c.clientWidth,height:c.clientHeight};
        }
      }
      const bounds=tab.dragBounds;
      if(bounds&&(p.type==='mouseReleased'||p.type==='mouseMoved'&&p.buttons>0)&&args.x>=0&&args.y>=0){
        p.x=Math.max(0,Math.min(p.x,(bounds.width-1)*viewScale));p.y=Math.max(0,Math.min(p.y,(bounds.height-1)*viewScale));
      }
      if(p.type==='mouseReleased')tab.dragBounds=null;
      // Chromium's root RenderWidget hit testing routes into OOPIFs. Dispatching
      // again to every child would duplicate clicks; native cross-site proof covers this.
      await this.cdp.send('Input.dispatchMouseEvent',p,tab.session);
      if(p.type==='mouseMoved'){
        tab.cursorDemand={x:p.x/viewScale,y:p.y/viewScale,session:tab.session,socket:tab.socket,generation:tab.viewport?.generation,epoch:tab.cursorEpoch};
        this.scheduleCursor(tab);
      }
      return {};
    }
    if (op === 'key') {
      this.invalidateRefinement(tab);this.setCapture(tab,false).catch(()=>{});this.queueRefinement(tab);
      if (!['keyDown','rawKeyDown','keyUp','char'].includes(args.type)) throw Error('Invalid key');
      const p={type:args.type};
      for (const k of ['key','code','text','unmodifiedText']) if (typeof args[k] === 'string' && args[k].length <= 64) p[k]=args[k];
      for (const k of ['windowsVirtualKeyCode','nativeVirtualKeyCode','modifiers']) if (Number.isInteger(args[k]) && args[k]>=0 && args[k]<=65535) p[k]=args[k];
      if (Array.isArray(args.commands) && args.commands.length<=1 && args.commands.every(c=>['selectAll','undo','redo'].includes(c))) p.commands=args.commands;
      return this.cdp.send('Input.dispatchKeyEvent',p,tab.session);
    }
    if (op === 'paste') {
      if (typeof args.text !== 'string' || args.text.length>65536) throw Error('Clipboard too large');
      return this.cdp.send('Input.insertText',{text:args.text},tab.session);
    }
    if (op === 'cut') {
      if(typeof args.text!=='string'||!args.text||args.text.length>65536)throw Error('Invalid cut selection');
      // Fixed editing operation, not an evaluation API. Recheck and delete in the same
      // browser task: an intervening caret/selection change must never become Delete.
      const expression=`(${function(text) {
        const element=document.activeElement,selection=getSelection();
        const start=element?.selectionStart,end=element?.selectionEnd;
        const inputRange=typeof start==='number'&&typeof end==='number';
        const selected=inputRange?(end>start?element.value.slice(start,end):''):
          selection&&!selection.isCollapsed?String(selection):'';
        if(!selected||selected!==text)return false;
        return document.execCommand('delete');
      }.toString()})(${JSON.stringify(args.text)})`;
      const result=await this.cdp.send('Runtime.evaluate',{expression,returnByValue:true,userGesture:true},tab.session);
      return {cut:result.result?.value===true};
    }
    if (op === 'copy') {
      // Fixed expression only, for the explicit UI clipboard action, never an eval API.
      const result=await this.cdp.send('Runtime.evaluate',{expression:"String(getSelection()) || (document.activeElement?.value ?? '').slice(document.activeElement.selectionStart, document.activeElement.selectionEnd)",returnByValue:true},tab.session);
      return {text:typeof result.result?.value==='string'?result.result.value.slice(0,65536):''};
    }
    throw Error('Unsupported browser operation');
  }
  event(msg) {
    if(msg.method==='Target.targetInfoChanged'){
      const info=msg.params?.targetInfo,owned=[...this.tabs.values()].find(t=>t.target===info?.targetId);
      if(owned&&!owned.closed&&info.type==='page'){
        this.emit(owned,{event:'title'});
      }return;
    }
    const tab=[...this.tabs.values()].find(t=>t.session===msg.sessionId);
    if (msg.method==='Target.targetCreated' && msg.params?.targetInfo?.openerId) {
      // Popups are not hidden background browser tabs in this initial version.
      this.cdp.send('Target.closeTarget',{targetId:msg.params.targetInfo.targetId}).catch(()=>{}); return;
    }
    if (!tab || tab.closed) return;
    const p=msg.params ?? {};
    if(msg.method==='Target.attachedToTarget'&&p.targetInfo?.type==='iframe'){
      tab.iframes.set(p.sessionId,p.targetInfo.targetId);this.emit(tab,{event:'targets',iframes:tab.iframes.size});return;
    }
    if(msg.method==='Target.detachedFromTarget'){
      tab.iframes?.delete(p.sessionId);this.emit(tab,{event:'targets',iframes:tab.iframes?.size??0});return;
    }
    if(msg.method==='Page.frameStartedNavigating'&&p.frameId===tab.mainFrame){
      const kind=['sameDocument','historySameDocument'].includes(p.navigationType)?'same':'document',loading=tab.loading;
      if(loading?.command&&!loading.started&&(!loading.loaderId||loading.loaderId===p.loaderId)&&(!p.url||loading.url===p.url))Object.assign(loading,{loaderId:p.loaderId,kind,url:p.url??loading.url,started:true});
      else if(!loading||loading.loaderId!==p.loaderId)this.beginLoad(tab,p.loaderId,{kind,url:p.url,started:true});
      return;
    }
    if(msg.method==='Page.frameStartedLoading'&&p.frameId===tab.mainFrame){if(!tab.loading)this.beginLoad(tab,null,{kind:'provisional'});return;}
    if(msg.method==='Page.frameStoppedLoading'&&p.frameId===tab.mainFrame){this.finishStoppedLoad(tab).catch(()=>{});return;}
    if(msg.method==='Page.lifecycleEvent'&&p.frameId===tab.mainFrame){
      if(p.name==='init'&&p.loaderId!==tab.mainLoader&&(!tab.loading||tab.loading.kind==='provisional'))this.beginLoad(tab,p.loaderId,{kind:'document'});
      if(p.name==='load'&&tab.loading?.loaderId===p.loaderId)this.endLoad(tab,tab.loading);
      return;
    }
    if (msg.method==='Page.screencastFrame') {
      tab.received++;
      this.cdp.send('Page.screencastFrameAck',{sessionId:p.sessionId},tab.session).catch(()=>{});
      if(tab.captureRequested===false||tab.resizing||tab.captureChanging||(tab.viewport&&(p.metadata?.deviceWidth!==(tab.viewport.surfaceWidth??tab.viewport.width)||p.metadata?.deviceHeight!==(tab.viewport.surfaceHeight??tab.viewport.height))))return;
      if(typeof p.data!=='string'||p.data.length>8*1024*1024){if(!tab.frameLimitNotice){tab.frameLimitNotice=true;this.emit(tab,{event:'notice',text:'Browser frame limit exceeded. Choose a lower Quality.'});}return;}tab.frameLimitNotice=false;
      const plan=tab.capture,head=Buffer.from(p.data.slice(0,4096),'base64'),png=head.length>=24&&head.readUInt32BE(0)===0x89504e47,raster=png?{width:head.readUInt32BE(16),height:head.readUInt32BE(20)}:jpegSize(head),isRefinement=plan?.quality==='max'&&png&&(raster.width>plan.maxWidth||raster.height>plan.maxHeight);
      if(plan&&raster){
        const refined=tab.captureMode==='refined',caps=tab.captureMode==='motion'?motionCapture(plan):plan;
        if((png?'png':'jpeg')!==caps.format||Math.abs(raster.width-(refined?plan.refinementWidth:caps.maxWidth))>2||Math.abs(raster.height-(refined?plan.refinementHeight:caps.maxHeight))>2)return;
      }
      if(isRefinement&&!tab.wantRefined)return;
      const timestamp=p.metadata?.timestamp;
      if(Number.isFinite(timestamp)){const wall=Date.now()/1000;if(timestamp>wall+1)return;if(tab.captureTimestamp>wall+1)tab.captureTimestamp=null;if(tab.captureTimestamp!=null&&timestamp<tab.captureTimestamp)return;tab.captureTimestamp=timestamp;}
      const changed=tab.sourceData!==p.data;
      if(changed){
        const prior=tab.sourceData;tab.sourceData=p.data;this.invalidateRefinement(tab);
        if(prior!=null||tab.contentMotion)this.observeContentMotion(tab);
        if(tab.refined){if(tab.refineFresh){if(isRefinement)tab.refineFresh=false;}else this.setCapture(tab,false).catch(()=>{});}
        else this.queueRefinement(tab);
      }
      if(tab.captureChanging)return;
      if(tab.lastData!==p.data){tab.latest={...p,receivedAt:Date.now(),frameEpoch:tab.frameEpoch??0,captureEpoch:tab.captureEpoch??0,viewport:tab.viewport?{...tab.viewport}:null,displayScale:tab.displayScale??this.options.displayScale??1,physicalWidth:plan?.nativeWidth,physicalHeight:plan?.nativeHeight};this.publishFrame(tab);}
    } else if(msg.method==='Page.navigatedWithinDocument'&&p.frameId===tab.mainFrame){
      const loading=tab.loading;
      // Fragment/history events have no loader. Correlate with the active main-frame
      // target/type (or an unchanged-document provisional start), never a newer full load.
      if(loading?.kind==='document'){
        if(!loading.committed||loading.loaderId!==tab.mainLoader)return;
        // A newly committed SPA may change its URL while resources still load.
        // Track that URL, but only its loader/qualified stop can finish the full load.
        loading.url=p.url;
      }else if(loading&&(loading.url&&loading.url!==p.url||loading.documentLoader!==tab.mainLoader))return;
      this.clearCursor(tab);tab.url=p.url;if(tab.reviewInitialized&&tab.reviewURL&&tab.url!==tab.reviewURL)this.retireReview(tab).catch(()=>{});this.emit(tab,{event:'url',url:tab.url});
      if(loading&&loading.kind!=='document')this.endLoad(tab,loading);else this.emit(tab,{event:'title'});
    } else if(msg.method==='Page.frameNavigated'&&p.frame&&!p.frame.parentId){
      tab.mainFrame=p.frame.id;tab.mainLoader=p.frame.loaderId;
      if(tab.loading&&(!tab.loading.loaderId||tab.loading.loaderId===p.frame.loaderId))Object.assign(tab.loading,{loaderId:p.frame.loaderId,kind:'document',committed:true,url:p.frame.url});
      this.clearCursor(tab);tab.url=p.frame.url;if(tab.reviewInitialized&&tab.reviewURL&&tab.url!==tab.reviewURL)this.retireReview(tab).catch(()=>{});this.emit(tab,{event:'url',url:tab.url});
    } else if (msg.method==='Inspector.detached') this.release(tab).catch(()=>{});
  }
  invalidateRefinement(tab){clearTimeout(tab.refineTimer);tab.refineTimer=null;tab.refineEpoch=(tab.refineEpoch??0)+1;}
  queueRefinement(tab){
    if(tab.closed||tab.captureRequested===false||tab.resizing||tab.loading||tab.motion||tab.contentMotion||tab.refined||tab.capture?.quality!=='max'||tab.capture.refinementScale<=1)return;
    clearTimeout(tab.refineTimer);tab.refineTimer=setTimeout(()=>{tab.refineTimer=null;this.refine(tab).catch(()=>{});},150);tab.refineTimer.unref?.();
  }
  clearMotion(tab){clearTimeout(tab.motionTimer);tab.motionTimer=null;tab.motionToken=null;tab.motion=false;}
  markMotion(tab){
    if(!tab.capture||tab.capture.quality==='low')return;
    clearTimeout(tab.motionTimer);tab.motion=true;const token=tab.motionToken={},viewport=tab.viewport;
    tab.motionTimer=setTimeout(()=>{if(tab.motionToken!==token||tab.closed||tab.viewport!==viewport)return;this.clearMotion(tab);this.setCapture(tab,false).then(()=>this.queueRefinement(tab));},150);tab.motionTimer.unref?.();
  }
  clearContentMotion(tab){clearTimeout(tab.contentTimer);tab.contentTimer=null;tab.contentMotion=false;tab.contentSamples=[];tab.sourceData=null;}
  observeContentMotion(tab){
    if(!tab.capture||tab.capture.quality==='low'||tab.loading||tab.closed)return;
    const now=Date.now();tab.contentSamples=[...(tab.contentSamples??[]).filter(t=>now-t<=500),now].slice(-3);
    if(!tab.contentMotion&&(tab.contentSamples.length<3||now-tab.contentSamples[0]<40))return;
    tab.contentMotion=true;clearTimeout(tab.contentTimer);
    const viewport=tab.viewport,epoch=tab.frameEpoch??0;
    tab.contentTimer=setTimeout(()=>{if(tab.closed||tab.viewport!==viewport||(tab.frameEpoch??0)!==epoch)return;this.clearContentMotion(tab);this.setCapture(tab,false).then(()=>this.queueRefinement(tab));},250);tab.contentTimer.unref?.();
    this.setCapture(tab,false).catch(()=>{});
  }
  refine(tab){return this.setCapture(tab,true);}
  setCapture(tab,refined){
    if(tab.closed||tab.captureRequested===false||tab.resizing||!tab.capture)return Promise.resolve();
    tab.wantMode=(tab.motion||tab.contentMotion)?'motion':refined&&tab.capture.quality==='max'&&tab.capture.refinementScale>1&&!tab.loading?'refined':'base';tab.wantRefined=tab.wantMode==='refined';
    if(tab.captureFlight)return tab.captureFlight;
    if(tab.captureMode===tab.wantMode)return Promise.resolve();
    const viewport=tab.viewport,plan=tab.capture;
    tab.captureFlight=(async()=>{
      try{while(!tab.closed&&!tab.resizing&&tab.viewport===viewport&&tab.captureMode!==tab.wantMode){
        tab.captureChanging=true;tab.captureEpoch=(tab.captureEpoch??0)+1;tab.latest=null;tab.sourceData=null;tab.contentSamples=[];
        await this.cdp.send('Page.stopScreencast',{},tab.session);
        if(tab.closed||tab.resizing||tab.viewport!==viewport)return;
        const mode=tab.wantMode,next=mode==='refined',motion=mode==='motion';tab.captureMode=mode;tab.refined=next;tab.refineFresh=next;
        tab.captureChanging=false; // start may emit its first static frame before replying.
        await this.cdp.send('Page.startScreencast',{format:plan.format,quality:plan.jpegQuality,maxWidth:next?plan.refinementWidth:plan.maxWidth,maxHeight:next?plan.refinementHeight:plan.maxHeight,...(motion?motionCapture(plan):{}),everyNthFrame:1},tab.session);
      }}catch{
        tab.refined=false;tab.wantRefined=false;tab.refineFresh=false;tab.captureMode='base';tab.wantMode='base';tab.captureChanging=false;tab.captureEpoch=(tab.captureEpoch??0)+1;tab.sourceData=null;
        if(!tab.closed&&!tab.resizing&&tab.viewport===viewport){try{await this.cdp.send('Page.startScreencast',{format:plan.format,quality:plan.jpegQuality,maxWidth:plan.maxWidth,maxHeight:plan.maxHeight,everyNthFrame:1},tab.session);}catch{this.emit(tab,{event:'notice',text:'Browser capture stopped. Reload or retry the pane.'});}}
      }finally{tab.captureChanging=false;tab.captureFlight=null;}
    })();return tab.captureFlight;
  }
  publishFrame(tab) {
    if(tab.closed||tab.resizing||tab.waiting||tab.writing||!tab.latest)return;
    tab.writing=(async()=>{
      try {
        const pacingStarted=performance.now();
        const interval=tab.consumerFrames?FRAME_INTERVAL_MS:Math.max(FRAME_INTERVAL_MS,LEGACY_FRAME_INTERVAL_MS);
        const wait=Math.max(0,tab.lastAck+interval-Date.now());if(wait>0)await delay(wait);
        const pacingMs=performance.now()-pacingStarted;
        if(tab.closed||tab.resizing||!tab.latest)return;
        const p=tab.latest;tab.latest=null;
        if(tab.lastData===p.data)return;
        const viewport=tab.viewport,frame=await tab.frames.put(p);
        if(frame?.timings&&Number.isFinite(p.receivedAt))frame.timings.arrivalToPublishMs=Math.max(0,Date.now()-p.receivedAt);
        if(frame?.timings&&FRAME_DIAGNOSTICS)frame.timings.pacingMs=pacingMs;
        if(frame)frame.viewport=p.viewport;
        if(frame&&!tab.closed&&!tab.resizing&&tab.viewport===viewport&&(p.frameEpoch??0)===(tab.frameEpoch??0)&&(p.captureEpoch??0)===(tab.captureEpoch??0)){frame.retention=1;if(tab.capture)frame.retainedPixelBudget=3*Math.max(tab.capture.maxWidth*tab.capture.maxHeight,tab.capture.refinementWidth*tab.capture.refinementHeight);tab.lastData=p.data;tab.lastAck=Date.now();tab.frame=frame;tab.published++;tab.waiting=true;this.emit(tab,{event:'frame',frame,received:tab.received,published:tab.published});}
      } catch {this.emit(tab,{event:'notice',text:'A browser frame could not be displayed.'});}
      finally {tab.writing=null;if(!tab.resizing&&!tab.waiting&&tab.latest)this.publishFrame(tab);}
    })();
  }
  clearCursor(tab) {
    clearTimeout(tab.cursorTimer);tab.cursorTimer=null;tab.cursorDemand=null;tab.cursorAt=0;tab.cursorEpoch=(tab.cursorEpoch??0)+1;
  }
  scheduleCursor(tab) {
    if(tab.closed||tab.resizing||tab.cursorTimer||tab.cursorFlight||!tab.cursorDemand)return;
    tab.cursorTimer=setTimeout(()=>{tab.cursorTimer=null;this.flushCursor(tab,true).catch(()=>{});},Math.max(0,200-(Date.now()-(tab.cursorAt??0))));
    tab.cursorTimer.unref?.();
  }
  async flushCursor(tab,push=false) {
    if(tab.closed||tab.resizing||tab.cursorFlight||!tab.cursorDemand)return {};
    const demand=tab.cursorDemand;tab.cursorDemand=null;tab.cursorFlight=true;tab.cursorAt=Date.now();
    try {
      const expression=`(()=>{const e=document.elementFromPoint(${demand.x},${demand.y});return e?getComputedStyle(e).cursor:'default'})()`;
      const result=await this.cdp.send('Runtime.evaluate',{expression,returnByValue:true,timeout:100},demand.session);
      if(tab.closed||tab.resizing||tab.cursorDemand||tab.session!==demand.session||tab.socket!==demand.socket||tab.viewport?.generation!==demand.generation||tab.cursorEpoch!==demand.epoch)return {};
      const value=result.result?.value,cursor=['pointer','text','crosshair','not-allowed','grab','grabbing','default','auto'].includes(value)?value:'default';
      const update={cursor,generation:demand.generation};if(push)this.emit(tab,{event:'cursor',...update});return update;
    } finally {tab.cursorFlight=false;this.scheduleCursor(tab);}
  }
  emit(tab,msg) { if (!tab.closed && tab.socket?.readyState===1) tab.socket.send(JSON.stringify(msg)); }
  async release(tab) {
    if (tab.closed) return; tab.closed=true;this.clearMotion(tab);this.clearContentMotion(tab);this.invalidateRefinement(tab);clearTimeout(tab.loadTimer);tab.loading=null;this.clearCursor(tab); this.tabs.delete(tab.pane);
    await this.retireReview(tab).catch(()=>{});
    if (tab.socket) { tab.socket.tab=null; if(tab.socket.readyState===1)tab.socket.send(JSON.stringify({event:'retired',privacy:this.privacyStop===true})); }
    await tab.writing;
    if (tab.target && !this.stopping) await this.cdp.send('Target.closeTarget',{targetId:tab.target}).catch(()=>{});
    await tab.frames.close();
  }
  async stop() {
    if (this.stopping) return this.stopped; this.stopping=true; clearInterval(this.timer);
    this.stopped=(async()=>{
      for (const tab of [...this.tabs.values()]) await this.release(tab).catch(()=>{});
      for (const socket of this.sockets) socket.terminate();
      if (this.server) await new Promise(resolve=>this.server.close(resolve));
      await this.options.stop?.();
    })();
    return this.stopped;
  }
}
async function worker(home, owner, exe,deadlineValue) {
  const {fromError}=await import('./failure.mjs');let step='ownership';
  if(!/^[a-f0-9]{32}$/.test(owner))throw Error('Invalid browser profile owner');
  try {return await workerLaunch(home,owner,exe,value=>{step=value;},Number(deadlineValue)||Date.now()+30000);}
  catch(error){
    const detail=fromError(error,step);
    try{const dir=await directory(home,'data/browser');await publish(path.join(dir,`failure-${owner}.json`),{owner,pid:process.pid,failure:detail});}catch{}
    throw Object.assign(Error(detail.message),{browserFailure:detail});
  }
}
async function launchWithRecovery(exe,profile,keep,{launchBoot=boot,onChild=async()=>{},pause=delay,deadline=Date.now()+30000}={}){
  const {exception}=await import('./failure.mjs');let last,normal=false;
  for(let attempt=0;attempt<3;attempt++){
    const timeout=Math.min(5000,deadline-Date.now()-4000);if(timeout<=0)throw last??exception('START_TIMEOUT','ready');
    try{return await launchBoot(exe,browserArgs(profile,displayScale(),keep&&!normal),{onChild,restore:restoreSession,timeout});}
    catch(error){
      last=error;
      // boot() reports the failed phase only after confirming child shutdown;
      // unsafe cleanup instead reports ownership/PROFILE_BUSY and cannot retry.
      const restoreFailed=keep&&error.browserFailure?.step==='restore';
      if(normal||!restoreFailed&&!['PIPE_TIMEOUT','BROWSER_EXIT','RESTORE_FAILED','WORKER_LAUNCH'].includes(error.browserFailure?.code)||attempt===2)throw error;
      normal=keep&&(restoreFailed||error.browserFailure.code!=='WORKER_LAUNCH');await pause([250,750][attempt]);
    }
  }
}
async function workerLaunch(home, owner, exe,stage=()=>{},deadline=Date.now()+30000) {
  const dir=await directory(home,'data/browser'),lock=path.join(dir,'owner.json'),state=path.join(dir,'service.json');
  const record=await profiles.record(lock);if(record?.owner!==owner)throw Error('Browser owner changed');
  const workerIdentity=ownership.receipt(await ownership.inspect(process.pid));
  await fs.writeFile(lock,JSON.stringify({owner,pid:process.pid,...(workerIdentity?{workerIdentity}:{})}),{mode:0o600});
  stage('profile');const policy=await profiles.policy(home),profile=await profiles.profile(home,owner,policy.keep);
  let running,service;
  const removeOwner=async()=>{if(!policy.keep)await profiles.removeProfile(home,`data/browser/sessions/${owner}`);if((await profiles.record(lock))?.owner===owner){await fs.rm(state,{force:true});await fs.rm(lock,{force:true});}};
  const cleanup=async()=>{if(await running.stop())await removeOwner();};
  try {
    stage('spawn');running=await launchWithRecovery(exe,profile,policy.keep,{deadline,onChild:async child=>{
      const browserIdentity=ownership.receipt(await ownership.inspect(child.pid));
      if((await profiles.record(lock))?.owner!==owner)throw Error('Browser owner changed');
      await fs.writeFile(lock,JSON.stringify({owner,pid:process.pid,browserPid:child.pid,keep:policy.keep,...(workerIdentity?{workerIdentity}:{}),...(browserIdentity?{browserIdentity}:{})}),{mode:0o600});
    }});
    stage('listen');service=new BrowserService(home,running.pipe,{stop:cleanup,displayScale:displayScale(),maintenance:()=>profiles.maintenance(home)});const port=await service.listen();
    await publish(state,{protocol:BROWSER_PROTOCOL,profileVersion:1,revision:BROWSER_REVISION,owner,pid:process.pid,port,capability:service.capability,browserVersion:running.version.product,userAgent:running.version.userAgent});
    for(const signal of ['SIGINT','SIGTERM'])process.once(signal,()=>service.stop());
  }catch(error){if(service)await service.stop();else if(running)await cleanup();else if(error.browserFailure?.code!=='PROFILE_BUSY')await removeOwner();throw error;}
}
async function stopService(info){
  const {exception}=await import('./failure.mjs');
  if(!info||!Number.isInteger(info.port)||info.port<1||info.port>65535||!/^[a-f0-9]{64}$/.test(info.capability))throw exception('UPDATE_REQUIRED','ownership');
  const ws=new WebSocket(`ws://127.0.0.1:${info.port}`);let timer;
  try{await Promise.race([new Promise((resolve,reject)=>{
    ws.once('error',error=>reject(exception('UPDATE_REQUIRED','connect',{osCode:error.code})));ws.once('close',()=>reject(exception('UPDATE_REQUIRED','connect')));
    ws.once('open',()=>ws.send(JSON.stringify({auth:info.capability})));
    let authenticated=false;ws.on('message',bytes=>{try{const reply=JSON.parse(bytes);if(!authenticated){if(!reply.authenticated)throw exception('AUTH_FAILED','authenticate');authenticated=true;ws.send(JSON.stringify({id:1,op:'sync',args:{enabled:false,panes:[]}}));}else if(reply.id===1){if(reply.error)throw exception('UPDATE_REQUIRED','ownership');resolve();}}catch(error){reject(error);}});
  }),new Promise((_,reject)=>{timer=setTimeout(()=>reject(exception('UPDATE_REQUIRED','connect')),3000);})]);}
  finally{clearTimeout(timer);ws.terminate();}
}
async function start(home,exe,options={}) {
  const deadline=Date.now()+40000;
  try{return await profiles.withControl(home,'start',()=>startUnlocked(home,exe,{...options,deadline}),options.control);}
  catch(error){const {fromError}=await import('./failure.mjs');throw Object.assign(Error('Browser startup failed'),{browserFailure:fromError(error,'control')});}
}
async function startUnlocked(home,exe,{launch=spawn,pause=delay,attempts=800,recovery={},retire=stopService,deadline=Date.now()+40000}={}) {
  const dir=await directory(home,'data/browser'),lock=path.join(dir,'owner.json'),state=path.join(dir,'service.json');
  const recovered=await ownership.recover(home,exe,recovery),existing=recovered.info;
  if(recovered.live){
    const {exception}=await import('./failure.mjs');
    if(!existing)throw exception('CONTROL_BUSY','ownership');
    if(existing.protocol===BROWSER_PROTOCOL&&existing.profileVersion===1&&existing.revision===BROWSER_REVISION)return existing;
    if(existing.protocol>BROWSER_PROTOCOL||existing.profileVersion>1)throw exception('UPDATE_REQUIRED','ready');
    await retire(existing);
    for(let n=0;n<160&&Date.now()<deadline;n++){if(!ownership.alive(recovered.owner.pid)&&(!recovered.owner.browserPid||!ownership.alive(recovered.owner.browserPid)))break;await pause(50);}
    const again=await ownership.recover(home,exe,recovery);if(again.live)throw exception('UPDATE_REQUIRED','ownership');
  }
  await recoverFrames(home);await profiles.policy(home);await profiles.cleanSessions(home);
  // Retire only recognized diagnostics from proven-dead attempts. Unknown or
  // redirected files remain untouched; normal failed retries cannot accumulate.
  const {failure:publicFailure}=await import('./failure.mjs');
  for(const name of await fs.readdir(dir))if(/^failure-[a-f0-9]{32}\.json$/.test(name)){
    const file=path.join(dir,name);let old;try{old=await profiles.record(file);}catch{continue;}
    if(old?.owner===name.slice(8,-5)&&Number.isSafeInteger(old.pid)&&old.pid>0&&!ownership.alive(old.pid)&&old.failure?.version===1&&JSON.stringify(old.failure)===JSON.stringify(publicFailure(old.failure.code,old.failure.step,old.failure))&&Object.keys(old).every(key=>['owner','pid','failure'].includes(key))){
      if(JSON.stringify(await profiles.record(file))===JSON.stringify(old))await fs.unlink(file);
    }
  }
  const owner=id();const handle=await fs.open(lock,'wx',0o600);await handle.writeFile(JSON.stringify({owner,pid:process.pid}));await handle.close();
  let failed,child;
  try{child=launch(process.execPath,[__filename,'worker',home,owner,exe,String(Math.min(Date.now()+30000,deadline-7000))],{detached:true,windowsHide:true,stdio:'ignore'});child.on('error',error=>{failed=error;});child.unref();}
  catch(error){if((await profiles.record(lock))?.owner===owner)await fs.unlink(lock);const {fromError}=await import('./failure.mjs');throw Object.assign(Error('Browser process did not launch'),{browserFailure:fromError(error,'spawn')});}
  for(let n=0;n<attempts&&Date.now()<deadline;n++){
    await pause(50); const result=await read(state);
    if(result?.owner===owner)return result.protocol===BROWSER_PROTOCOL?result:{upgradeRequired:true,protocol:result.protocol??0};
    const failureFile=path.join(dir,`failure-${owner}.json`),detail=await read(failureFile);
    if(detail?.owner===owner&&detail.failure){await fs.rm(failureFile,{force:true});throw Object.assign(Error('Browser startup failed'),{browserFailure:detail.failure});}
    if(failed){if(!child.pid&&(await profiles.record(lock))?.owner===owner)await fs.unlink(lock);const {fromError}=await import('./failure.mjs');throw Object.assign(Error('Browser process did not launch'),{browserFailure:fromError(failed,'spawn')});}
    // Worker publishes its diagnostic after cleanup removes the owner lock.
    if(child.exitCode!==null&&child.exitCode!==undefined){const {exception}=await import('./failure.mjs');throw exception('WORKER_EXIT','ready',{exitCode:child.exitCode});}
  }
  const {exception}=await import('./failure.mjs');throw exception('START_TIMEOUT','ready');
}
module.exports={BrowserService,browserArgs,restoreSession,pageURL,start,worker,launchWithRecovery,stopService,BROWSER_PROTOCOL,BROWSER_REVISION,LEASE_MS,validPane};
if(require.main===module)worker(...process.argv.slice(3)).catch(()=>{process.exitCode=1;});

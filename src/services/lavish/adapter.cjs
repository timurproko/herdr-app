// Fixed operations for the reviewed Lavish 0.1.96 chrome, never a caller-supplied eval API.
const {randomBytes}=require('node:crypto');
const VERSION='0.1.96', STYLE='herdr-lavish-content';
function route(value,port=4387){
  if(!value||typeof value.url!=='string'||value.url.length>8192||!([null,undefined].includes(value.machine)||typeof value.machine==='string'&&/^[^\s/\x00-\x1f]{1,256}$/.test(value.machine)))return null;
  try{const u=new URL(value.url);if(u.protocol!=='http:'||!['localhost','127.0.0.1','[::1]'].includes(u.hostname)||Number(u.port)!==port||u.username||u.password||u.hash||u.search&&!/^\?layout_gate=(?:0|off|false)$/.test(u.search)||!/^\/session\/[a-f0-9]{16}$/.test(u.pathname))return null;
    return {url:u.href,machine:value.machine??null,key:u.pathname.slice(9)};
  }catch{return null;}
}
// Runs in the trusted top-level chrome, not in the sandboxed artifact. All inputs are JSON data.
function pageAction(a){
  const fail=()=>{throw Error('Lavish editor contract unavailable');};
  if(location.href!==a.url||typeof sessionData==='undefined'||sessionData.key!==a.key||typeof sendQueued!=='function'||typeof chatRevision!=='number'||typeof displayedChat==='undefined'||typeof queued==='undefined'||typeof terminalSubmission==='undefined'||!document.getElementById('artifact')?.hasAttribute('sandbox')||document.getElementById('artifact').sandbox.contains('allow-same-origin'))return fail();
  const id='herdr-lavish-content';
  if(a.action==='detach'){document.getElementById(id)?.remove();if(globalThis.__herdrLavishUpload){clearTimeout(globalThis.__herdrLavishUpload.timer);delete globalThis.__herdrLavishUpload;}return {detached:true};}
  if(a.action==='attach'){
    if(!document.getElementById(id)){const s=document.createElement('style');s.id=id;s.textContent='body.lavish{height:100vh!important;overflow:hidden!important;padding:0!important}.bar,#panel,#panelScrim{display:none!important}.layout{display:flex!important;position:relative!important;height:100vh!important;min-height:0!important;padding:0!important}.layout>.frame{flex:1!important;min-width:0!important;width:100%!important;height:100%!important;margin:0!important;padding:0!important}#artifact{width:100%!important;height:100%!important}';document.head.appendChild(s);}
  }
  if(['draft','send','sendEnd'].includes(a.action)){
    if(ended)throw Error('Session ended');
    if(!handoffBanner.hidden||!outdatedBanner.hidden)throw Error('Review ownership unavailable; use the full editor');
    if(!terminalSubmission){chatInput.value=a.text;chatInput.dispatchEvent(new Event('input',{bubbles:true}));}
    else if(a.text)throw Error('Terminal feedback is reserved. Retry Send & End.');
    if(a.action==='send'||a.action==='sendEnd')sendQueued(a.action==='sendEnd');
  }
  if(['annotation','uploadBegin','uploadChunk','uploadCommit','uploadAbort','attachmentRemove','attachmentRetry','queueRemove'].includes(a.action)){
    if(ended||terminalSubmission||!handoffBanner.hidden||!outdatedBanner.hidden)throw Error('Review is not editable');
    const data=JSON.parse(a.text);
    if(a.action==='annotation'){if(typeof data.enabled!=='boolean')throw Error('Invalid mode');if(annotation!==data.enabled)toggleAnnotationMode();}
    if(a.action==='attachmentRemove'||a.action==='attachmentRetry'){if(!/^\d{1,8}$/.test(data.id))throw Error('Invalid attachment');chatAttachmentController[a.action==='attachmentRemove'?'remove':'retry'](data.id);}
    if(a.action==='queueRemove'){const index=queued.findIndex(e=>e.prompt_id===data.id);if(index>=0)removeQueuedPrompt(index,{stopPropagation(){}});}
    if(a.action==='uploadBegin'){
      const cap=Math.min(10485760,attachmentMaxBytes||10485760);
      if(!/^[a-f0-9]{32}-[0-3]$/.test(data.id)||!['image/png','image/jpeg','image/webp'].includes(data.mime)||!CHAT_ATTACHMENT_MIME.has(data.mime)||!Number.isSafeInteger(data.size)||data.size<1||data.size>cap||typeof data.name!=='string'||data.name.length>200||chatAttachments.children.length>=Math.min(4,attachmentMaxCount))throw Error('Image limit or format refused');
      if(globalThis.__herdrLavishUpload)throw Error('Image transfer already active');
      const item=globalThis.__herdrLavishUpload={...data,bytes:new Uint8Array(data.size),offset:0};
      item.timer=setTimeout(()=>{if(globalThis.__herdrLavishUpload===item)delete globalThis.__herdrLavishUpload;},120000);
    }
    if(['uploadChunk','uploadCommit','uploadAbort'].includes(a.action)){
      const item=globalThis.__herdrLavishUpload;if(!item||item.id!==data.id)throw Error('Image transfer retired');
      if(a.action==='uploadChunk'){
        if(data.offset!==item.offset||typeof data.base64!=='string'||data.base64.length>27308||!/^[A-Za-z0-9+/]*={0,2}$/.test(data.base64))throw Error('Invalid image chunk');
        const bytes=Uint8Array.from(atob(data.base64),c=>c.charCodeAt(0));if(!bytes.length||item.offset+bytes.length>item.size)throw Error('Image overflow');item.bytes.set(bytes,item.offset);item.offset+=bytes.length;
      }else{
        if(a.action==='uploadCommit'){
          if(item.offset!==item.size)throw Error('Incomplete image');
          const b=item.bytes,m=item.mime,valid=m==='image/png'?b.slice(0,8).join(',')==='137,80,78,71,13,10,26,10':m==='image/jpeg'?b[0]===255&&b[1]===216&&b[2]===255:String.fromCharCode(...b.slice(0,4))==='RIFF'&&String.fromCharCode(...b.slice(8,12))==='WEBP';
          if(!valid)throw Error('Image signature refused');chatAttachmentController.addFiles([new File([item.bytes],item.name,{type:item.mime})]);
        }
        clearTimeout(item.timer);delete globalThis.__herdrLavishUpload;
      }
    }
    if(a.action.startsWith('upload'))return {key:sessionData.key,offset:globalThis.__herdrLavishUpload?.offset??null};
  }
  const text=(x,n=16384)=>String(x??'').slice(0,n);
  const offset=a.offset<0?Math.max(0,displayedChat.length-20):Math.min(a.offset,Math.max(0,displayedChat.length-20));
  const part=(value,id)=>{const whole=String(value??''),start=Math.min(a.pages?.[id]??0,Math.max(0,whole.length-1));return {text:whole.slice(start,start+16384),textStart:start,textLength:whole.length};};
  const rows=displayedChat.slice(offset,offset+20).map((e,index)=>({role:e.role==='agent'?'agent':'user',...part(e.text,String(offset+index)),id:text(e.prompt_id,128),kind:text(e.kind,80)}));
  const notice=[sendHint,presenceBanner,handoffBanner,outdatedBanner].filter(e=>e&&!e.hidden&&getComputedStyle(e).display!=='none').map(e=>text(e.textContent,2000)).join('\n');
  return {key:sessionData.key,revision:chatRevision,chat:rows,total:displayedChat.length,offset,
    queued:queued.slice(0,20).map((e,index)=>({id:text(e.prompt_id,128),...part(e.prompt,'q'+index),target:text(e.text,512),tag:text(e.tag,80),images:Array.isArray(e.attachments)?e.attachments.length:0})),queueTotal:queued.length,
    draft:text(chatInput.value,32768),annotation:Boolean(annotation),caps:{bytes:Math.min(10485760,attachmentMaxBytes||10485760),count:Math.min(4,attachmentMaxCount),mimes:[...CHAT_ATTACHMENT_MIME]},
    attachments:[...chatAttachments.querySelectorAll('.chat-attachment-chip')].slice(0,4).map(el=>({id:el.querySelector('[data-chat-attachment-remove]')?.getAttribute('data-chat-attachment-remove'),name:text(el.querySelector('strong')?.textContent,200),status:el.classList.contains('chat-attachment-ready')?'ready':el.classList.contains('chat-attachment-error')?'error':'uploading',error:text(el.querySelector('.chat-attachment-status')?.textContent,512)})),attachmentNotice:text(chatAttachmentNotice.textContent,1000),ended:Boolean(ended),busy:Boolean(submitQueuedPromise||pendingAcknowledgements.size||terminalSubmission?.inFlight),terminal:Boolean(terminalSubmission),presence:text(agentPresence,80),notice,
    // These banners live in the hidden vendor column. Native controls must retain recovery.
    takeover:!handoffBanner.hidden,outdated:!outdatedBanner.hidden};
}
class LavishAdapter{
  constructor(cdp,tab){this.cdp=cdp;this.tab=tab;this.binding=null;this.token=randomBytes(32).toString('hex');}
  current(){return this.binding&&!this.tab.closed&&this.tab.session===this.binding.session&&this.tab.url===this.binding.url&&(this.tab.loadEpoch??0)===this.binding.epoch;}
  async attach(url,key){
    const u=new URL(url);if(!['http:'].includes(u.protocol)||!['127.0.0.1','localhost','[::1]'].includes(u.hostname)||u.username||u.password||u.pathname!==`/session/${key}`)throw Error('Invalid Lavish origin');
    const health=await fetch(`${u.origin}/health`,{redirect:'error',signal:AbortSignal.timeout(2000)});
    if(!health.ok)throw Error('Lavish unavailable');
    const chunks=[];let size=0;
    for await(const chunk of health.body){size+=chunk.length;if(size>65536)throw Error('Invalid Lavish response');chunks.push(chunk);}
    const h=JSON.parse(Buffer.concat(chunks).toString('utf8'));
    if(h.app!=='lavish-axi'||h.version!==VERSION||h.ok!==true)throw Error('Lavish version unsupported');
    this.binding={url,key,session:this.tab.session,epoch:this.tab.loadEpoch??0};
    try{return await this.call('attach');}catch(e){this.binding=null;throw e;}
  }
  async restore(){
    if(!this.tab.closed&&this.tab.session)await this.cdp.send('Runtime.evaluate',{expression:'document.getElementById("herdr-lavish-content")?.remove()',returnByValue:true,timeout:200},this.tab.session);
  }
  async call(action,text='',offset=-1,pages={}){
    if(!this.current()||!['attach','read','draft','send','sendEnd','detach','annotation','uploadBegin','uploadChunk','uploadCommit','uploadAbort','attachmentRemove','attachmentRetry','queueRemove'].includes(action)||typeof text!=='string'||text.length>32768||!Number.isSafeInteger(offset)||offset< -1||offset>100000)throw Error('Lavish review retired');
    if(!pages||typeof pages!=='object'||Array.isArray(pages)||Object.keys(pages).length>40||Object.entries(pages).some(([k,v])=>!/^(?:q)?[0-9]{1,6}$/.test(k)||!Number.isSafeInteger(v)||v<0||v>5242880))throw Error('Invalid message page');
    const b=this.binding;
    const result=await this.cdp.send('Runtime.evaluate',{expression:`(${pageAction.toString()})(${JSON.stringify({action,text,offset,pages,url:b.url,key:b.key})})`,returnByValue:true,awaitPromise:true,timeout:1000},b.session);
    if(!this.current()||this.binding!==b)throw Error('Lavish review retired');
    if(result.exceptionDetails||!result.result?.value)throw Error('Lavish review unavailable; use full editor');
    return result.result.value;
  }
}
module.exports={LavishAdapter,route,VERSION,STYLE,pageAction};

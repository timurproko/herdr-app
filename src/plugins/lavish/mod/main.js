import {View,div} from 'gpui-kit';
import {v_flex,h_flex,TextareaState,Textarea} from 'gpui-base';
import {theme,shared,setShared,layout,checking,exec,appHome,readTextFile} from './host.js';
import {pluginIsEnabled} from './plugins.js';
import {U,field,button,textButton,headerTools,reveal,switchControl} from './ui.js';
import {sidebarTitle} from './sidebar-title.js';
import {panelMessage,headerTool} from './panel-kit.js';
import {changePanel,activePanelContext,panelTab} from './panel-state.js';
import {reviewFor,configureReviews} from './review-state.js';
import {ReviewConnection} from './connection.js';
import {initializeMenu,conversationOptions,renderSessionDialog} from './menu.js';
const find=(node,id)=>node?.id===id?node:(node?.children??[]).map(n=>find(n,id)).find(Boolean);
export function selectedReview(){
  if(!pluginIsEnabled('lavish')||!pluginIsEnabled('browser'))return null;
  const {pane}=activePanelContext();
  return pane?.mod==='custom-browser'?reviewFor(pane.pane,Number(shared('custom.lavish.generation'))||0):null;
}
export default class Conversation extends View{
  init(_p,cx){
    configureReviews(shared,setShared,0);
    initializeMenu(this,cx);
    this.cx=cx;this.offset=-1;this.pages={};this.drafts=new Map();this.recoveries=new Map();
    this.input=TextareaState.new({value:'',placeholder:'Write a message for the agent…',rows:4});
    this.input.on('change',()=>{if(!this.applying&&this.record&&this.current()){this.dirty=true;this.drafts.set(this.record.token,this.input.value());this.tick(cx);}});
    if(!checking()){cx.timer.every(500,cx=>this.tick(cx));this.tick(cx);}
  }
  shown(){const root=layout(),panel=find(root,'panel');return Boolean(panel&&!panel.hidden&&find(root,'panel-body')?.active==='conversation');}
  current(token=this.record?.token){return !this.closed&&this.shown()&&selectedReview()?.token===token;}
  applyDraft(text){if(this.input.value()===text)return;this.applying=true;try{this.input.set_value(text);}finally{this.applying=false;}}
  bind(record){
    if(this.record?.token===record?.token)return;
    const previous=this.record,recovery=this.recoveryDraft??(this.dirty?this.input.value():null);
    if(record&&previous&&recovery&&record.pane===previous.pane&&record.key===previous.key&&record.machine===previous.machine)this.recoveries.set(record.token,recovery);
    this.connection?.close();this.connection=null;this.options=null;this.publishResult=null;this.menuNotice=null;this.record=record;this.queuedSend=null;this.snapshot=null;this.error=null;this.readError=null;this.recoveryDraft=record?this.recoveries.get(record.token):null;this.offset=-1;this.pages={};this.dirty=false;
    this.applyDraft(record?(this.drafts.get(record.token)??''):'');
    this.dirty=Boolean(record&&this.drafts.has(record.token));
    while(this.drafts.size>8)this.drafts.delete(this.drafts.keys().next().value);
    while(this.recoveries.size>8)this.recoveries.delete(this.recoveries.keys().next().value);
  }
  tick(cx=this.cx){
    if(this.closed||!this.shown())return;
    const record=selectedReview();this.bind(record);
    if(!record||this.busy||this.controlBusy||Date.now()<(this.retryAt??0))return;
    this.exchange(this.dirty?'draft':'read',cx);
  }
  exchange(action,cx=this.cx,capturedText=null){
    if(!this.current()||this.busy)return;
    const record=this.record,token=record.token,text=capturedText??this.input.value();
    if(action!=='read'&&text.length>16000){this.error='Messages in the native field are limited to 16,000 characters. Shorten this draft or use the full editor.';cx.notify();return;}
    this.busy=true;this.inFlightAction=action;
    let completed=false;
    const draft=action!=='read';
    const connection=this.connection??=new ReviewConnection(record,cx,()=>this.current(token));
    cx.spawn(async cx=>{
      try{
        const result=await connection.request(action,draft?text:'',this.offset,this.pages);
        if(!this.current(token))return;
        if(result.key!==record.key)throw Error('Wrong review');
        if(this.snapshot&&result.revision<this.snapshot.revision)return;
        // Read recovery must not dismiss an explicit action's failure.
        this.snapshot=result;this.readError=null;this.retryAt=0;
        if(this.recoveryDraft&&result.draft===this.recoveryDraft){this.recoveryDraft=null;this.recoveries.delete(token);}
        // Never let an older read/write receipt replace text typed while it was in flight.
        if(draft&&this.input.value()===text){this.dirty=false;this.drafts.delete(token);}
        if(!this.dirty){this.applyDraft(result.draft);if(!this.recoveryDraft)this.drafts.delete(token);}completed=true;
      }catch{
        if(this.current(token)){
          if(draft)this.error??='The operation did not finish. Feedback may already be queued or sent. Check the queue/history before an explicit retry.';
          else this.readError='Could not read this review. Keep the tab open; reconnecting.';
          if(draft&&this.input.value()===text){this.recoveryDraft=text;this.recoveries.set(token,text);this.drafts.delete(token);this.dirty=false;}
          this.retryAt=Date.now()+2000;this.connection=null;
        }
      }finally{
        this.busy=false;this.inFlightAction=null;
        const pending=this.queuedSend;this.queuedSend=null;
        if(pending&&pending.token===token&&this.current(token)){
          if(completed&&!this.snapshot?.ended&&!this.snapshot?.busy&&!this.snapshot?.takeover&&!this.snapshot?.outdated&&!(this.snapshot?.terminal&&(!pending.end||pending.text)))this.exchange(pending.end?'sendEnd':'send',cx,pending.text);
          else this.error='This Send was not dispatched while the review was updating. Check its queue, then try again.';
        }
        cx.notify();
      }
    });
  }
  async control(work,cx=this.cx,{editable=true}={}){
    if(!this.current()||this.controlBusy||this.queuedSend||!this.snapshot||this.snapshot.busy||editable&&(this.snapshot.ended||this.snapshot.terminal||this.snapshot.takeover||this.snapshot.outdated))return false;
    const token=this.record.token,record=this.record;this.controlBusy=true;this.error=null;cx.notify();
    try{
      while(this.busy){if(!['read','draft'].includes(this.inFlightAction))throw Error('Wait for the current operation');await cx.sleep(25);if(!this.current(token))throw Error('Review changed');}
      const connection=this.connection??=new ReviewConnection(record,cx,()=>this.current(token));
      const ask=async(action,data={})=>{if(!this.current(token))throw Error('Review changed');const result=await connection.request(action,JSON.stringify(data));if(!this.current(token)||result.key!==record.key)throw Error('Review changed');return result;};
      await work(ask,token);return true;
    }catch{if(this.current(token))this.error='The action did not finish. Check the current review before an explicit retry.';return false;}
    finally{this.controlBusy=false;if(this.current(token))this.tick(cx);cx.notify();}
  }
  action(action,data,cx=this.cx){cx.spawn(async cx=>{await this.control(async ask=>{await ask(action,data);},cx);});}
  attachImages(cx=this.cx){
    cx.spawn(async cx=>{await this.control(async(ask,token)=>{
      let selection;
      const command=(name,value)=>exec('node',[`${appHome()}/.customizations/runtime/lib/lavish/files.cjs`,name,appHome(),value],{on:null,timeout:name==='pick'?150000:10000,current:()=>this.current(token)});
      try{
        const result=await command('pick',JSON.stringify(this.snapshot.caps??{}));if(result.code!==0)throw Error('Selection failed');selection=JSON.parse(result.stdout);
        if(selection.cancelled)return;if(!/^[a-f0-9]{32}$/.test(selection.id)||!Array.isArray(selection.files)||selection.files.length>4)throw Error('Invalid selection');
        for(const [index,file]of selection.files.entries()){
          if(file.id!==selection.id+'-'+index||!Number.isSafeInteger(file.chunks)||file.chunks<1||file.chunks>512)throw Error('Invalid selection');
          await ask('uploadBegin',file);
          try{for(let n=0;n<file.chunks;n++){if(!this.current(token))throw Error('Review changed');const raw=await readTextFile(`${appHome()}/data/lavish/selections/${selection.id}/${index}-${n}.json`);if(typeof raw!=='string'||raw.length>30000)throw Error('Invalid image chunk');await ask('uploadChunk',JSON.parse(raw));}await ask('uploadCommit',{id:file.id});}
          catch(error){if(this.current(token))await ask('uploadAbort',{id:file.id}).catch(()=>{});throw error;}
        }
      }finally{if(selection?.id&&/^[a-f0-9]{32}$/.test(selection.id))await exec('node',[`${appHome()}/.customizations/runtime/lib/lavish/files.cjs`,'cleanup',appHome(),selection.id],{on:null,timeout:10000}).catch(()=>{});}
    },cx);});
  }
  dismissError(token=this.record?.token){if(this.current(token)){this.error=null;this.cx.notify();}}
  send(end,cx=this.cx){
    if(this.controlBusy||!this.snapshot||this.snapshot.ended||this.snapshot.takeover||this.snapshot.outdated||this.snapshot.busy||!this.current())return;
    if(this.busy){
      // Admit one explicit gesture behind an existing read/draft flight, never replay a send.
      if(['read','draft'].includes(this.inFlightAction)&&!this.queuedSend){this.error=null;this.queuedSend={end,token:this.record.token,text:this.input.value()};cx.notify();}
      return;
    }
    this.error=null;this.exchange(end?'sendEnd':'send',cx);
  }
  textPages(t,row,id){
    const start=row.textStart??0,length=row.textLength??row.text.length;
    if(start===0&&length<=16384)return div();
    const token=this.record?.token;
    const page=(offset,cx)=>{if(!this.current(token)||this.record?.token!==token)return;this.pages=Object.fromEntries([...Object.entries(this.pages).filter(([key])=>key!==id),[id,offset]].slice(-40));this.tick(cx);};
    return h_flex().gap(8)
      .when(start>0,el=>el.child(textButton(t,`conversation-text-prev-${id}`,'Previous text',null,(_e,cx)=>page(Math.max(0,start-16384),cx))))
      .when(start+row.text.length<length,el=>el.child(textButton(t,`conversation-text-next-${id}`,'More text',null,(_e,cx)=>page(start+16384,cx))));
  }
  async close(){this.closed=true;await this.connection?.close();}
  render(cx){
    const t=theme(),s=this.snapshot,valid=this.current(),ready=valid&&!this.controlBusy&&s&&!s.ended&&!s.takeover&&!s.outdated&&!s.busy&&!this.queuedSend&&(!this.busy||['read','draft'].includes(this.inFlightAction));
    const rows=s?.chat??[],queue=s?.queued??[],token=this.record?.token,source=panelTab(),recovery=this.recoveryDraft;
    const captured=()=>this.current(token)&&this.record?.token===token;
    return v_flex().id('lavish-conversation').relative().size_full().min_h(0).rounded(8).overflow_hidden().bg(t.background).border_1().border_color(t.input).text_color(t.foreground).text_size(U.font)
      .child(h_flex().id('conversation-header').h(U.section).flex_none().pl(4).pr(U.gutter).gap(U.gap).items_center().bg(t.surface).border_b(1).border_color(t.border)
        .on_hover((over,cx)=>{this.hovered=over;cx.notify();})
        .child(sidebarTitle(t,'conversation','conversation-title',this)).child(div().flex_1())
        .child(headerTools(h_flex()).child(conversationOptions(this,t,cx)).child(reveal(headerTool(t,{id:'conversation-close',icon:'mods/custom-pane/close.svg',label:'Close Conversation',enabled:this.hovered,onClick:()=>changePanel({open:false},source)}),this.hovered))))
      .child(h_flex().id('conversation-mode-row').h(40).flex_none().px(8).gap(8).items_center().border_b(1).border_color(t.border)
        .child(div().text_size(U.meta).child('Annotate')).child(div().flex_1())
        .child(switchControl(t,'conversation-annotate',Boolean(s?.annotation),(_e,cx)=>{if(captured())this.action('annotation',{enabled:!s.annotation},cx);},{enabled:ready&&!s?.terminal&&!this.busy,label:'Annotate'})))
      .child(v_flex().id('conversation-scroll').flex_1().min_h(0).overflow_y_scrollbar().p(8).gap(8)
        .when(!s,el=>el.child(panelMessage(t,'conversation-loading',{loading:valid,text:valid?'Loading':'Select an available Lavish review'})))
        .when(Boolean(s?.offset>0),el=>el.child(textButton(t,'conversation-earlier','Earlier messages',null,(_e,cx)=>{if(!captured())return;this.offset=Math.max(0,s.offset-20);this.pages={};this.tick(cx);})))
        .children(rows.map((row,index)=>v_flex().id(`conversation-message-${s.offset+index}`).flex_none().p(8).gap(4).rounded(U.radius).bg(t.surface)
          .child(div().text_size(U.meta).text_color(t.dim).child(row.role==='agent'?'Agent':'You'))
          .child(div().text_size(U.meta).child(row.text)).child(this.textPages(t,row,String(s.offset+index)))))
        .when(Boolean(s&&s.offset+rows.length<s.total),el=>el.child(textButton(t,'conversation-later','Later messages',null,(_e,cx)=>{if(!captured())return;this.offset=s.offset+20;this.pages={};this.tick(cx);})))
        .when(Boolean(s&&s.total===0&&queue.length===0),el=>el.child(panelMessage(t,'conversation-empty',{text:'Agent has not sent a message yet. Write below to start.'})))
        .children(queue.map((row,index)=>v_flex().id(`conversation-queued-${index}`).flex_none().p(8).gap(4).rounded(U.radius).bg(t.surface)
          .child(div().text_size(U.meta).text_color(t.dim).child('Queued · '+(row.target||row.tag||'Message')+(row.images?' · '+row.images+' image(s)':''))).child(div().text_size(U.meta).child(row.text)).child(this.textPages(t,row,'q'+index))
          .child(textButton(t,`conversation-remove-note-${index}`,'Remove',null,(_e,cx)=>{if(captured())this.action('queueRemove',{id:row.id},cx);},{enabled:ready&&!this.busy}))))
        .when(Boolean(s?.queueTotal>queue.length),el=>el.child(panelMessage(t,'conversation-queue-cap',{text:'More queued feedback is available in the full editor.'}))))
      .child(v_flex().id('conversation-composer').flex_none().p(8).gap(8).border_t(1).border_color(t.border)
        .when(Boolean(this.error||this.readError||this.menuNotice||s?.notice||s?.ended),el=>el.child(div().text_size(U.meta).text_color(t.muted).child(this.error||this.readError||this.menuNotice||(s.ended?'Session ended':s.notice))))
        .when(Boolean(this.error),el=>el.child(textButton(t,'conversation-dismiss-error','Dismiss error',null,()=>this.dismissError(token))))
        .when(Boolean(s&&!s.notice&&!s.ended),el=>el.child(div().text_size(U.meta).text_color(t.dim).child(({working:'Agent is working…',listening:'Agent listening',external:'External listener active',waiting:'No agent is listening'})[s.presence]??'')))
        .when(Boolean(this.recoveryDraft),el=>el.child(v_flex().gap(4)
          .child(div().text_size(U.meta).text_color(t.muted).child('Unconfirmed text: '+this.recoveryDraft))
          .child(textButton(t,'conversation-restore-draft','Restore this draft',null,(_e,cx)=>{if(!captured()||this.recoveryDraft!==recovery)return;this.applyDraft(recovery);this.recoveryDraft=null;this.recoveries.delete(this.record.token);this.dirty=true;this.tick(cx);}))))
        .child(field(t,Textarea.new(this.input).id('conversation-message').w_full().disabled(Boolean(!valid||s?.ended||s?.terminal||s?.takeover||s?.outdated)).accessibility_label('Message for the agent')).w_full().h(104).flex_none())
        .children((s?.attachments??[]).map(item=>h_flex().gap(8).items_center()
          .child(div().flex_1().text_size(U.meta).child(item.name+' · '+(item.error||item.status)))
          .when(item.status==='error',el=>el.child(textButton(t,`conversation-retry-${item.id}`,'Retry',null,(_e,cx)=>{if(captured())this.action('attachmentRetry',{id:item.id},cx);},{enabled:ready&&!this.busy})))
          .child(textButton(t,`conversation-remove-${item.id}`,'Remove',null,(_e,cx)=>{if(captured())this.action('attachmentRemove',{id:item.id},cx);},{enabled:ready&&!this.busy}))))
        .when(Boolean(s?.attachmentNotice),el=>el.child(div().text_size(U.meta).text_color(t.muted).child(s.attachmentNotice)))
        .child(h_flex().gap(8).items_center().child(textButton(t,'conversation-attach','Attach images',null,(_e,cx)=>{if(captured())this.attachImages(cx);},{enabled:ready&&!s?.terminal&&!this.busy})).child(div().flex_1())
          .child(button(t,'conversation-send-end','Send & End',(_e,cx)=>{if(captured())this.send(true,cx);},{enabled:ready,danger:true}))
          .child(button(t,'conversation-send','Send to Agent',(_e,cx)=>{if(captured())this.send(false,cx);},{enabled:ready&&!s?.terminal,primary:true}))))
      .when(Boolean(this.dialog),el=>el.child(v_flex().id('conversation-session-sheet').absolute().inset_0().p(12).bg(t.background).justify_center().items_center().child(renderSessionDialog(this,this.dialog,this.dialog.close))));
  }
}

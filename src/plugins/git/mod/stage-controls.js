// Git stage/verdict chips, their shared width probe and the guarded
// related-agent commands. Actions re-resolve live targets when invoked.
import { div } from 'gpui-kit';
import { v_flex, h_flex } from 'gpui-base';
import { U, subtleActionFill } from './ui.js';
import { exec, run, window, settings } from './host.js';
import { location } from './location.js';
import { stageColor } from './label-colors.js';
import { MANAGED_STAGES, stageLabels, pullLabelSnapshot, projectPullLabels } from './pulls.js';
import { STAGE_CONTROL_OFFSET, folderKey, key } from './view-shared.js';

export function beginAgentMotion(self,pr,press,agent,cx,controlOffset=6) {
  if(!agent?.address || press?.number!==pr.number || Date.now()-press.at>=2000)return false;
  let clicked=pr,snapshot=self.pullPresentation;
  if(pr.key) {
    const window=self.selectedTaskWindow;if(!window || !agent.cwd)return false;
    const items=window.range().items;if(!items.some(item=>item.key===pr.key))return false;
    let top=4-window.offset;
    const backdrop=items.map(item=>{
      const value={...item,top,count:window.repositoryCounts?.get(item.repo)?.value};top+=item.height+item.gap;return value;
    });
    clicked={...pr,key:undefined,repo:undefined};
    snapshot={context:self.context,state:self.view,rows:[clicked],pinned:null,arrival:true,originKey:pr.key,backdrop};
  }
  const repo=pr.repo??self.repo?.name;
  if(!self.pinMotion?.start(snapshot,clicked,press,{source:location().terminal,target:agent.address,folder:folderKey(agent),repo,controlOffset,pinTop:4},cx))return false;
  if(pr.key) {
    // Only presentation is carried from the verified task PR. The destination
    // still reads its own repository inventory/counts and resolves selection.
    self.repo={name:repo,owner:repo.split('/')[0],url:`https://github.com/${repo}`};
    self.relatedPull=clicked;self.commitRepository();
  }
  cx.notify();return true;
}

export function stageDescriptor(self,pr,rowContext) {
  // Only assigned managed labels create a displayed stage. Owner/round
  // metadata may decorate that stage, never invent one for an unlabelled PR.
  if(!pr.stage)return null;
  const stage=pr.stage;
  const frame=rowContext?.frame??self.agentPresentation;
  const role=stage==='review'?'review':'build',repo=pr.repo??rowContext?.repository?.repo?.name??self.repo?.name,context=rowContext?.context??self.context;
  const scope=self.aggregate?.context?.scope;
  const target=role && pr.key?(pr.stage&&self.aggregate?.stagePresentation?self.aggregate.stagePresentation(pr,role,self.agentLinks,frame):self.aggregate?.stageTarget?.(pr,role,self.agentLinks,frame)):null;
  const agent=role?(pr.key?target?.agent:self.agentLinks?.related?.(pr,repo,location(frame).terminal,role,undefined,frame)):null;
  const available=agent?.availability==='live';
  const round=role==='build'?agent?.crew?.round:null;
  const label=stageLabels({...pr,stage}).find(label=>label.stage);
  if(!label)return null;
  // Crew publishes the current round (starts at 1), not completed reviews.
  const caption=stage==='build'&&round>1?`Build ${round}`:label.name;
  return {stage,role,repo,context,scope,target,agent,available,round,label:{...label,name:caption}};
}

export function stageInteraction(self,element,t,pr,interactive,probe,descriptor) {
  if(!descriptor)return element;
  const {role,repo,context,scope,target,agent,available}=descriptor;
  const reason=!role||available?null:agent?.availability==='disconnected'?`on ${agent.on}, not connected`
    :agent?.availability==='ended'?(role==='review'?'reviewer ended without a verdict':`build agent ended${pr.checks?.state?` - CI ${pr.checks.state}`:''}`)
    :role==='review'?'reviewer unavailable':'build agent unavailable';
  const activate=(_event,cx)=>{
    cx.stop_propagation();const press=self.agentPress;self.agentPress=null;
    if(self.context!==context || !self.shown())return;
    if(!role){self.openPull(pr);return;}
    if(!available)return;
    if(pr.key) {
      const latest=self.aggregate?.entries?.get(pr.key)?.pr;
      if(descriptor.verdict && latest?.review!==descriptor.verdict)return;
      if(!pr.stage && (!latest || !['open','draft'].includes(latest.state)))return;
      self.aggregate?.focus(pr,target,scope,self.agentLinks,current=>self.beginAgentMotion(pr,press,current.agent,cx,STAGE_CONTROL_OFFSET));return;
    }
    if(key()!==context || self.repo?.name!==repo)return;
    const current=self.agentLinks?.related?.(pr,repo,location().terminal,role);
    if(current?.key!==agent.key || current.availability!=='live')return;
    const latest=[...(self.pulls?.open??[]),...(self.pulls?.closed??[]),self.relatedPull].find(row=>row?.number===pr.number);
    if(!pr.stage && (!latest || !['open','draft'].includes(latest.state)))return;
    const accepted=projectPullLabels(latest,repo,pullLabelSnapshot(exec,self.readEpoch(false)),{on:self.on});
    if(accepted && (accepted.stage!==pr.stage || descriptor.verdict && accepted.review!==descriptor.verdict))return;
    self.beginAgentMotion(pr,press,current,cx,STAGE_CONTROL_OFFSET);
    run('agent.focus',{terminal:current.address});
  };
  // Do not send inert conditional builders across the native bridge for
  // every visible/probe verdict. Keep the same elements and interactions.
  if(!probe&&role&&!available)element.opacity(0.45).cursor_default().accessibility_label(`${descriptor.verdictCaption?`${descriptor.verdictCaption}. `:''}${reason}`);
  if(interactive)element.on_mouse_down('left',(event,cx)=>{
    cx.stop_propagation();
    if(available)self.agentPress={number:pr.number,position:event.position,bounds:event.bounds,at:Date.now()};
  }).on_click(activate);
  if(interactive&&(!role||available))element.role('button').tab_index(0)
    .accessibility_label(`${descriptor.verdictCaption?`${descriptor.verdictCaption}. `:''}${role?`Open ${role==='review'?'reviewer':'build agent'} for ${self.repositoryDisplayName(repo)} #${pr.number}`:`Open pull request #${pr.number}`}`)
    .on_key_down((event,cx)=>{if(['enter','space',' '].includes(event.key)){self.agentPress=null;activate(event,cx);}})
    .cursor_pointer().hover(s=>s.bg(subtleActionFill(t))).focus(s=>s.bg(subtleActionFill(t)));
  return element;
}

export function stageBoxStyle(self) {
  const look=self.agentPresentation?.settings??settings();
  return JSON.stringify([look.zoom>0?look.zoom:1,look.ui_font_family??'',look.ui_font_size??'',U.meta]);
}

export function stageBoxWidth(self) {
  return self.stageBoxWidths?.get(self.stageBoxStyle())??0;
}

export function stageBoxProbe(self) {
  const zoom=self.renderZoom(),style=self.stageBoxStyle();
  self.stageBoxWidths??=new Map();
  if(self.stageBoxWidths.has(style))return null;
  // Only actual stages and normal rounds set the common width. Verdicts
  // and rare huge rounds must never reserve space in every other PR row.
  const captions=[...MANAGED_STAGES.map(stage=>stage.name),...Array.from({length:98},(_,i)=>`Build ${i+2}`)];
  return h_flex().id(`pr-stage-box-probes-${style}`).absolute().left(0).top(0).w(0).h(0).overflow_hidden().invisible()
    .child(v_flex().id(`pr-stage-box-measure-${style}`).flex_none().items_start().text_size(U.meta).line_height('18px')
      .children(captions.map(caption=>div().h(18).px(6).flex_none().whitespace_nowrap().child(caption)))
      .on_size_change((size,cx)=>{
        if(!(size.width>0)||self.stageBoxStyle()!==style||!self.shown())return;
        if(self.stageBoxWidths.get(style)===size.width/zoom)return;
        self.stageBoxWidths.set(style,size.width/zoom);
        if(self.stageBoxWidths.size>8)self.stageBoxWidths.delete(self.stageBoxWidths.keys().next().value);
        cx.notify();
      }));
}

export function stageChip(self,t,pr,interactive=true,probe=false,descriptor=self.stageDescriptor(pr)) {
  if(!descriptor)return null;
  const color=stageColor(t,descriptor.label.color);
  const width=self.stageBoxWidth(),caption=descriptor.label.name;
  const text=div().h(18).min_w(0).overflow_hidden().whitespace_nowrap().child(caption);
  const element=div().id(`${probe?'probe-':interactive?'':'swap-'}pr-stage-${pr.key??pr.number}`)
    .h(18).w(width||12).px(6).flex_none().flex().items_center().justify_center().rounded(U.insetRadius)
    .bg(t.raised).text_color(color).text_size(U.meta).overflow_hidden();
  // Rare long rounds use the existing caption element, not a hidden probe.
  // Measure its intrinsic width while the fixed parent clips the overflow.
  if(descriptor.round>99&&!probe){
    const style=self.stageBoxStyle(),zoom=self.renderZoom(),key=`${style}\0${caption}`;
    text.id(`${interactive?'':'swap-'}pr-stage-caption-${pr.key??pr.number}-${JSON.stringify([style,caption])}`)
      .flex_none().on_size_change((size,cx)=>{
      if(self.stageBoxStyle()!==style||!self.shown()||!(size.width>0))return;
      self.stageCaptionWidths??=new Map();
      if(self.stageCaptionWidths.get(key)===size.width/zoom)return;
      self.stageCaptionWidths.set(key,size.width/zoom);
      if(self.stageCaptionWidths.size>64)self.stageCaptionWidths.delete(self.stageCaptionWidths.keys().next().value);
      cx.notify();
    });
    if(self.stageCaptionWidths?.get(key)>width-12)element.justify_start().tooltip(caption);
  }
  return self.stageInteraction(element.child(text),t,pr,interactive,probe,descriptor);
}

export function verdictChip(self,t,pr,id,caption,interactive,probe,rowContext) {
  const descriptor=self.stageDescriptor({...pr,stage:'approved'},rowContext);
  // Verdict policy stays isolated: natural-width in the left run, never a
  // stage-width input. Only the shortened Changes caption adds a full hint.
  const short=pr.review==='changes';
  const element=div().id(id).h(18).min_w(0).px(6).rounded(U.insetRadius).bg(t.raised)
    .whitespace_nowrap().text_size(U.meta).text_center().text_color(pr.review==='approved'?t.ansi2:t.ansi1).child(short?'Changes':caption);
  if(short&&!probe)element.tooltip(caption);
  return self.stageInteraction(element,t,pr,interactive,probe,{...descriptor,verdict:pr.review,verdictCaption:short?caption:null});
}

export function relatedAgentAction(self,pr,rowContext,press=null) {
  if(!['open','draft'].includes(pr.state))return null;
  const context=rowContext?.context??self.context,view=self.view;
  if(pr.key) {
    const target=self.aggregate?.target(pr,self.agentPresentation),scope=self.aggregate?.context?.scope;
    return target?cx=>{
      if(self.context!==context || self.view!==view)return;
      const latest=self.aggregate?.entries?.get(pr.key)?.pr;
      if(latest && !['open','draft'].includes(latest.state))return;
      self.aggregate.focus(pr,target,scope,undefined,current=>self.beginAgentMotion(pr,press,self.agentLinks?.liveTarget?.(current.terminal),cx,0));
    }:null;
  }
  const frame=rowContext?.frame??self.agentPresentation,repo=rowContext?.repository?.repo?.name??self.repo?.name;
  const agent=self.agentLinks?.related(pr,repo,location(frame).terminal,null,undefined,frame);
  if(!agent)return null;
  return cx=>{
    if(self.context!==context || key()!==context || self.repo?.name!==repo || self.view!==view)return;
    const latest=[...(self.pulls.open??[]),...(self.pulls.closed??[]),self.relatedPull].find(row=>row?.number===pr.number);
    if(latest && !['open','draft'].includes(latest.state))return;
    const current=self.agentLinks.related(pr,repo,location().terminal);
    if(current?.key!==agent.key)return;
    self.beginAgentMotion(pr,press,current,cx,0);
    run('agent.focus',{terminal:current.address});
  };
}

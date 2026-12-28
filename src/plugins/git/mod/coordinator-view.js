// Coordinator (tasks/All) panel tree, enrollment and setup footers.
import { div, svg } from 'gpui-kit';
import { v_flex, h_flex } from 'gpui-base';
import { topFade, bottomFade } from './scroll-fade.js';
import { U, panelHeaderTools, panelStrip, reveal, subtleActionFill } from './ui.js';
import { settings } from './host.js';
import { location } from './location.js';
import { GitNotices } from './notices.js';
import { EnrollmentPicker } from './enrollment-picker.js';
import { noticeCard, noticeFooter } from './notice-footer.js';
import { panelPin } from './panel-pin.js';
import { openSettings } from './settings-dialog.js';
import { headerTool } from './panel-kit.js';
import * as panelKit from './panel-kit.js';
import { changePanel } from './panel-state.js';
import { sidebarPanelEnabled } from './plugins.js';
import { sidebarTitle } from './sidebar-title.js';
import { LIST_INSET, settingsOf, key } from './view-shared.js';

export function enrollmentPresentation(self,snapshot) {
  const aggregate=self.aggregate,context=aggregate?.frameContext(snapshot,true);
  if(!self.shown(snapshot) || !context || context.stale || context.scope!==aggregate.context?.scope)return null;
  const notice=self.notices?.presentation(snapshot?.repositoryOrder??aggregate.repositories(snapshot),snapshot?.noticeConfiguration);
  if(!notice)return null;
  return {choices:notice.choices,key:JSON.stringify([context.scope,{...location(snapshot),cwd:null},self.view,snapshot?.providerEpoch??self.readEpoch(false),notice.key])};
}

export function syncCoordinatorNotices(self,cx,frame) {
  const aggregate=self.aggregate,noticeContext=self.context,scope=aggregate.context.scope;
  const repositories=aggregate.repositories(frame);
  self.notices??=new GitNotices();
  const demand={enabled:self.shown(frame)&&!aggregate.context.stale,repositories,configuration:frame?.noticeConfiguration,
    isRelevant:repo=>self.shown()&&self.aggregate===aggregate&&self.context===noticeContext
      && (aggregate.hasNoticeRepository?.(scope,repo)??true)};
  let setup=false;
  for(const repository of repositories.length?repositories:[null])if(self.notices.sync(cx,{...demand,repository})==='setup')setup=true;
  self.panelNotice=setup?'setup':null;
}

export function renderAggregate(self,cx,t,catchingUp=false) {
  // Dedupe only within this snapshot; unacknowledged probes retry next frame.
  self.pullTextPending = new Set();
  if (self.pullTextScope!==self.context) {self.pullTextRequests=new Map();self.pullTextScope=self.context;}
  const frame=self.agentPresentation,projection=frame?.coordinator;
  const aggregate=projection?.aggregate??self.aggregate,context=projection?.context??aggregate.context,scope=context.scope;
  const hasInventory=[...aggregate.entries.values()].some(e=>e.pr),warm=aggregate.hasPresentation??hasInventory;
  const verificationHint='Fleet status is unverified; actions are paused until fresh verification' + (context.verification
    ? `\n${context.verification.reason} at ${new Date(context.verification.at).toISOString()} (generation ${context.verification.generation})` : '');
  // Membership is cross-tab: enrollment and updates must retain hidden sections.
  const repositories=frame?.repositoryOrder??aggregate.repositories(frame);
  if(frame)frame.repositoryOrder=repositories;
  const sections=self.repositorySections(frame);
  const waiting=Boolean(context.stale || aggregate.waiting);
  if(self.repositoryNameSizes){
    const ids=new Set(repositories.map(repo=>`task-repo-name-${scope}-${repo}`));
    for(const id of self.repositoryNameSizes.keys())if(!ids.has(id))self.repositoryNameSizes.delete(id);
  }
  const cold=self.aggregateCold();
  const readNotices=sections.filter(section=>!section.rows.length || !self.foldedRepositories.has(section.repo))
    .map(section=>({id:`task-error-${section.repo}`,text:section.error,repository:section.repo,error:true}));
  if(aggregate.loadingNotice&&!readNotices.some(notice=>notice.text))readNotices.push({id:'git-task-read-error',text:aggregate.loadingNotice,error:true});
  const footer=self.readNoticeFooter(t,readNotices);
  const paging=self.taskSections(sections,scope), taskWindow=paging.window, taskZoom=taskWindow.zoom, taskZoomSequence=taskWindow.zoomSequence??0;
  taskWindow.renderSerial=(taskWindow.renderSerial??0)+1;
  self.applyTaskAnchor(taskWindow,scope,cx);
  self.scheduleTaskLayout(taskWindow,scope,cx);
  const anchor=taskWindow.correction??taskWindow.anchorMarker;
  const setup=!projection?.transition && self.shown(frame) && !context.stale && self.panelNotice==='setup'
    && (frame?.noticeScope==null || frame.noticeScope===self.notices?.scope);
  self.enrollmentPicker ??= new EnrollmentPicker({focus:self.enrollmentFocus,triggerFocus:self.enrollmentTriggerFocus,current:()=>self.enrollmentPresentation(),displayName:repo=>self.repositoryDisplayName(repo),
    onChoose:repository=>openSettings({section:'plugins',plugin:'git',pluginSection:'repository',pluginSearch:repository})});
  const enrollment=self.enrollmentPicker.render(t,setup||projection?.transition?null:self.enrollmentPresentation(frame),settingsOf(frame).zoom);
  // Changed revealed check rows can require a turn even when topology and
  // the source identity are unchanged. Only the signal crosses paint.
  if(!projection?.transition && frame) {
    const demand=JSON.stringify([scope,aggregate.presentationGeneration,self.view,taskWindow.selectionGeneration,repositories,
      paging.revealedRows.map(pr=>[pr.key,pr.state,pr.checkSummary,pr.checksKnown,pr.checks?.pending])]);
    if(self.paintedSafetyDemand!==demand) {self.paintedSafetyDemand=demand;self.entryAdapter.request(cx);}
  }
  const loading=projection?.transition||context.loading||self.panelLoading(frame);
  return v_flex().id('changes').relative().size_full().min_h(0).on_size_change((size,view)=>self.measureNoticePanel(size,view)).rounded(8).overflow_hidden().bg(t.background).border_1().border_color(t.input).text_color(t.foreground).text_size(U.font)
    .child(self.renderPart('panel-header',()=>h_flex().id('changes-header').relative().bg(t.surface).h(U.section).flex_none().pl(4).pr(U.gutter).gap(U.gap).items_center().border_b(1).border_color(t.border)
      .on_hover((hovered,view)=>{self.headerHovered=hovered;view.notify();})
      .child(sidebarTitle(t,'changes','git-title',self,frame))
      .child(panelHeaderTools(h_flex().id('git-actions').bg(t.surface),{
        refresh:self.refreshTool(t,{id:'git-refresh',icon:'mods/custom-changes/refresh.svg',label:'Refresh',busy:catchingUp,spinning:false,keyboard:true,pointerEnabled:self.headerHovered,
          owner:self,scope:self.context,enabled:true,size:U.insetControl,iconSize:U.tinyIcon,radius:U.insetRadius,color:t.dim,hover:subtleActionFill(t),
          onClick:(_e,view)=>{if(aggregate.context?.scope===scope)self.requestRefresh(view);}}),
        pin:reveal(panelPin(t,{id:'git-pin',enabled:self.headerHovered,frame}),self.headerHovered),
        close:reveal(headerTool(t,{id:'git-close',icon:'mods/custom-pane/close.svg',label:'Close Git panel',enabled:self.headerHovered,onClick:()=>changePanel({open:false})}),self.headerHovered)}))))
    .child(self.renderPart('panel-views',()=>panelStrip(t,h_flex().id('git-views'))
      .child(self.segment(t,'git-view-open','Open',self.view==='open',view=>self.setView('open',view)))
      .child(self.segment(t,'git-view-closed','Closed',self.view==='closed',view=>self.setView('closed',view)))
      .child(div().flex_1()).child(self.disclosureButton(t,self.agentPresentation))))
    .when(cold,el=>el.child(div().id('git-task-waiting').flex_none().pt(4).px(LIST_INSET)
      .child(self.loadingMessage(t,sections.length?'git-task-loading':'git-task-empty')
        .when(context.stale,message=>message.tooltip(verificationHint)))))
    .child(self.renderPart('coordinator-list',()=>v_flex().id('task-pulls-scroll').relative().flex_1().min_h(0).overflow_hidden()
      .child(v_flex().id(`task-pulls-frame-${scope}-${self.view}-${taskWindow.measurement}`).relative().flex_1().min_h(0).overflow_hidden()
        .on_size_change((size,cx)=>self.taskMeasure(taskWindow,scope,'viewport',size,cx))
        .on_scroll_wheel((event,cx)=>self.taskViewportMotion(taskWindow,scope,event,'wheel',cx))
        .on_mouse_move((event,cx)=>self.taskViewportMotion(taskWindow,scope,event,'move',cx))
        .child(v_flex().id(`task-pulls-list-${scope}-${self.view}${taskWindow.chunk?`-${taskWindow.chunk}`:''}`).flex_1().min_h(0).overflow_y_scrollbar()
          .when(Boolean(taskWindow.handle),el=>el.track_scroll(taskWindow.handle))
          .child(v_flex().id(`task-pulls-content-${taskWindow.measurement}-${taskWindow.zoom}-${taskZoomSequence}`).w_full().flex_none().py(4).px(LIST_INSET)
            .on_size_change((size,cx)=>{if((taskWindow.zoomSequence??0)===taskZoomSequence)self.taskMeasure(taskWindow,scope,'content',size,cx,taskZoom);})
            .on_scroll_wheel(event=>taskWindow.metrics.contentMotion(event,'wheel'))
            .on_mouse_move(event=>taskWindow.metrics.contentMotion(event,'move'))
            .children(paging.sections.map(section => self.renderPart(`repository-section:${section.repo}`,()=>self.repositorySection(t, section, scope,taskWindow))))
            .when(taskWindow.canTurn,el=>el.child(div().id('task-pulls-more').h(28).flex_none().px(8).text_size(U.meta).text_color(t.dim).cursor_pointer().role('button')
              .accessibility_label(taskWindow.more?'Show more task pull requests':'Show first task pull requests again')
              .tooltip(taskWindow.more?'Show the next mounted batch':'Return to the first mounted batch')
              .on_click((_event,cx)=>self.nextTaskChunk(taskWindow,scope,cx)).child('Show more')))
            .when(!sections.length && !aggregate.loadingNotice && !aggregate.deferredUnknown && (!waiting || warm),el=>el.child(self.bodyMessage(t,'git-task-empty',`No ${self.view} pull requests`))))
          .when(Boolean(anchor),el=>el.child(div().id('task-pulls-anchor').absolute().left(0).w(1).h(1)
            .top(anchor.to+(anchor.to>anchor.from?taskWindow.viewport-1:0)))))
        .when(taskWindow.metrics.moreAbove,el=>el.child(topFade(taskWindow.metrics,'task-pulls-list',t.background,{left:LIST_INSET,right:LIST_INSET})))
        .when(taskWindow.metrics.moreBelow,el=>el.child(bottomFade(taskWindow.metrics,'task-pulls-list',t.background,{left:LIST_INSET,right:LIST_INSET}))))))
    .when(setup,el=>el.child(self.liveCIInfo(t)))
    .when(Boolean(enrollment),el=>el.child(enrollment))
    .when(Boolean(footer),el=>el.child(footer))
    .when(self.syncLoadingLine(loading && !cold,cx,cold,frame),el=>el.child(self.loadingLine(t,cx).top(U.section)));
}

export function ordinaryEnrollmentKey(self,repository,snapshot) {
  if(!repository || !self.shown(snapshot) || !(snapshot?.panelEnabled??sidebarPanelEnabled('changes')) || self.context?.startsWith('tasks:') || self.repo?.name?.toLowerCase()!==repository.toLowerCase())return null;
  const notice=self.notices?.presentation?.([repository],snapshot?.noticeConfiguration);
  if(!notice?.choices.includes(repository.toLowerCase()))return null;
  return JSON.stringify([self.context,location(snapshot),snapshot?.providerEpoch??self.readEpoch(false),notice.key]);
}

export function liveCIInfo(self,t,kind='setup',capturedRepository=null) {
  if(kind==='repository') {
    const repository=capturedRepository ?? self.repo?.name ?? null,id=capturedRepository ? `git-live-ci-${capturedRepository}` : 'git-live-ci';
    const key=self.ordinaryEnrollmentKey(repository,self.agentPresentation);
    const activate=(_event,cx)=>{
      cx.stop_propagation();
      if(key && self.ordinaryEnrollmentKey(repository)===key)openSettings({section:'plugins',plugin:'git',pluginSection:'repository',pluginSearch:repository});
    };
    return panelKit.sidebarFooterSurface(`${id}-footer`,{panel:true}).border_t(1).border_color(t.border)
      .child(panelKit.sidebarFooterRow(t,{id:`${id}-title`,label:'Add this repo'})
        .tab_index(0).when(Boolean(self.enrollmentTriggerFocus),el=>el.track_focus(self.enrollmentTriggerFocus))
        .on_key_down((event,cx)=>{if(['enter','space',' '].includes(event.key))activate(event,cx);})
        .on_click(activate)
        .child(svg('mods/custom-workspace-chrome/plus.svg').id(`${id}-icon`).size(U.smallIcon).flex_none())
        .child(div().min_w(0).whitespace_nowrap().child('Add this repo')));
  }
  const text='Set up Git in';
  const id=capturedRepository ? `git-live-ci-${capturedRepository}` : 'git-live-ci';
  return noticeFooter(t,`${id}-footer`,[noticeCard(t,id,
    h_flex().id(`${id}-title`).flex_1().min_w(0).flex_wrap().items_center().gap_x(3).text_size(U.meta).font_normal().text_color(t.dim)
          .child(div().min_w(0).max_w_full().whitespace_normal().child(text))
          .child(div().id(`${id}-settings`).text_color(t.accent).underline().cursor_pointer().role('button')
            .accessibility_label('Open Git plugin settings').hover(s => s.text_color(t.foreground))
            .on_click((_event, cx) => {
              cx.stop_propagation();
              if (!sidebarPanelEnabled('changes')) return;
              openSettings({section:'plugins',plugin:'git'});
            }).child('Settings'))).accessibility_label(`${text} Settings`)]);
}

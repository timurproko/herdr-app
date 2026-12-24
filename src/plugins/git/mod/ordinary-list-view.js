// Ordinary (single-repository) Git list: pin, scroll body, empty/loading
// messages and the read-notice footer.
import { div } from 'gpui-kit';
import { v_flex } from 'gpui-base';
import { topFade, bottomFade } from './scroll-fade.js';
import { U, PANEL_STRIP, sidebarSectionHeader, sidebarNumericSlot } from './ui.js';
import { settings } from './host.js';
import { location } from './location.js';
import { selectionKey as agentKey } from './selection-controller.js';
import { layoutKey } from './painted-layout.js';
import { noticeCard, noticeFooter, isRepositoryEmptyState } from './notice-footer.js';
import * as panelKit from './panel-kit.js';
import { GITHUB_RETRYING } from './pulls.js';
import { NOTICE_FOOTER_MAX, LIST_INSET, REPOSITORY_LINE_HEIGHT, key } from './view-shared.js';

// Feedback replaces a repository header, not a PR title. Keep the same
// 28px row and 8px inner inset; wrapping adds height below its first line.
export function bodyMessage(self,t,id,text,{error=false}={}) {
  const lineHeight=U.font*1.5;
  return div().id(id).flex_none().w_full().px(8).py((U.control-lineHeight)/2).min_h(U.control)
    .text_size(U.meta).line_height(`${lineHeight}px`).text_color(error&&text!==GITHUB_RETRYING?t.ansi1:t.dim)
    .child(div().min_w(0).whitespace_normal().child(self.repositoryDisplayText(text)));
}

export function noticeFooterLimit(self) {
  const available=self.noticePanelHeight==null?U.row*6:Math.max(0,self.noticePanelHeight/self.renderZoom()-U.section-PANEL_STRIP.height-2);
  return Math.min(NOTICE_FOOTER_MAX,available/3);
}

export function measureNoticePanel(self,size,cx) {
  if(!Number.isFinite(size.height)||size.height<=0)return;
  const before=self.noticeFooterLimit();self.noticePanelHeight=size.height;
  if(Math.abs(before-self.noticeFooterLimit())>.5)cx.notify();
}

export function readNoticeFooter(self,t,notices) {
  const seen=new Set(),applicable=notices.filter(n=>{const key=n.text===GITHUB_RETRYING?n.text:JSON.stringify([n.repository,n.text]);return n.text&&!seen.has(key)&&seen.add(key);});
  if(!applicable.length)return null;
  return noticeFooter(t,'git-read-footer',applicable.map(n=>noticeCard(t,`git-notice-${n.id}`,
    div().id(`git-notice-text-${n.id}`).flex_1().min_w(0).min_h(20).whitespace_normal().text_size(U.meta).font_normal()
      .child(self.repositoryDisplayText(n.repository&&n.text!==GITHUB_RETRYING&&!n.text.includes(n.repository)?`${n.repository}: ${n.text}`:n.text)))
    .id(n.id).text_color(n.error&&n.text!==GITHUB_RETRYING?t.ansi1:t.dim)),self.noticeFooterLimit());
}

export function renderPulls(self,t,f,entry,setup) {
  const footer=self.readNoticeFooter(t,self.ordinaryReadNotices(f,entry));
  return v_flex().id('git-pulls-region').flex_1().min_h(0).overflow_hidden().child(self.renderPullList(t,f,entry))
    .when(Boolean(setup),el=>el.child(self.liveCIInfo(t,setup))).when(Boolean(footer),el=>el.child(footer));
}

export function renderPullList(self,t, f,entry) {
  const coldLayout={context:entry?.context??self.context,repo:entry?.repository?.repo?.name??self.repo?.name,state:self.view,rows:[],pinned:null,generation:entry?.repository?.generation??self.repositoryGeneration};
  if(entry?entry.mask:self.associationMasked(f))return v_flex().id('git-association-pending').flex_1().min_h(0).pt(4).px(LIST_INSET)
    .on_size_change(()=>self.paintedLayout.accept(coldLayout))
    .child(self.loadingMessage(t,'git-agent-loading'));
  const state = self.view,context=entry?.context??self.context,repository=entry?.repository??null,rowContext=entry?{...entry,frame:f}:undefined;
  const selection=entry?{liveRows:entry.rows,active:entry.pinned}:self.pullSelection(f),liveRows=selection.liveRows;
  // Every selection path uses the resolved selected-agent PR, never click state.
  const active=selection.active;
  const metrics=self.ordinaryScrollState(state,f,entry?.motion?(self.ordinaryScrollScope??context):context),zoom=metrics.zoom,measurement=metrics.measurement;
  self.sampleNativeScroll(metrics,metrics.handle,zoom);
  if(!entry?.catchingUp) {
    self.pinMotion?.rebaseZoom?.(zoom);self.pinMotion?.active(context,state);
    self.pinMotion?.resolve(location(f).terminal,entry?entry.selectedNumber:selection.active?.number,entry?entry.associationResolved:self.agentResolved === agentKey(self.selectedTarget(f)));
  }
  const retained=entry?(entry.motion||!entry.catchingUp?self.pinMotion?.current:null):self.pinMotion?.current;
  if(retained?.arrived)self.pinMotion.rebasePinTop?.(4);
  const rows = retained?.snapshot.rows ?? liveRows, pinned = retained ? retained.snapshot.pinned : active;
  const painted={context,repo:entry?repository?.repo?.name:self.repo?.name,state,rows,pinned,generation:entry?repository?.generation:self.repositoryGeneration};
  // Measurement already scopes the native content identity. Verified motion
  // rebases that scope without remounting its unchanged scroll geometry.
  const receipt=layoutKey({...painted,context:null});
  const swap = retained && retained.phase !== 'waiting' ? retained : null;
  const settled = !entry&&self.pinMotion?.settled(context,state,pinned?.number);
  const pinKey = JSON.stringify([context,state,pinned?.number ?? null]);
  if (pinKey !== self.pinKey) {
    self.pinRevealed = self.pinKey == null || !pinned || Boolean(retained) || settled;
    self.pinKey = pinKey;self.pinRevealSequence=(self.pinRevealSequence??0)+1;
  }
  const sectionRepo=entry?(entry.section?repository?.repo?.name:null):self.sectionEntry?self.repo?.name:null,folded=sectionRepo && self.foldedRepositories?.has(sectionRepo);
  // Current scope for a selected agent: only its own pinned PR, no repository
  // list. All scopes is the unchanged repository-wide list with the pin.
  const agentOnly=self.agentScoped(f);
  const remaining = folded||agentOnly?[]:rows.filter(pr => pr !== pinned);
  const feedback=entry?{text:entry.feedback,cold:entry.cold}:self.pullFeedback(rows,f);
  const shown=agentOnly?(pinned?[pinned]:[]):rows;
  // Without its own PR the agent scope reuses the list's feedback: Loading
  // while the list is cold, then the ordinary per-tab empty text.
  const unpinned=agentOnly&&!pinned,empty=unpinned&&feedback.text==null?`No ${state} pull requests`:feedback.text;
  const cold=feedback.cold||unpinned&&empty==='Loading…';
  const error=entry?entry.error:self.error||self.pullError||self.associationError(f);
  const pageError=entry?repository?.errors?.page:self.pageError,pages=entry?repository?.pages??{}:self.pages;
  const countLoading=entry?repository?.seed||repository?.seedTabs?.[state]:self.entrySeed||self.seedTabs?.[state];
  if(retained?.snapshot.arrival)return v_flex().id('pulls-body').relative().flex_1().min_h(0).overflow_hidden()
    .on_size_change((size,cx)=>{self.paintedLayout.accept(painted);const before=self.pinMotion.bodySize?.width;self.pinMotion.measureBody(size,settings().zoom);if(before!==self.pinMotion.bodySize?.width)cx.notify();})
    .on_mouse_move(event=>self.pinMotion.bodyPointer(event))
    .on_scroll_wheel((_event,cx)=>{self.pinMotion.cancel();cx.notify();cx.stop_propagation();})
    .on_mouse_down('left',(_event,cx)=>cx.stop_propagation()).on_click((_event,cx)=>cx.stop_propagation())
    .children(retained.snapshot.backdrop.map(item=>div().id(`pin-origin-${item.key}`).absolute().left(LIST_INSET).right(LIST_INSET).top(item.top).h(item.height)
      .when(Boolean(swap&&item.key===retained.snapshot.originKey),el=>el.invisible())
      .child(item.row?self.pullRow(t,item.row,true,rowContext):item.header?sidebarSectionHeader(t,{id:`pin-origin-header-${item.repo}`,label:self.repositoryDisplayName(item.repo),open:!item.folded,trailingSize:U.insetControl,gutter:LIST_INSET,children:[
        div().flex_1().min_w(0).truncate().child(self.repositoryDisplayName(item.repo)),sidebarNumericSlot(t,`pin-origin-count-${item.repo}`,String(item.count??0),{centered:true}),
      ]}):div().px(8).py(4).text_size(U.meta).text_color(t.ansi1).child(item.error??''))))
    .when(Boolean(swap),el=>el.child(self.swapOverlay(t,swap)));
  return v_flex().id('pulls-body').relative().flex_1().min_h(0).overflow_hidden()
    .on_size_change((size, cx) => {
      self.paintedLayout.accept(painted);
      const before = self.pinMotion?.bodySize?.width;
      self.pinMotion?.measureBody(size,settings().zoom);
      if (self.pinMotion?.bodySize?.width !== before) cx.notify();
    })
    .on_mouse_move(event => self.pinMotion?.bodyPointer(event))
    .when(Boolean(pinned), el => el
      .child(v_flex().id('active-pull').relative().flex_none().py(4).px(LIST_INSET)
        .child(div().id('active-pull-rail').absolute().left(0).top(0).bottom(0).w(2).bg(t.accent))
        .child(v_flex().id(`active-pull-content-${pinned.number}-${self.pinRevealSequence}`).w_full()
          .opacity(self.pinRevealed ? 1 : 0.75).transition('opacity', {duration:120,easing:'ease-out'})
          .on_size_change((_size, cx) => {
            if (self.pinKey === pinKey && !self.pinRevealed) { self.pinRevealed = true; cx.notify(); }
          })
          .child(self.pullRow(t,pinned,false,rowContext).when(Boolean(swap), el => el.invisible()))))
      .child(div().id('active-pull-divider').h(1).flex_none().bg(t.border)))
    .child(v_flex().id('pulls-scroll-frame').relative().flex_1().min_h(0).overflow_hidden()
      .on_size_change((size,cx)=>self.measureOrdinaryViewport(size,cx))
      .on_scroll_wheel((event, cx) => {self.scrollMotionAt(event, 'wheel', state, cx);metrics.viewportMotion(event,'wheel',cx);self.ordinaryMotion(metrics,cx);})
      .on_mouse_move((event, cx) => {self.scrollMotionAt(event, 'move', state, cx);metrics.viewportMotion(event,'move',cx);self.ordinaryMotion(metrics,cx);})
      .child(v_flex().id(`pulls-list-${state}`).flex_1().min_h(0).overflow_y_scrollbar()
        .when(Boolean(metrics.handle),el=>el.track_scroll(metrics.handle))
        .child(v_flex().id(`pulls-content-${metrics.measurement}-${zoom}-${receipt}`).w_full().flex_none().gap(U.rowGap).py(4).px(LIST_INSET)
          .on_size_change((size,cx)=>{
            self.paintedLayout.accept(painted);
            if(self.ordinaryScroll?.get(self.view)!==metrics || metrics.measurement!==measurement || (settings().zoom>0?settings().zoom:1)!==zoom)return;
            metrics.awaitZoom=false;self.ordinaryHandle(metrics,cx);metrics.measure('content',size,cx);
          })
          .on_scroll_wheel(event => {self.contentMotion(event, 'wheel', state);metrics.contentMotion(event,'wheel');})
          .on_mouse_move(event => {self.contentMotion(event, 'move', state);metrics.contentMotion(event,'move');})
          .when(Boolean(!cold&&!agentOnly&&sectionRepo&&rows.length>(pinned?1:0)),el=>el.child(self.repositoryHeader(t,sectionRepo,context,rows.length-(pinned?1:0),Boolean(countLoading),folded?rows.filter(pr=>pr!==pinned):[])))
          .children(remaining.map(pr => self.pullRow(t,pr,false,rowContext)
            .when(Boolean(swap?.cards.some(card => card.pr.number === pr.number)), el => el.invisible())))
          .when(!shown.length && empty!=null && !self.ordinaryReadNotices(f,entry).some(n=>n.error&&n.text), el => el.child(cold
            ? self.loadingMessage(t,'git-empty')
            : self.bodyMessage(t,'git-empty',empty,{error:Boolean(error)&&!isRepositoryEmptyState(error)})))
          .when(!folded && !agentOnly && Boolean(pages[state]?.hasMore), el => el.child(div().id('pulls-more').p(8).text_size(11).text_color(t.dim)
            .role('button').accessibility_label('Load 10 more pull requests').disabled(self.pullLoading)
            .when(!self.pullLoading, el => el.cursor_pointer().hover(s => s.bg(t.hover)))
            .on_click((_event, cx) => { if (!self.pullLoading) self.morePulls(state, cx); })
            .child(self.pullLoading && self.loadingState === state ? 'Loading…' : self.pageError?.state === state ? 'Retry loading more' : 'Load 10 more')))))
      .when(metrics.moreAbove,el=>el.child(topFade(metrics,'pulls-list',t.background,{left:LIST_INSET,right:LIST_INSET})))
      .when(metrics.moreBelow,el=>el.child(bottomFade(metrics,'pulls-list',t.background,{left:LIST_INSET,right:LIST_INSET}))))
    .when(Boolean(swap), el => el.child(self.swapOverlay(t,swap)));
}

export function loadingMessage(self,t,id,animated=true) {
  return panelKit.panelMessage(t,id,{loading:true,lineHeight:REPOSITORY_LINE_HEIGHT,animated:animated&&!self.motionReduced,
    ...(animated&&self.motionReduced?{indicator:div().size(U.statusSize).flex_none().rounded_full().bg(t.working).opacity(0.35)}:{})});
}

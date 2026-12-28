// Ordinary panel chrome: header tools, Open/Closed strip, PR context menu
// and their guarded commands.
import { div } from 'gpui-kit';
import { v_flex, h_flex } from 'gpui-base';
import { U, menuFootprint, panelHeaderTools, PANEL_STRIP, panelStrip, reveal, subtleActionFill, refreshButton, refreshFeedbackActive } from './ui.js';
import { exec, theme, run, openOverlay, closeOverlay, props, notify, nextCommand, window } from './host.js';
import { panelPin } from './panel-pin.js';
import { headerTool, contextMenu } from './panel-kit.js';
import { changePanel } from './panel-state.js';
import { sidebarPanelEnabled } from './plugins.js';
import { sidebarTitle } from './sidebar-title.js';
import { openDetails } from './pull-details-view.js';
import { pullDetailsStore } from './pull-details-store.js';
import { key } from './view-shared.js';

// Always this computer's browser, even for a space on another machine.
export function openUrl(self,url) {
  if (!/^https:\/\/github\.com\/[^\s"']+$/.test(url ?? '')) return;
  const platform = window()?.platform;
  const [cmd, args] = platform === 'windows' ? ['cmd', ['/c', 'start', '', url]]
    : platform === 'macos' ? ['open', [url]] : ['xdg-open', [url]];
  exec(cmd, args, { timeout: 15000 }).catch(() => {});
}

// A plain click opens the details dialog; Ctrl/Cmd+click keeps the browser.
export function openPull(self,pr,event) {
  const modifiers=event?.modifiers;
  if(modifiers?.control||modifiers?.platform){self.openUrl(pr?.url);return;}
  openDetails(self,pr,self.detailsAuthority(pr),pullDetailsStore,openOverlay);
}

// Fresh identity for the dialog's read and merge, re-checked at each request.
// Coordinator rows need the aggregate's strict (not stale or remembered) context
// with the same scope and a live task link to this PR, as focus actions do.
export function detailsAuthority(self,pr) {
  if(pr?.key) {
    const aggregate=self.aggregate,scope=aggregate?.context?.scope,repository=pr.repo;
    return ()=>{
      if(self.aggregate!==aggregate||!scope||typeof repository!=='string')return null;
      const context=aggregate.currentContext();
      if(!context||context.stale||context.scope!==scope||!aggregate.entries?.has(pr.key)||!aggregate.target(pr))return null;
      return {repository,on:context.machine??null,cwd:null};
    };
  }
  const context=self.context,repository=self.repo?.name,on=self.on??null,cwd=self.root??null;
  return ()=>context&&repository&&!context.startsWith('tasks:')&&self.context===context&&key()===context&&self.repo?.name===repository?{repository,on,cwd}:null;
}

export function showPullMenu(self,pr, cx, event, rowContext) {
  if (!pr?.url) return;
  const press=event?{number:pr.number,position:event.position,bounds:event.bounds,at:Date.now()}:null;
  const agent=self.relatedAgentAction(pr,rowContext,press),reviewer=self.reviewerAction(pr,rowContext,press);
  const menu = {url:pr.url,agent:Boolean(agent),reviewer:Boolean(reviewer)};
  // The panel owns actions: closing the popup ends its async tasks.
  self.menuTarget = {open:menu.url,agent,reviewer};
  if (!self.listening) {
    self.listening = true;
    cx.spawn(async () => {
      for (;;) {
        const command = await nextCommand(), targets = self.menuTarget;
        if(command==='open-related-agent' && targets?.agent) {
          self.menuTarget=null;targets.agent(cx);continue;
        }
        if(command==='open-reviewer' && targets?.reviewer) {
          self.menuTarget=null;targets.reviewer(cx);continue;
        }
        const url = command === 'open-external' ? targets?.open : null;
        if (!url) continue;
        self.menuTarget = null;
        self.openUrl(url);
      }
    });
  }
  // Capture the clicked PR, never a later selection.
  openOverlay({ mod: 'custom-changes', kind: 'popup', frame: 'none', width: 200, height: menuFootprint(2+Number(Boolean(agent))+Number(Boolean(reviewer)), { separators: 1 }),
    props: { pullMenu: menu } });
}

export function renderPullMenu(self,t) {
  const overlay = props()?.overlay, url = self.pullMenu.url;
  const items = [
    { id: 'open', label: 'Open...', icon: 'arrow-up-right', run: () => run('custom-changes.open-external') },
    ...(self.pullMenu.agent?[{id:'related-agent',label:'Open related agent',run:()=>run('custom-changes.open-related-agent')}]:[]),
    ...(self.pullMenu.reviewer?[{id:'reviewer',label:'Open reviewer',run:()=>run('custom-changes.open-reviewer')}]:[]),
    { id: 'copy-path', label: 'Copy path', icon: 'copy', run: cx => {
      cx.write_to_clipboard(url);
      notify({ title: 'Path copied', body: url, level: 'success', timeout: 3000 });
    } }];
  const choose = (item, cx) => { item.run(cx); closeOverlay(overlay); };
  return contextMenu(t, { id: 'git-context-menu', prefix: 'git-context', focus: self.menuHandle, state: self,
    items: items.map(item => ({ ...item, icon: item.icon?`mods/custom-changes/${item.icon}.svg`:undefined, separator: item.id === 'copy-path' })),
    onChoose: choose, onClose: () => closeOverlay(overlay) });
}

export function segment(self,t, id, label, on, onClick) {
  return h_flex().id(id).h(U.control).px(PANEL_STRIP.labelInset).flex_none().items_center().rounded(U.radius).cursor_pointer()
    .role('button').accessibility_label(label)
    .text_size(U.font).text_color(on ? t.foreground : t.muted).when(on, el => el.font_semibold())
    .hover(s => s.bg(t.hover)).on_click((_e, cx) => onClick(cx))
    .child(div().id(`${id}-label`).flex_none().child(label));
}

export function refreshTool(self,t,options) {
  // Catch-up guards stale actions, not the hover/focus reveal.
  const frame=self.agentPresentation,on=frame?.place?.on;
  const enabled=options.enabled && (!on || !frame.hosts || frame.hosts.some(host=>host.name===on && host.layout==='ready'));
  const dim=!enabled || refreshFeedbackActive(self,options.id,options.scope);
  return reveal(refreshButton(t,{...options,enabled,pointerEnabled:Boolean(self.headerHovered)}),self.headerHovered)
    .when(Boolean(self.headerHovered&&dim),el=>el.opacity(0.4))
    .focus(s=>s.opacity(dim?0.4:1));
}

export function renderPanel(self,cx,frame) {
  if(self.pullMenu)return self.renderPullMenu(theme());
  const f=frame??self.captureInput();
  const mismatch=self.entryAdapter.observe(f.entryIdentity,self.publishedEntryIdentity,cx);
  if(!(f.panelEnabled??sidebarPanelEnabled('changes')))return div();
  if (self.renderPart('coordinator-context',()=>self.syncAggregate(cx,f))) {
    const scope=self.aggregate?.context?.scope;
    const context=self.shown(f)?self.aggregate?.frameContext?self.aggregate.frameContext(self.agentPresentation):self.aggregate?.currentContext?.():null;
    if(context&&!context.stale&&context.scope===scope) {
      const members=new Set((context.liveTasks??context.tasks??context.links??[]).filter(task=>!task.historical).map(task=>task.terminal));
      self.agentLinks?.refresh?.(cx,address=>{
        const current=self.aggregate?.currentContext?.();
        return Boolean(current && current.scope===scope && (current.liveTasks??current.tasks??current.links).some(task=>!task.historical && task.terminal===address));
      },{snapshot:self.agentPresentation,select:address=>members.has(address)});
    }
    self.resumeDisclosure(cx);
    return self.renderPart('coordinator',()=>self.renderAggregate(cx,theme(),mismatch));
  }
  const entry=self.entryPresentation(f,mismatch);
  const notice=self.panelNotice==='setup'?'setup':(!entry||entry.context===self.context&&entry.repository?.repo?.name===self.repo?.name)&&f.noticeScope===self.notices?.scope?self.panelNotice:null;
  const t=theme(),busy=entry.busy;
  const cold=entry?entry.cold:self.pullFeedback(undefined,f).cold,loading=(entry?entry.lineActive:self.panelLoading(f))&&!cold;
  const rootError=entry.rootError;
  const rootRetryable=Boolean(self.rootDeferred||rootError&&rootError!=='Not a git repository');
  return v_flex().id('changes').size_full().min_h(0).on_size_change((size,view)=>self.measureNoticePanel(size,view)).rounded(8).overflow_hidden().bg(t.background).border_1().border_color(t.input).text_color(t.foreground).text_size(U.font)
    .child(self.renderPart('panel-header',()=>h_flex().id('changes-header').relative().bg(t.surface).h(U.section).flex_none().pl(4).pr(U.gutter).gap(U.gap).items_center().border_b(1).border_color(t.border)
      .on_hover((hovered, cx) => { self.headerHovered = hovered; cx.notify(); })
      .child(sidebarTitle(t, 'changes', 'git-title',self,f))
      .child(div().flex_1())
      .child(panelHeaderTools(h_flex().id('git-actions').bg(t.surface),{
        refresh:(entry?entry.refresh.visible:Boolean(self.root||self.repo?.name||rootRetryable))?self.refreshTool(t,{id:'git-refresh',icon:'mods/custom-changes/refresh.svg',label:'Refresh',busy:entry.catchingUp,spinning:false,keyboard:true,pointerEnabled:self.headerHovered,owner:self,scope:entry?.context??self.context,
          enabled: Boolean(self.root || rootRetryable), size: U.insetControl, iconSize: U.tinyIcon, radius: U.insetRadius, color: t.dim, hover: subtleActionFill(t),
          onClick: (_e, cx) => {
            if (!self.root && !rootRetryable) return;
            self.requestRefresh(cx);
          } }):null,
        pin:reveal(panelPin(t,{id:'git-pin',enabled:self.headerHovered,frame:f}),self.headerHovered),
        close:reveal(headerTool(t, { id: 'git-close', icon: 'mods/custom-pane/close.svg', label: 'Close Git panel', enabled: self.headerHovered, onClick: () => changePanel({open:false}) }),self.headerHovered)}))))
    .child(v_flex().id('git-panel-body').relative().flex_1().min_h(0)
    .child(self.renderPart('panel-views',()=>panelStrip(t,h_flex().id('git-views'))
      .child(self.segment(t, 'git-view-open', 'Open', self.view === 'open', cx => self.setView('open', cx)))
      .child(self.segment(t, 'git-view-closed', 'Closed', self.view === 'closed', cx => self.setView('closed', cx)))
      .child(div().flex_1()).child(self.disclosureButton(t,f))))
    .child(self.renderPart('pull-list',()=>self.renderPulls(t,f,entry,notice)))
    .when(self.syncLoadingLine(loading,cx,cold,f), el => el.child(self.loadingLine(t,cx))));
}

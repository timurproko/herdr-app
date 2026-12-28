// Repository section headers, display names and per-repository paging rows
// shared by the ordinary section and the coordinator list.
import { div } from 'gpui-kit';
import { v_flex } from 'gpui-base';
import { U, sidebarSectionHeader, sidebarNumericSlot } from './ui.js';
import { window, settings } from './host.js';
import { repositoryLabel } from './pulls.js';
import { LIST_INSET, REPOSITORY_LINE_HEIGHT, key } from './view-shared.js';

export function repositoryScopeCurrent(self,repo,scope) {
  return self.shown() && (scope===self.context && !scope.startsWith('tasks:')
    ? self.repo?.name?.toLowerCase()===repo.toLowerCase()
    : self.aggregate?.currentContext({presentation:true})?.scope===scope && self.aggregate.repositories().includes(repo));
}

export function repositoryDisplayNames(self) {
  const frame=self.agentPresentation;
  if(frame?.repositoryDisplayNames)return frame.repositoryDisplayNames;
  const names=new Map(),put=(key,value,canonical=false)=>{
    if(typeof key!=='string')return;
    const id=key.toLowerCase(),known=names.get(id);
    if(known&&(!canonical||known===value)||repositoryLabel(value)?.toLowerCase()!==id)return;
    names.set(id,repositoryLabel(key,value));
  };
  const aggregate=self.aggregate,sections=aggregate?.mode==='all'||aggregate?.frozen?.size?aggregate.sectionEntries?.():null;
  const sources=[sections,aggregate?.entries];
  for(const source of sources)if(source)for(const entry of source.values()){put(entry.link.repo,entry.link.repositoryName??entry.link.url);put(entry.link.repo,entry.pr?.url);}
  for(const repo of [frame?.entryProjection?.repository?.repo,self.repo,self.repositoryOwner().published?.repo])if(repo)put(repo.name,repo.name);
  for(const source of sources)if(source)for(const entry of source.values())if(entry.pr?.repositoryName)put(entry.link.repo,entry.pr.repositoryName,true);
  for(const row of [...(self.pulls.open??[]),...(self.pulls.closed??[]),self.relatedPull,...(frame?.entryProjection?.rows??[])].filter(Boolean))if(row.repositoryName)put(repositoryLabel(row.url),row.repositoryName,true);
  for(const repo of [self.repositoryOwner().published?.repo,self.repo,frame?.entryProjection?.repository?.repo])if(repo?.displayName)put(repo.name,repo.displayName,true);
  for(const [repo,page]of self.aggregate?.pages??[])if(page.repositoryName)put(repo,page.repositoryName,true);
  if(frame)frame.repositoryDisplayNames=names;
  return names;
}

export function repositoryDisplayName(self,repo) {return self.repositoryDisplayNames().get(repo?.toLowerCase())??repo;}

export function repositoryDisplayText(self,text) {return text?.replace(/[\w.-]+\/[\w.-]+/g,repo=>self.repositoryDisplayName(repo));}

export function repositoryHeader(self,t,repo,scope,count,loading=false,rows) {
  const folded=self.foldedRepositories.has(repo);
  // A folded repository holding a row tied to the agent hovered in Agents
  // tints its header instead; nothing expands.
  const linked=folded && Boolean(self.repositoryLinked?.(repo,rows));
  return sidebarSectionHeader(t,{id:`task-repo-header-${repo}`,label:self.repositoryDisplayName(repo),open:!folded,trailingSize:U.insetControl,gutter:LIST_INSET,children:[
    self.repositoryNameLabel(repo,scope),
    sidebarNumericSlot(t,`task-repo-count-${repo}`,String(count),{centered:true})
      .accessibility_label(`${count} ${self.view} pull requests${loading?' (loading)':''}`)
      .when(loading,el=>el.tooltip(`Count loading; showing ${count}`)),
  ]}).when(linked,el=>el.bg(t.hover)).cursor_pointer().hover(s=>s.bg(t.selected)).on_click((_e,cx)=>{
    cx.stop_propagation();if(!self.repositoryScopeCurrent(repo,scope))return;
    self.syncDisclosure();self.disclosureToken(repo);
    self.foldedRepositories.has(repo)?self.foldedRepositories.delete(repo):self.foldedRepositories.add(repo);
    self.foldedRepositories.save?.();
    self.invalidateDisclosure(cx);cx.notify();
  });
}

export function repositoryNameLabel(self,repo,scope) {
  self.repositoryNameSizes ??= new Map();
  const id=`task-repo-name-${scope}-${repo}`;
  const display=self.repositoryDisplayName(repo);
  let sizes=self.repositoryNameSizes.get(id);
  if(!sizes||sizes.display!==display) {
    sizes={display,measurement:self.repositoryNameMeasureSequence=(self.repositoryNameMeasureSequence??0)+1};
    self.repositoryNameSizes.set(id,sizes);
  }
  const zoom=self.renderZoom();
  const overflowing=()=>Number.isFinite(sizes.available)&&Number.isFinite(sizes.intrinsic)&&sizes.intrinsic>sizes.available+0.5;
  const measure=(kind,size,cx)=>{
    if(!self.shown() || (settings().zoom>0?settings().zoom:1)!==zoom || self.repositoryNameSizes.get(id)!==sizes || !self.repositoryScopeCurrent(repo,scope) || !Number.isFinite(size.width))return;
    const before=overflowing();sizes[kind]=size.width;self.repositoryNameSizes.set(id,sizes);
    if(before!==overflowing())cx.notify();
  };
  // A non-shrinking invisible flex child measures the same text's natural width.
  // Its absolute clipped parent cannot reserve width or add a line to the header.
  return div().id(id).flex_1().min_w(0).relative().overflow_hidden().line_height(REPOSITORY_LINE_HEIGHT)
    .when(overflowing(),el=>el.tooltip(display))
    .child(div().id(`${id}-available-${sizes.measurement}`).w_full().truncate().child(display)
      .on_size_change((size,cx)=>measure('available',size,cx)))
    .child(div().absolute().left(0).top(0).flex().invisible()
      .child(div().id(`${id}-probe-${sizes.measurement}`).flex_none().whitespace_nowrap().child(display)
        .on_size_change((size,cx)=>measure('intrinsic',size,cx))));
}

export function repositoryPageMore(self,t,repo,scope) {
  const aggregate=self.aggregate;
  return div().id(`git-page-more-${repo}`).h(28).px(8).flex().items_center().text_size(U.meta).text_color(t.dim)
    .role('button').accessibility_label('Load 10 more pull requests').tab_index(0).cursor_pointer().hover(s=>s.bg(t.hover))
    .on_mouse_down('left',(_event,cx)=>cx.stop_propagation())
    .on_click((_event,cx)=>{cx.stop_propagation();if(self.aggregate===aggregate&&self.repositoryScopeCurrent(repo,scope))aggregate.append(repo,cx);})
    .on_key_down((event,cx)=>{if(['enter','space',' '].includes(event.key)){cx.stop_propagation();if(self.aggregate===aggregate&&self.repositoryScopeCurrent(repo,scope))aggregate.append(repo,cx);}})
    .child('Load 10 more');
}

export function repositorySection(self,t, {repo, items}, scope, window) {
  const folded = !self.aggregateCold() && window.repositoryCounts.get(repo).value>0 && self.foldedRepositories.has(repo);
  const header=items.find(item=>item.header), body=items.filter(item=>!item.header);
  return v_flex().id(`task-repo-${repo}`).w_full().flex_none()
    .when(Boolean(header),section=>section.child(div().flex_none().h(header.height+header.gap)
      .child(self.repositoryHeader(t,repo,scope,window.repositoryCounts.get(repo).value,window.repositoryCounts.get(repo).loading))))
    .when(!folded && body.length>0, el => el.child(v_flex().id(`task-repo-body-${repo}`).flex_none()
      .children(body.map(item=>div().id(`task-item-${item.key}`).flex_none().h(item.height+item.gap)
        .child(item.row ? self.pullRow(t,item.row) : item.more ? self.repositoryPageMore(t,repo,scope) : item.loading ? self.loadingMessage(t,`task-loading-${repo}`,false) : self.renderPart(`repository-notice:${repo}`,()=>div().id(`task-error-${repo}`).flex_none().w_full()
          .child(self.bodyMessage(t,`task-notice-measure-${window.measurement}-${encodeURIComponent(item.measureKey)}`,item.error,{error:true})
          .on_size_change((size,cx)=>{
            if(!self.taskWindowCurrent(window,scope) || !window.items.some(current=>current.measureKey===item.measureKey) || !Number.isFinite(size.height))return;
            const height=size.height/window.zoom;
            if(window.noticeHeights.get(item.measureKey)===height)return;
            window.noticeHeights.set(item.measureKey,height);cx.notify();
          }))))))));
}

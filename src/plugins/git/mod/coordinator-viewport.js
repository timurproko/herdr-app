// Coordinator (tasks/All) mounted window: section paging, native viewport
// measurement, reveal, chunk turns and scroll anchors.
import * as base from 'gpui-base';
import { TaskReveal } from './task-reveal.js';
import { SidebarScrollState } from './sidebar-scroll.js';
import { U } from './ui.js';
import { layout, window } from './host.js';
import { key } from './view-shared.js';

export function taskSections(self,sections, scope) {
  // Read notices live in the pinned footer, not mounted/revealed row slots.
  sections=sections.filter(section=>section.rows.length||section.foldedOnly).map(section=>({...section,error:null}));
  const aggregate=self.agentPresentation?.coordinator?.aggregate??self.aggregate;
  const key=`${scope}\0${self.view}`;
  self.taskPresentations ??= new Map();
  const compatibleEpoch=self.taskPresentationEpoch===aggregate.presentationGeneration;
  if(!compatibleEpoch){self.taskPresentations.clear();self.taskPresentationEpoch=aggregate.presentationGeneration;}
  if(self.taskWindowScope!==scope || !compatibleEpoch) {
    for(const [id,window]of compatibleEpoch?(self.taskWindows??[]):[]) {
      const saved={};for(const field of ['start','limit','chunk','items','starts','offset','headerHeight','gap','viewport'])saved[field]=window[field];
      self.taskPresentations.delete(id);self.taskPresentations.set(id,saved);
    }
    while(self.taskPresentations.size>8 || [...self.taskPresentations.values()].reduce((sum,s)=>sum+s.items.filter(item=>item.row).length,0)>4096)self.taskPresentations.delete(self.taskPresentations.keys().next().value);
    self.retiredTaskHandles=[...(self.retiredTaskHandles??[]),...[...(self.taskWindows?.values()??[])].flatMap(window=>window.handle?[window.handle]:[])];
    self.taskWindows=new Map();self.taskWindowScope=scope;
  }
  let window=self.taskWindows.get(key);
  if(!window) {
    window=new TaskReveal();
    if(aggregate.entries?.size)Object.assign(window,self.taskPresentations.get(key)??{});
    if(window.offset>0)window.restoreOffset=window.offset;
    window.key=key;window.metrics=new SidebarScrollState();
    window.measurement=self.taskMeasureSequence=(self.taskMeasureSequence??0)+1;
    self.taskWindows.set(key,window);
  }
  if(self.selectedTaskWindow!==window) {
    self.selectedTaskWindow=window;self.taskSelectionEpoch=(self.taskSelectionEpoch??0)+1;
    window.correction=null;window.anchorMarker=null;window.scheduledCorrection=null;
  }
  if(window.restoreOffset){window.correction={from:0,to:window.restoreOffset};delete window.restoreOffset;}
  const zoom=self.renderZoom();
  if(window.zoom && window.zoom!==zoom) {
    window.metrics.awaitZoom=true;
    window.zoomSequence=(window.zoomSequence??0)+1;
    // Retained native scrolling is logical-pixel based; paired event bounds
    // are window pixels. Rebase cached metrics before new zoom callbacks.
    window.metrics.setMetrics({offset:window.offset*zoom,content:window.contentHeight*zoom});
    // The frame is measured in physical pixels and can stay exactly the
    // same size during zoom. Do not rescale a measurement that will not fire.
    window.viewport=window.metrics.viewport/zoom;
  }
  window.zoom=zoom;
  if(self.sampleNativeScroll(window.metrics,window.handle,zoom))window.observe(window.metrics.offset/zoom,window.metrics.viewport/zoom,true);
  window.repositoryCounts=new Map(sections.map(section=>[section.repo,{value:aggregate.sectionCount?.(section.repo,self.view)??section.rows.length,loading:Boolean(aggregate.loading?.(section.repo) || aggregate.mode!=='all' && !self.foldedRepositories?.has(section.repo) && [...(aggregate.entries?.values()??[])].some(e=>e.link?.repo===section.repo && !e.pr && !e.missing))}]));
  window.project(sections,self.foldedRepositories,U.control,U.rowGap,`${zoom}:${window.width??0}`,self.aggregateCold());
  const range=window.range(),visible=[];
  for(const item of range.items) {
    let section=visible.at(-1);
    if(section?.repo!==item.repo) {section={repo:item.repo,items:[],rows:[]};visible.push(section);}
    section.items.push(item);if(item.row)section.rows.push(item.row);
  }
  return {...range,sections:visible,window,key};
}

export function taskWindowCurrent(self,window,scope) {
  return self.shown() && self.aggregate?.currentContext({presentation:true})?.scope===scope
    && self.taskWindows?.get(`${scope}\0${self.view}`)===window;
}

export function taskMeasure(self,window,scope,which,size,cx,zoom=window.zoom) {
  if(!self.taskWindowCurrent(window,scope) || (which==='content' && window.zoom!==zoom))return;
  // Handles are created after layout, never in render; they retain the same
  // native list's position across appends and same-home refreshes.
  if(!window.handle && base.ScrollHandle) {window.handle=base.ScrollHandle.new();cx.notify();}
  if(which==='viewport')self.pinMotion?.measureBody(size,zoom);
  if(which==='viewport' && window.width!==size.width) {window.width=size.width;cx.notify();}
  if(which==='content')window.metrics.awaitZoom=false;
  window.metrics.measure(which,size,cx);
  self.sampleNativeScroll(window.metrics,window.handle,window.zoom);
  window.observe(window.metrics.offset/window.zoom,window.metrics.viewport/window.zoom,true);
  self.tryTaskReveal(window,cx);
}

export function tryTaskReveal(self,window,cx,ahead=0,onlyFit=false) {
  const metrics=window.metrics,serial=window.renderSerial??0,expected=window.contentHeight*window.zoom;
  if(window.revealedSerial===serial || !window.more || window.atCap || metrics.viewport<=0 || metrics.content<=0)return false;
  // Do not append repeatedly against the previous batch's native layout.
  if(Math.abs(metrics.content-expected)>2 && !(metrics.content<=metrics.viewport+1&&expected<=metrics.viewport+1))return false;
  if(onlyFit?metrics.content>metrics.viewport+1:metrics.max-metrics.offset>120+ahead)return false;
  if(!window.revealMore())return false;
  window.revealedSerial=serial;cx.notify();return true;
}

export function scheduleTaskLayout(self,window,scope,cx) {
  const epoch=self.taskSelectionEpoch,key=[window.measurement,window.generation,window.limit,window.metrics.viewport,epoch].join(':');
  if(window.layoutCheck===key)return;window.layoutCheck=key;
  cx.spawn(async cx=>{
    await Promise.resolve();
    if(!self.taskWindowCurrent(window,scope)||self.taskSelectionEpoch!==epoch||window.layoutCheck!==key)return;
    cx.timer?.after(16,view=>{
      if(!self.taskWindowCurrent(window,scope)||self.taskSelectionEpoch!==epoch||window.layoutCheck!==key)return;
      self.sampleNativeScroll(window.metrics,window.handle,window.zoom);
      window.observe(window.metrics.offset/window.zoom,window.metrics.viewport/window.zoom,true);
      window.metrics.update(view);self.tryTaskReveal(window,view,0,true);
    });
  });
}

export function taskViewportMotion(self,window,scope,event,kind,cx) {
  if(!self.taskWindowCurrent(window,scope))return;
  if(kind==='move')self.pinMotion?.bodyPointer(event);
  const native=self.sampleNativeScroll(window.metrics,window.handle,window.zoom);
  if(!native)window.metrics.viewportMotion(event,kind,cx);else window.metrics.update(cx);
  window.anchorMarker=null;
  window.observe(window.metrics.offset/window.zoom,window.metrics.viewport/window.zoom);
  const ahead=native&&kind==='wheel'?Math.max(0,-(event.delta?.y??0)):0;
  self.tryTaskReveal(window,cx,ahead);
  if(window.metrics.max-window.metrics.offset<=120+ahead)for(const item of window.range().items)if(item.more)self.aggregate.autoAppend?.(item.repo,cx);
}

export function nextTaskChunk(self,window,scope,cx) {
  if(!self.taskWindowCurrent(window,scope) || !window.canTurn)return;
  window.handle?.release();window.handle=null;window.anchorMarker=null;window.nextChunk();
  window.measurement=self.taskMeasureSequence=(self.taskMeasureSequence??0)+1;
  window.metrics.setMetrics({offset:0,content:window.contentHeight*window.zoom});
  cx.notify();
}

export function applyTaskAnchor(self,window,scope,cx) {
  if(self.retiredTaskHandles?.length) {
    const retired=self.retiredTaskHandles;self.retiredTaskHandles=[];
    cx.spawn(async()=>{await Promise.resolve();for(const handle of retired)handle.release();});
  }
  const correction=window.correction;
  if(!correction || !window.handle || window.scheduledCorrection===correction)return;
  window.scheduledCorrection=correction;const epoch=self.taskSelectionEpoch;
  cx.spawn(async cx=>{
    await Promise.resolve();
    if(!self.taskWindowCurrent(window,scope) || self.taskSelectionEpoch!==epoch || window.correction!==correction)return;
    window.handle.scroll_to_item(1);
    window.anchorMarker=correction;window.correction=null;
    window.metrics.setMetrics({offset:correction.to*window.zoom,content:window.contentHeight*window.zoom});
    window.metrics.update(cx,true); // scroll_to_item queues layout, never a repaint.
  });
}

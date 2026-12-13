// Ordinary-list native scroll geometry: per-tab metrics, retained handles
// and post-layout motion. Separate lifetime from repository data.
import * as base from 'gpui-base';
import { SidebarScrollState } from './sidebar-scroll.js';
import { settingsOf } from './view-shared.js';

export function contentMotion(self,event, kind, state) {
  if (!event.bounds || !event.position) return;
  self.scrollMotion = {kind,state,context:self.context,x:event.position.x,y:event.position.y,
    bottom:event.bounds.y + event.bounds.height,delta:event.delta?.y ?? 0};
}

export function scrollMotionAt(self,event, kind, state, cx) {
  if (kind === 'wheel' && self.pinMotion?.current) { self.pinMotion.cancel(); cx.notify(); return; }
  const motion = self.scrollMotion;
  if (!motion || !event.bounds || !event.position || motion.kind !== kind || motion.state !== state
    || motion.context !== self.context || motion.x !== event.position.x || motion.y !== event.position.y) return;
  self.scrollMotion = null;
  if (kind === 'wheel' && motion.delta >= 0) return;
  const remaining = motion.bottom + (kind === 'wheel' ? motion.delta : 0) - event.bounds.y - event.bounds.height;
  if (remaining <= 120 && self.pageError?.state !== state) self.morePulls(state, cx);
}

export function ordinaryScrollState(self,state, f,context=self.context) {
  if(!self.ordinaryScroll || self.ordinaryScrollScope!==context) {
    self.retiredOrdinaryHandles??=[];for(const old of self.ordinaryScroll?.values()??[])if(old.handle)self.retiredOrdinaryHandles.push(old.handle);
    self.ordinaryScrollScope=context;self.ordinaryScroll=new Map();
  }
  let metrics=self.ordinaryScroll.get(state);
  if(!metrics) {
    metrics=new SidebarScrollState();self.ordinaryScroll.set(state,metrics);
  }
  if(self.selectedOrdinaryMetrics!==metrics) {
    self.selectedOrdinaryMetrics=metrics;
    metrics.measurement=self.ordinaryMeasureSequence=(self.ordinaryMeasureSequence??0)+1;
  }
  const zoom=settingsOf(f).zoom>0?settingsOf(f).zoom:1;
  const scale=metrics.zoom?zoom/metrics.zoom:1;
  if(metrics.zoom&&metrics.zoom!==zoom){
    metrics.awaitZoom=true;
    metrics.measurement=self.ordinaryMeasureSequence=(self.ordinaryMeasureSequence??0)+1;
  }
  // This physical frame survives tab/context changes. Its unchanged native
  // dimensions will not be emitted again for a newly created tab state.
  metrics.setMetrics({offset:metrics.offset*scale,content:metrics.content*scale,
    viewport:self.ordinaryViewportHeight??metrics.viewport});
  metrics.zoom=zoom;
  return metrics;
}

export function sampleNativeScroll(self,metrics,handle,zoom) {
  if(metrics.awaitZoom||!handle?.offset||!handle?.viewport_size||!handle?.content_size)return false;
  try{
    const offset=handle.offset()?.y,viewport=handle.viewport_size()?.height,content=handle.content_size()?.height;
    if(!Number.isFinite(offset)||!Number.isFinite(viewport)||!Number.isFinite(content)||viewport<=0)return false;
    metrics.setMetrics({offset:offset*zoom,viewport:viewport*zoom,content:content*zoom});return true;
  }catch{return false;}
}

export function ordinaryHandle(self,metrics,cx) {
  for(const old of self.retiredOrdinaryHandles??[])old.release();self.retiredOrdinaryHandles=[];
  if(!metrics.handle&&base.ScrollHandle){metrics.handle=base.ScrollHandle.new();cx.notify();}
}

export function ordinaryMotion(self,metrics,cx) {
  if(!self.shown()||self.ordinaryScroll?.get(self.view)!==metrics)return;
  if(self.sampleNativeScroll(metrics,metrics.handle,metrics.zoom))metrics.update(cx);
}

export function measureOrdinaryViewport(self,size,cx) {
  if(!Number.isFinite(size.height))return;
  self.ordinaryViewportHeight=Math.max(0,size.height);
  const metrics=self.ordinaryScroll?.get(self.view);if(metrics){self.ordinaryHandle(metrics,cx);metrics.measure('viewport',size,cx);}
}

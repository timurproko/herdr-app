// One client-local sidebar hold. Only the default choice is durable; the source
// lives in Herdr's cross-mod sessionStorage and is never restored after restart.
import { spaces, layout, shared, setShared, run } from './host.js';
import { sidebarPanels } from './plugins.js';
import * as registry from './plugins.js';
import * as host from './host.js';
import { capturePanelSource, cleanPanelSource } from './panel-context.js';
const KEY = 'custom.panel.tabs', SESSION = 'custom.panel.session';
const views = () => sidebarPanels({enabled:false}).map(panel => panel.id);
const available = () => sidebarPanels().map(panel => panel.id);
const valid = value => value && typeof value.open === 'boolean' && views().includes(value.view);
const FOCUS='custom.panel.focus', CONTEXT_OPEN='custom.panel.context.open';
const allViews=()=>sidebarPanels({enabled:false,scope:'all'}).map(panel=>panel.id);
// Only passive pane/session identity and visibility go into these shared keys.
// SessionStorage itself is isolated between native mod contexts on App 0.1.18.
function sessionRead(key){try{return shared(key);}catch{return null;}}
function sessionWrite(key,value){try{setShared(key,value);return true;}catch{return false;}}
function contextToken(panel,context){try{const token=panel?.context?.session?.(context)??`${panel?.id}:${context?.pane?.pane}`;return typeof token==='string'&&token.length<=512&&!/[\x00-\x1f\x7f]/.test(token)?token:null;}catch{return null;}}
// Read-only active-pane projection. The existing yielded reconciliation turn
// remembers focus, so rendering and provider predicates never persist or do IO.
export function activePanelContext(frame){
  const space=(frame?.groups??spaces()).find(s=>s.active),tab=space?.tabs?.find(t=>t.active);
  if(!tab)return {space:null,tab:null,pane:null};
  const list=(frame?.all??host.panes?.()??[]).filter(p=>p.tab===tab.id);
  const focused=list.filter(p=>p.focused),remembered=sessionRead(FOCUS)?.[JSON.stringify([space.id,tab.id])];
  const candidate=list.find(p=>p.pane===remembered?.pane);
  const candidateContext={space,tab,pane:candidate},provider=candidate?registry.contextualSidebarPanel?.(candidateContext):null;
  const pane=focused.length===1?focused[0]:list.length===1?list[0]:candidate&&remembered.session===contextToken(provider,candidateContext)?candidate:null;
  return {space,tab,pane};
}
export function contextualPanel(){return registry.contextualSidebarPanel?.(activePanelContext())??null;}
const contextualOpen=id=>{const panel=contextualPanel(),context=activePanelContext(),saved=sessionRead(CONTEXT_OPEN)?.[id];return saved?.session===contextToken(panel,context)?saved.open!==false:true;};
const ordinaryChoice=current=>valid(current)?current:{open:true,view:views().includes(shared('custom.panel.view'))?shared('custom.panel.view'):views()[0]};
function sessionValue() { try { return sessionStorage.getItem(SESSION); } catch { return null; } }
function sessionPin() {
  try { const pin = JSON.parse(sessionValue()); return valid(pin) && cleanPanelSource(pin.source) ? pin : null; } catch { return null; }
}
export function panelSource() { return custom() ? cleanPanelSource(store()?.pin?.source) : null; }
// Availability is a projection only: disabling a plugin never erases the hold.
export const panelAvailable = () => spaces().some(s => s.active) && (Boolean(contextualPanel()) || available().length > 0);
export function projectPanelChoice(choice) {
  const contextual=contextualPanel();
  if(contextual)return {open:contextualOpen(contextual.id),view:contextual.id};
  const enabled = available();
  return {open:panelAvailable() && choice.open,view:enabled.includes(choice.view) ? choice.view : enabled[0] ?? choice.view};
}
const equal = (a,b) => a?.open === b?.open && a?.view === b?.view;
const signature = value => JSON.stringify([value.open,value.view]);
function find(node,id) {
  if (node?.id === id) return node;
  return (node?.children ?? []).map(child=>find(child,id)).find(Boolean);
}
export function panelTab(frame) {
  // One snapshot for the captured button target. Its callback still compares
  // this to an uncaptured tab, pane and provider identity before any write.
  const context=activePanelContext(frame),{space,tab,pane}=context;
  if(!tab)return null;
  const provider=registry.contextualSidebarPanel?.(context)??null;
  return {id:tab.id,space:space.id,pin:sessionValue(),pane:pane?.pane??null,context:provider?.id??null,session:contextToken(provider,context)};
}
const sameTab = (a,b) => a == null || b == null ? a === b : a.id === b.id && a.space === b.space && a.pin === b.pin && a.pane === b.pane && a.context === b.context && a.session === b.session;
export function panelSnapshot() {
  const root = layout(), panel = find(root,'panel'), body = find(root,'panel-body');
  if (!panel || !body) return null;
  return {open:!panel.hidden,view:allViews().includes(body.active) ? body.active : views()[0]};
}
function store() {
  const value = shared(KEY);
  if (value == null) return null;
  if (!valid(value.default) || ![1,2].includes(value.version)) return null;
  if (value.version === 1 && (!value.pins || typeof value.pins !== 'object' || Array.isArray(value.pins))) return null;
  return {version:2,default:value.default,pin:sessionPin()};
}
export function panelPinned() { return Boolean(custom() && store()?.pin); }
const custom = () => String(shared('layout') ?? '').toLowerCase() === 'custom';
function save(state) {
  // No fallback to persisted shared state: a storage refusal must not make the
  // held machine/path survive restart or silently create a per-mod-only pin.
  try {
    if (state.pin) sessionStorage.setItem(SESSION,JSON.stringify(state.pin));
    else sessionStorage.removeItem(SESSION);
  } catch { return false; }
  const durable = {version:2,default:state.default};
  if (JSON.stringify(shared(KEY)) !== JSON.stringify(durable)) setShared(KEY,durable);
  globalThis.window?.refresh?.();
  return true;
}
function saveChoice(state,choice) {
  const saved = save(state.pin ? {...state,pin:{...state.pin,...choice}} : {...state,default:choice});
  if (saved && !state.pin) setShared('custom.panel.view',choice.view);
  return saved;
}
function apply(choice) {
  choice = projectPanelChoice(choice);
  const current = panelSnapshot();
  if (!current) return;
  if (current.view !== choice.view) run('layout.select',{stack:'panel-body',child:choice.view});
  if (current.open !== choice.open) run(choice.open ? 'layout.show' : 'layout.hide',{id:'panel'});
}
export function togglePanelPin(tab = panelTab(), on = !panelPinned()) {
  const current = panelSnapshot();
  if (!custom() || !current || !sameTab(tab,panelTab()) || !available().length || contextualPanel()) return false;
  const previous = store();
  if (shared(KEY) != null && !previous) return false;
  const state = previous ?? {version:2,default:current,pin:null};
  if (on === Boolean(state.pin)) return true;
  if (!on) { if (!save({...state,pin:null})) return false; apply(state.default); }
  else {
    if (!tab) return false;
    const source = capturePanelSource(current.view);
    if (!source || !save({...state,pin:{...current,source}})) return false;
  }
  return true;
}
export function togglePanel() {
  if (!panelAvailable()) return false;
  const current = panelSnapshot();
  return current ? changePanel({open:!current.open}) : false;
}
export function changePanel(choice, tab = panelTab()) {
  const current = panelSnapshot();
  if (!custom() || !current || !panelAvailable() || !sameTab(tab,panelTab())) return false;
  const contextual=contextualPanel();
  if(contextual){
    if(choice.view!=null&&choice.view!==contextual.id)return false;
    const state=store();if(shared(KEY)!=null&&!state)return false;
    if(!state&&!save({version:2,default:ordinaryChoice(current),pin:null}))return false;
    if(!sessionWrite(CONTEXT_OPEN,{...sessionRead(CONTEXT_OPEN),[contextual.id]:{session:contextToken(contextual,activePanelContext()),open:choice.open??contextualOpen(contextual.id)}}))return false;
    apply(projectPanelChoice(current));globalThis.window?.refresh?.();return true;
  }
  const enabled = available();
  if (!enabled.length || (choice.view != null && !enabled.includes(choice.view))) return false;
  const state = store(), remembered = shared('custom.panel.view');
  if (shared(KEY) != null && !state) return false;
  const base = state?.pin ?? state?.default;
  const preferred = choice.view ?? base?.view ?? (views().includes(remembered) ? remembered : current.view);
  const view = enabled.includes(preferred) ? preferred : enabled[0];
  const next = {open:choice.open ?? current.open,view};
  if (!valid(next)) return false;
  if (state) { if (!saveChoice(state,choice.view == null && base ? {...next,view:base.view} : next)) return false; }
  else setShared('custom.panel.view',view);
  if (choice.view != null || next.open) run('layout.select',{stack:'panel-body',child:view});
  run(next.open ? 'layout.show' : 'layout.hide',{id:'panel'});
  return true;
}
// Mounted Tabs retains the existing yielded, acknowledgement-aware projection.
export function syncPanelState(owner,cx) {
  if (!cx?.spawn || owner.panelJob) return;
  const tab = panelTab(), current = panelSnapshot(), state = store();
  const focus=activePanelContext(),focusKey=focus.tab?JSON.stringify([focus.space.id,focus.tab.id]):null;
  const rememberedFocus=sessionRead(FOCUS)?.[focusKey];
  const focusChanged=focus.pane && (rememberedFocus?.pane!==focus.pane.pane || rememberedFocus?.session!==contextToken(contextualPanel(),focus));
  const binding = tab ? JSON.stringify([tab.space,tab.id]) : null;
  const unsupported = shared(KEY) != null && !state, shown = spaces().some(s=>s.active);
  if (shown && owner.panelWasEmpty) owner.panelResumeUntil = Date.now()+2000;
  owner.panelWasEmpty = !shown;
  const resuming = shown && owner.panelResumeUntil > Date.now();
  if (custom() && current && unsupported && !shown) owner.panelSuspendedChoice ??= current;
  if (!custom() || !current || unsupported && shown && !owner.panelSuspendedChoice) {
    owner.panelBinding = binding;owner.panelTarget = null;owner.panelApplying = null;return;
  }
  const availabilityNow = () => JSON.stringify([available(),spaces().some(s => s.active),contextualPanel()?.id??null,sessionRead(CONTEXT_OPEN)]);
  const availability = availabilityNow();
  const preferred = state?.pin ?? state?.default ?? owner.panelSuspendedChoice ?? ordinaryChoice(current), desired = projectPanelChoice(preferred);
  const constrained = !equal(preferred,desired), target = signature(desired) + availability;
  const changed = binding !== owner.panelBinding || target !== owner.panelTarget;
  const migration = shared(KEY)?.version === 1, initializing = !state && !unsupported && !shown;
  if (equal(current,desired) && !migration && !initializing && !focusChanged) {
    if (shown) owner.panelSuspendedChoice = null;
    owner.panelBinding = binding;owner.panelTarget = target;owner.panelApplying = null;return;
  }
  const token = JSON.stringify([binding,target]);
  if (!changed && !migration && owner.panelApplying?.token === token && owner.panelApplying.until > Date.now()) return;
  owner.panelBinding = binding;owner.panelTarget = target;
  const before = JSON.stringify(shared(KEY)), session = sessionValue(), job = owner.panelJob = {};
  cx.spawn(async cx => {
    await cx.sleep(0);
    try {
      if (!custom() || !sameTab(tab,panelTab()) || sessionValue() !== session || JSON.stringify(shared(KEY)) !== before || availabilityNow() !== availability) return;
      const context=activePanelContext();
      if(context.pane){
        const remembered=Object.entries(sessionRead(FOCUS)??{}).filter(([key])=>key!==focusKey).slice(-255);
        sessionWrite(FOCUS,Object.fromEntries([...remembered,[focusKey,{pane:context.pane.pane,session:contextToken(contextualPanel(),context)}]]));
      }
      if (!unsupported && (migration || initializing || !state && constrained)) {
        if (!save(state ?? {version:2,default:ordinaryChoice(current),pin:null})) return;
      }
      if (changed || constrained || migration || resuming) {
        owner.panelApplying = {token,until:Date.now()+2000};apply(desired);
      } else {
        const actual = panelSnapshot();
        if (state && !constrained && valid(actual) && !equal(actual,desired)) saveChoice(state,actual);
        owner.panelApplying = null;
      }
    } finally { if (owner.panelJob === job) owner.panelJob = null;cx.notify(); }
  });
}

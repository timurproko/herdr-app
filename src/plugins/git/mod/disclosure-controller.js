// Repository disclosure: saved fold state, per-repository read admission
// tokens and the options control.
import { div } from 'gpui-kit';
import { panelOptionsSlot } from './ui.js';
import { location } from './location.js';
import { AggregatePulls } from './aggregate.js';
import { PullScope } from './pull-scope.js';
import * as panelKit from './panel-kit.js';
import { VIEWS, settingsOf, key } from './view-shared.js';

// Repository-scoped epochs retire only changed groups, including an
// expanded -> collapsed -> expanded transition while a read is held.
export function groupReadToken(self,repo,sync=false) {
  if(sync)self.syncDisclosure();
  return self.disclosureToken(repo);
}

export function disclosureToken(self,repo) {
  const name=repo.toLowerCase();
  // First discover real sections/counts, then enforce remembered folding.
  // Task bootstrap is owned by AggregatePulls, independently of folder state.
  const bootstrap=!self.context?.startsWith('tasks:') && self.repo?.name?.toLowerCase()===name && VIEWS.every(state=>self.pulls?.[state]===null);
  const folded=Boolean(self.foldedRepositories?.has(name)) && !bootstrap;
  self.disclosureReads??=new Map();
  let state=self.disclosureReads.get(name);
  if(!state || state.folded!==folded) {
    state={folded,epoch:self.disclosureReadSequence=(self.disclosureReadSequence??0)+1};self.disclosureReads.set(name,state);
    while(self.disclosureReads.size>256)self.disclosureReads.delete(self.disclosureReads.keys().next().value);
  }
  return folded?null:state.epoch;
}

export function invalidateDisclosure(self,cx) {
  for(const [name,prior]of self.disclosureReads??[]) {
    self.disclosureToken(name);
    if(prior.folded && !self.disclosureReads.get(name)?.folded)self.disclosureDemand=true;
  }
  self.aggregate?.reconcileDisclosure?.();
  self.taskSelectionEpoch=(self.taskSelectionEpoch??0)+1;
  self.pinMotion?.cancel();
  if(cx)self.resumeDisclosure(cx);
}

export function resumeDisclosure(self,cx) {
  if(!self.disclosureDemand || !self.shown())return;
  if(self.context?.startsWith('tasks:')) {
    self.disclosureDemand=false;self.aggregate?.pump?.(cx);return;
  }
  if(!self.repo || !self.root || self.loading || self.pullLoading || self.entryRootPending() || key()!==self.context)return;
  self.disclosureDemand=false;
  if(self.groupReadToken(self.repo.name)===null)return;
  if(self.pulls[self.view]===null || self.seedTabs?.[self.view] || self.entryVerify)self.loadPulls(self.view,cx,true,false);
  else {self.webhookDirty=true;self.flushWebhook(cx);}
}

export function syncDisclosure(self) {
  if(self.foldedRepositories?.sync?.())self.invalidateDisclosure();
}

export function optionsKey(self,frame) {
  const source=location(frame);
  // Coordinator frames deliberately omit the shell directory. Live event
  // guards must use that same identity: this menu belongs to the task home,
  // not its owner's cwd. Ordinary folder menus still guard the exact cwd.
  const target=self.context?.startsWith('tasks:')?{...source,cwd:null}:source;
  return JSON.stringify([self.context,self.view,target,frame?.providerEpoch??self.readEpoch(false),self.shown(frame),self.pullScope?.value]);
}

// A specific agent selected in ordinary Git: the pane reports an agent app.
// A plain shell has no app and keeps disclosure only.
function agentScopeSource(frame) {const source=location(frame);return Boolean(source?.terminal && source.app);}

// Current scope for a selected agent narrows the ordinary list to its own PR.
export function agentScoped(self,frame) {return !self.context?.startsWith('tasks:') && agentScopeSource(frame) && self.scopeChoice()==='tasks';}

export function disclosureCold(self,frame) {return self.context?.startsWith('tasks:')?self.aggregateCold():self.pullFeedback([],frame).cold;}

export function disclosureButton(self,t,f) {
  // syncAggregate already synced the choice for a coordinator this render.
  // Read it before the menu identity key, which includes the choice.
  const coordinator=self.context?.startsWith('tasks:'),scope=coordinator?self.pullScope?.value??'tasks':self.scopeChoice();
  const key=self.optionsKey(f);
  const collapsed=Boolean(self.foldedRepositories?.collapsed);
  const available=!self.disclosureCold(f);
  const choose=(item,cx,opening)=>{
    if(item.id==='disclosure' && !self.disclosureCold()) {
      // A retained menu callback describes one desired state, not a second
      // inversion of whichever default a later render happens to expose.
      self.foldedRepositories.setAll(opening.collapsed);
      self.invalidateDisclosure(cx);
    } else if(['tasks','all'].includes(item.id) && self.context?.startsWith('tasks:')) {
      self.pullScope??=new PullScope();self.pullScope.set(item.id);self.syncAggregate(cx);
    } else if(['tasks','all'].includes(item.id) && agentScopeSource()) {
      // The same stored choice as the coordinator's; the agent list projects it.
      self.pullScope??=new PullScope();self.pullScope.set(item.id);cx?.notify?.();
    }
  };
  const scoped=coordinator || agentScopeSource(f);
  const rows=[{id:'disclosure',label:`${collapsed?'Expand':'Collapse'} all`,
    icon:`mods/custom-changes/sections-${collapsed?'expanded':'collapsed'}.svg`,available},...(scoped?[
      {id:'tasks',label:'Current scope',icon:'mods/custom-changes/git-pull-request.svg',available:true,selected:scope==='tasks',heading:'Show pull requests for'},
      {id:'all',label:'All scopes',icon:'mods/custom-workspace-chrome/layers.svg',available:true,selected:scope==='all'},
    ]:[])];
  return panelOptionsSlot(div().id('git-options-slot'))
    .child(panelKit.optionsPopover(t,{id:'git-options',triggerId:'git-disclosure',label:'Git options',focus:self.optionsFocus,triggerFocus:self.optionsTriggerFocus,
      state:self,property:'gitOptions',key,currentKey:()=>self.optionsKey(),canOpen:()=>self.shown(),
      capture:()=>({collapsed:!collapsed}),rows,onChoose:choose,zoom:settingsOf(f).zoom}));
}

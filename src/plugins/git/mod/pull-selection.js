// Ordinary-list selection projection: which rows, pin and feedback the
// current frame shows. Reads View state; never schedules reads or renders.
import { layout } from './host.js';
import { location } from './location.js';
import { selectionKey as agentKey } from './selection-controller.js';
import { isRepositoryEmptyState } from './notice-footer.js';
import { readOutage } from './pulls.js';

// Keep an explicitly linked PR pinnable even when it is older than page 1.
// This one targeted lookup does not load earlier list pages or alter cursors.
// A branch-only match prefers the shown tab, like the per-tab row selection.
export function pinNumber(self,f) {
  const [first,second]=self.view==='closed'?['closed','open']:['open','closed'];
  const branch=self.selectionOwner().branchHint??self.branch;
  return self.agentPull ?? location(f).pullNumber ?? [...(self.pulls[first]??[]),...(self.pulls[second]??[])]
    .find(pr=>branch && pr.headRefName===branch)?.number;
}

export function repositoryPresentation(self) {
  const current={pulls:self.pulls,counts:self.counts};
  return self.repositoryPublication?.project(current,Boolean(self.pullLoading || self.entryRefreshing))??current;
}

export function pullSelection(self,f) {
  // Missing footer evidence does not veto the explicit-tab or branch fallback.
  const state = self.view, list = self.repositoryPresentation().pulls[state], pullNumber = self.pinNumber(f);
  const related = self.relatedPull && self.relatedPull.number === pullNumber && (state === 'open'
    ? ['open','draft'].includes(self.relatedPull.state) : ['closed','merged'].includes(self.relatedPull.state)) ? self.relatedPull : null;
  // The independent live pin may have moved tabs while its folded sibling
  // snapshot stays frozen. Never leave its old duplicate in the other tab.
  const rows=(list??[]).filter(pr=>pr.number!==self.relatedPull?.number || !self.relatedPull || (state==='open'?['open','draft']:['closed','merged']).includes(self.relatedPull.state))
    .map(pr=>pr.number===related?.number?related:pr);
  let liveRows = related && !rows.some(pr => pr.number === related.number) ? [...rows,related] : rows;
  const scope=JSON.stringify([self.context,self.repo?.name,pullNumber]),selection=agentKey(self.selectedTarget(f));
  const uncertain=self.agentPending===selection || self.agentFailure?.selection===selection || self.relatedFailure?.scope===scope || self.relatedDeferred===scope;
  // An unresolved same-repository selection also holds the last painted pin.
  const hold=self.relatedAbsent!==scope&&(uncertain || pullNumber!=null&&!liveRows.some(pr=>pr.number===pullNumber))&&Boolean(self.error||self.pullError||self.associationError(f)||self.relatedDeferred===scope||self.rootDeferred)
    || self.retainsAssociation(f);
  const previous=self.pullPresentation&&self.pullPresentation.context===self.context&&self.pullPresentation.state===state&&self.pullPresentation.repo===self.repo?.name&&self.pullPresentation.generation===self.repositoryGeneration?self.pullPresentation:null;
  // A targeted-only old pin is not in page one, and loadRelatedPull retires
  // that slot before looking up the new association. Keep its compatible
  // presentation on failure/defer, not after replacement or proven absence.
  const prior=hold&&previous?.pinned;
  if(prior&&!liveRows.some(pr=>pr.number===prior.number)&&self.relatedAbsent!==JSON.stringify([self.context,self.repo?.name,prior.number])){
    const current=[...(self.pulls.open??[]),...(self.pulls.closed??[])].find(pr=>pr.number===prior.number)??prior;
    if((state==='open'?['open','draft']:['closed','merged']).includes(current.state))liveRows=[...liveRows,current];
  }
  const active = hold ? liveRows.find(pr=>pr.number===previous?.pinned?.number) : liveRows.find(pr => pullNumber != null
    ? pr.number === pullNumber : Boolean(self.branch && pr.headRefName === self.branch));
  return {liveRows,active};
}

export function associationError(self,f) {
  const place=location(f);
  if(self.agentFailure?.selection===agentKey(self.selectedTarget(f)))return self.agentFailure.message;
  const scope=JSON.stringify([self.context,self.repo?.name,self.agentPull??place.pullNumber]);
  if(self.relatedFailure?.scope===scope)return self.relatedFailure.message;
  const number=self.agentPull??place.pullNumber;
  const unknown=self.agentPending===agentKey(self.selectedTarget(f)) || number!=null&&![...(self.pulls.open??[]),...(self.pulls.closed??[]),self.relatedPull].some(pr=>pr?.number===number);
  return self.on&&unknown&&!self.repositoryOnline(f)?'Repository machine unavailable; reconnect or refresh to retry':null;
}

export function associationPending(self,f) {
  if(self.pinMotion?.current || self.error || self.pullError || self.associationError(f))return false;
  if(self.rootDeferred&&self.repositoryPresentation().pulls[self.view]!==null)return false;
  const place=location(f);
  const scope=JSON.stringify([self.context,self.repo?.name,self.agentPull??place.pullNumber]);
  if(self.relatedDeferred===scope && self.repositoryPresentation().pulls[self.view]!==null)return false;
  if(self.agentPending===agentKey(self.selectedTarget(f)))return true;
  const number=self.agentPull??place.pullNumber;
  if(self.agentResolved!==agentKey(self.selectedTarget(f)) || number==null || !self.repo)return false;
  const known=[...(self.pulls.open??[]),...(self.pulls.closed??[]),self.relatedPull].some(pr=>pr?.number===number);
  return !known && self.relatedAbsent!==JSON.stringify([self.context,self.repo.name,number]);
}

// While a same-repository selection is unresolved (its footer read, then any
// targeted read of an older destination PR), keep the committed list and the
// exact pin that was last painted, then publish the destination layout once.
// Ends on resolution, failure (actionable error) or authoritative absence.
// A new folder, cold list or uncommitted rows still wait behind Loading.
// Presentation only: reads and actions re-resolve the live selection.
export function retainsAssociation(self,f) {
  const previous=self.pullPresentation;
  return Boolean(previous && self.repositoryPublication?.value && previous.context===self.context && previous.repo===self.repo?.name
    && previous.state===self.view && previous.generation===self.repositoryGeneration && previous.rows.length && self.associationPending(f));
}

export function associationMasked(self,f) {return self.associationPending(f) && !self.retainsAssociation(f);}

export function pullFeedback(self,rows, f) {
  rows ??= self.pinMotion?.current?.snapshot.rows ?? self.pullSelection(f).liveRows;
  if(self.associationMasked(f))return {text:'Loading…',cold:true};
  const list=self.repositoryPresentation().pulls[self.view];
  if(self.root && self.repo && self.groupReadToken(self.repo.name)===null && list===null && !self.error && !self.pullError && !self.associationError(f))return {text:null,cold:false};
  const text=self.error || self.pullError || self.associationError(f) || (!self.root ? (self.loading || location(f).cwd ? 'Loading…' : 'No folder')
    : list === null ? 'Loading…' : `No ${self.view} pull requests`);
  return {text,cold:!rows.length && text==='Loading…'};
}

export function outageNotice(self,f,entry) {
  if(entry?.catchingUp)return null;
  const repo=entry?entry.repository?.repo:self.repo,deferrals=entry?.repository?.deferrals;
  const pin=entry?entry.selectedNumber??entry.pinned?.number??null:self.pinNumber(f);
  const scope=JSON.stringify([entry?.context??self.context,repo?.name,pin]);
  const notice=error=>error?readOutage({...error,since:Math.max(error.since,(entry?deferrals?.since:self.readScopeSince)??0)}):null;
  const folded=self.foldedRepositories?.has(repo?.name?.toLowerCase()),checks=entry?deferrals?.checks:self.checksReadDeferral;
  const related=entry?deferrals?.related:self.relatedReadDeferral,pulls=entry?deferrals?.pulls:self.pullDeferrals;
  return (!folded?notice(pulls?.[self.view]):null)
    ||(related?.scope===scope?notice(related.error):null)
    ||(checks&&checks.repository===repo?.name&&(!folded||checks.pin!=null&&checks.pin===pin)?notice(checks.error):null);
}

export function ordinaryReadNotices(self,f,entry) {
  if(entry?.catchingUp)return [];
  const repo=entry?entry.repository?.repo:self.repo,folded=self.foldedRepositories?.has(repo?.name?.toLowerCase());
  const error=entry?entry.error:self.error||self.pullError||self.associationError(f),page=entry?entry.repository?.errors?.page:self.pageError;
  return [{id:'git-read-error',text:isRepositoryEmptyState(error)?null:error,error:true},
    {id:'git-outage',text:self.outageNotice(f,entry)},
    {id:'git-page-error',text:!folded&&page?.state===self.view?page.message:null,error:true}];
}

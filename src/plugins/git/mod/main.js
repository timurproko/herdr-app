// Custom: GitHub pull requests for the repository under the focused folder.
import { View, div, svg, PathBuilder, Background } from 'gpui-kit';
import { v_flex, h_flex } from 'gpui-base';
import * as base from 'gpui-base';
import { TaskReveal } from './task-reveal.js';
import { RepositoryDisclosure } from './repository-disclosure.js';
import { RowPresentations } from './row-presentation.js';
import { SidebarScrollState } from './sidebar-scroll.js';
import { topFade, bottomFade } from './scroll-fade.js';
import { U, TRAILING, menuFootprint, trailingInset, headerTools, reveal, subtleActionFill, refreshButton, refreshFeedbackActive, sidebarSectionHeader, sidebarNumericSlot, iconButton } from './ui.js';
import { exec, theme, run, layout, openOverlay, closeOverlay, props, notify, nextCommand, window, settings } from './host.js';
import { location } from './location.js';
import * as placeModel from './location.js';
import { AgentLinks } from './agent-links.js';
import * as agentModel from './agent-links.js';
import { AggregatePulls } from './aggregate.js';
import { CoordinatorPages } from './coordinator-pages.js';
import { PullScope } from './pull-scope.js';
import { RepositoryController } from './repository-controller.js';
import { SelectionController, selectionKey as agentKey, selectionTarget as qualifySelection } from './selection-controller.js';
import { PresentationMemory } from './presentations.js';
import { EntryAdapter, entryIdentity } from './entry-adapter.js';
import { projectRepositoryEntry } from './entry-projection.js';
import { PaintedLayout, layoutKey } from './painted-layout.js';
import { framePart, recoverFrame } from './frame-recovery.js';
import { GitWebhooks } from './webhooks.js';
import { GitNotices } from './notices.js';
import * as host from './host.js';
import { EnrollmentPicker } from './enrollment-picker.js';
import { noticeCard, noticeFooter, isRepositoryEmptyState } from './notice-footer.js';
import { labelColors } from './label-colors.js';
import { PinSwap, PIN_SWAP_MS } from './pin-swap.js';
import { panelPin } from './panel-pin.js';
import { openSettings } from './settings-dialog.js';
import { headerTool, contextMenu } from './panel-kit.js';
import * as panelKit from './panel-kit.js';
import { changePanel } from './panel-state.js';
import { sidebarPanelEnabled } from './plugins.js';
import * as pluginRuntime from './plugins.js';
import { sidebarTitle } from './sidebar-title.js';
import { repositoryLabel, MANAGED_STAGES, stageLabels, countArgs, parseCounts, pullError, pullFailure, PR_PAGE_SIZE, gitReads, repositoryRead, repositoryFailure, quietRead, retryRead, readOutage, GITHUB_RETRYING, readPullPage, readTargetPulls, rememberPull, pendingChecksArgs, parsePendingChecks, refreshPullFacts, pullStateArgs, parsePullStates, pullPayload, pullRetryAfter, ChecksFallback, CHECKS_BATCH_SIZE, stateBatches, needsChecks } from './pulls.js';

const VIEWS = ['open', 'closed'];
const VIEW_KEY = 'custom.git.view';
const LOCAL_CONTEXT_TTL = 10000; // shell branch/footer only, never a GitHub poll
const BREATHE_MS = 2400;
const LINE_FADE_MS = 140;
const GIT_VIEWS_HEIGHT = 40;
const NOTICE_FOOTER_MAX = 120;
// The panel's 1px border plus this padding matches Spaces' 8px outer gutter.
const LIST_INSET = 7;
const REPOSITORY_LINE_HEIGHT = `${U.font*1.5}px`;
// Halve the complete stage-to-row gap (row inset + old half-slot padding),
// without moving the row's robot target or any shared header consumer.
const STAGE_TRAILING_PADDING = (TRAILING.slot/2 - trailingInset(U.insetControl,LIST_INSET))/2;
const TEXT_CACHE_LIMIT = 512;
const STAGE_CONTROL_OFFSET = 50; // 6px inset + title/byline and their gaps.
function find(node, id) { return node?.id === id ? node : (node?.children ?? []).map(c => find(c, id)).find(Boolean); }
// Repository data survives agent/tab changes in the same machine and folder.
// Render passes its one native identity snapshot (`f`, the frame) explicitly
// to every synchronous lookup. Nothing reads it ambiently: callbacks, timers
// and async guards call these helpers without one and resolve live state, even
// after a native deadline abort skipped render's cleanup.
const machinesOf = f => f?.hosts ?? host.machines();
const settingsOf = f => f?.settings ?? settings();
const folderKey = ({cwd,on}) => JSON.stringify([cwd,on]);
const key = f => folderKey(location(f));
const ROOT_INTERRUPTED='Repository read interrupted; refresh to retry';
const CONTROLLER_CONTEXT=Symbol('git.controller-context');
const BASE_CONTEXT=Symbol('git.base-context');

export default class Changes extends View {
  constructor(...args){super(...args);this.entryAdapter=new EntryAdapter(cx=>this.controllerTurn(cx));this.repositoryOwner();this.selectionOwner();this.paintedLayout=new PaintedLayout();}
  // Active view integration: existing orchestration/actions forward to the
  // independent owners. These accessors hold no duplicate domain state.
  repositoryOwner() {
    return this.repositoryController??=new RepositoryController({
      shown:()=>this.shown(),view:()=>this.view,
      readEpoch:includeManual=>this.readEpoch(includeManual),refreshPending:()=>Boolean(this.refreshDemand),resumeRefresh:cx=>this.resumeRefresh(cx),
      groupReadToken:(repo,sync)=>this.groupReadToken(repo,sync),
      refreshPin:(cx,force)=>this.loadRelatedPull(cx,force),
      flushWebhook:cx=>this.flushWebhook(cx),
      cancelMotion:()=>this.pinMotion?.cancel(),
      beforeRefresh:cx=>{this.syncDisclosure();this.recoverReadTasks();return this.syncAggregate(cx);},
      presentationSource:()=>({memory:this.aggregate?.presentations,generation:this.aggregate?.presentationGeneration}),
      sourceCurrent:source=>this.sourceCurrent(source),
      cachedRepository:(target,frame)=>this.agentLinks?.cachedRepository?.(target,frame),
      forgetRepository:target=>this.agentLinks?.forgetRepository?.(target),
      resetRepository:options=>this.resetRepository(options),
      syncSelection:(cx,force)=>this.syncAgent(cx,force),
      retainsDestination:(target,context,repo)=>{const swap=this.pinMotion?.current;return Boolean(swap&&swap.target===target.terminal&&swap.folder===context&&swap.repo===repo);},
      retainsRoot:(context,repo)=>this.pinMotion?.current?.context===context&&this.pinMotion.current.repo===repo,
      enterContext:(target,context,retained)=>{
        this.sectionEntry=Boolean(target.space);
        if(retained){const swap=this.pinMotion.current;this.paintedLayout.rebase(swap.context,context,swap.repo);if(this.ordinaryScrollScope===swap.context)this.ordinaryScrollScope=context;this.pinMotion.rebase(context);this.selectionOwner().reset();}
      },
    });
  }
  selectionOwner() {
    return this.selectionController??=new SelectionController({
      enabled:()=>sidebarPanelEnabled('changes'),shown:()=>this.shown(),
      input:frame=>this.selectionInput(frame),current:()=>this.selectionInput(undefined,false),manualRead:()=>this.manualRead,
      refreshPending:()=>Boolean(this.refreshDemand),resumeRefresh:cx=>this.resumeRefresh(cx),
    });
  }
  selectedTarget(frame) {return qualifySelection(location(frame),frame?.list??host.terminals());}
  selectionInput(frame,hints=true) {
    const owner=this.repositoryOwner(),target=this.selectedTarget(frame),repository=owner.repo?.name;
    return {target,context:owner.context,repository,generation:this.readEpoch(false),epoch:this.readEpoch(),root:owner.root,
      loading:owner.loading,error:owner.error,rootPending:owner.rootPending(),branch:owner.branch,
      labelled:hints&&repository?this.agentLinks?.pullNumber?.(target.terminal,repository,frame):null,
      cached:hints&&repository?this.agentLinks?.cachedAssociation?.(target,repository,frame):null};
  }
  get pullPresentation(){return this.paintedLayout?.value??null;}
  set pullPresentation(value){(this.paintedLayout??=new PaintedLayout()).accept(value);}
  get agentPull(){return this.selectionOwner().number;} set agentPull(value){this.selectionOwner().number=value;}
  get selection(){return this.selectionOwner().identity;} set selection(value){this.selectionOwner().identity=value;}
  get agentRequest(){return this.selectionOwner().request;} set agentRequest(value){this.selectionOwner().request=value;}
  get agentResolved(){return this.selectionOwner().resolved;} set agentResolved(value){this.selectionOwner().resolved=value;}
  get agentPending(){return this.selectionOwner().pending;} set agentPending(value){this.selectionOwner().pending=value;}
  get agentFailure(){return this.selectionOwner().failure;} set agentFailure(value){this.selectionOwner().failure=value;}
  get agentRetry(){return this.selectionOwner().retry;} set agentRetry(value){this.selectionOwner().retry=value;}
  get agentAssociations(){return this.selectionOwner().history;} set agentAssociations(value){this.selectionOwner().history=value;}
  get context(){return this.repositoryOwner().context;} set context(value){this.repositoryOwner().context=value;}
  get on(){return this.repositoryOwner().on;} set on(value){this.repositoryOwner().on=value;}
  get loading(){return this.repositoryOwner().loading;} set loading(value){const owner=this.repositoryOwner();owner.loading=value;owner.publishState();}
  get rootRequest(){return this.repositoryOwner().rootRequest;} set rootRequest(value){this.repositoryOwner().rootRequest=value;}
  get error(){return this.repositoryOwner().error;} set error(value){const owner=this.repositoryOwner();owner.error=value;owner.publishState();}
  get root(){return this.repositoryOwner().root;} set root(value){const owner=this.repositoryOwner();owner.root=value;owner.publishState();}
  get repo(){return this.repositoryOwner().repo;} set repo(value){const owner=this.repositoryOwner();owner.repo=value;owner.publishState();}
  get counts(){return this.repositoryOwner().counts;} set counts(value){this.repositoryOwner().counts=value;}
  get branch(){return this.repositoryOwner().branch;} set branch(value){this.repositoryOwner().branch=value;}
  get pulls(){return this.repositoryOwner().pulls;} set pulls(value){this.repositoryOwner().pulls=value;}
  get pullsAt(){return this.repositoryOwner().pullsAt;} set pullsAt(value){this.repositoryOwner().pullsAt=value;}
  get pullDepth(){return this.repositoryOwner().pullDepth;} set pullDepth(value){this.repositoryOwner().pullDepth=value;}
  get pages(){return this.repositoryOwner().pages;} set pages(value){this.repositoryOwner().pages=value;}
  get pageError(){return this.repositoryOwner().pageError;} set pageError(value){this.repositoryOwner().pageError=value;}
  get loadingState(){return this.repositoryOwner().loadingState;} set loadingState(value){this.repositoryOwner().loadingState=value;}
  get appending(){return this.repositoryOwner().appending;} set appending(value){this.repositoryOwner().appending=value;}
  get pullErrors(){return this.repositoryOwner().pullErrors;} set pullErrors(value){this.repositoryOwner().pullErrors=value;}
  get pullError(){return this.repositoryOwner().pullError;} set pullError(value){const owner=this.repositoryOwner();owner.setPullError(this.view??'open',value);owner.publishState();}
  get pullLoading(){return this.repositoryOwner().pullLoading;} set pullLoading(value){const owner=this.repositoryOwner();owner.pullLoading=value;owner.publishState();}
  get pullRequest(){return this.repositoryOwner().pullRequest;} set pullRequest(value){this.repositoryOwner().pullRequest=value;}
  get relatedKey(){return this.repositoryOwner().relatedKey;} set relatedKey(value){this.repositoryOwner().relatedKey=value;}
  get relatedPull(){return this.repositoryOwner().relatedPull;} set relatedPull(value){this.repositoryOwner().relatedPull=value;}
  get relatedRequest(){return this.repositoryOwner().relatedRequest;} set relatedRequest(value){const owner=this.repositoryOwner();owner.relatedRequest=value;owner.publishState();}
  get relatedRetry(){return this.repositoryOwner().relatedRetry;} set relatedRetry(value){this.repositoryOwner().relatedRetry=value;}
  get relatedAbsent(){return this.repositoryOwner().relatedAbsent;} set relatedAbsent(value){this.repositoryOwner().relatedAbsent=value;}
  get relatedFailure(){return this.repositoryOwner().relatedFailure;} set relatedFailure(value){this.repositoryOwner().relatedFailure=value;}
  get relatedDeferred(){return this.repositoryOwner().relatedDeferred;} set relatedDeferred(value){this.repositoryOwner().relatedDeferred=value;}
  get entrySeed(){return this.repositoryOwner().entrySeed;} set entrySeed(value){this.repositoryOwner().entrySeed=value;}
  get seedTabs(){return this.repositoryOwner().seedTabs;} set seedTabs(value){this.repositoryOwner().seedTabs=value;}
  get entrySource(){return this.repositoryOwner().entrySource;} set entrySource(value){this.repositoryOwner().entrySource=value;}
  get entryRefreshing(){return this.repositoryOwner().entryRefreshing;} set entryRefreshing(value){this.repositoryOwner().entryRefreshing=value;}
  get entryAttempted(){return this.repositoryOwner().entryAttempted;} set entryAttempted(value){this.repositoryOwner().entryAttempted=value;}
  get entryRootReady(){return this.repositoryOwner().entryRootReady;} set entryRootReady(value){this.repositoryOwner().entryRootReady=value;}
  get entryVerify(){return this.repositoryOwner().entryVerify;} set entryVerify(value){this.repositoryOwner().entryVerify=value;}
  get repositoryGeneration(){return this.repositoryOwner().repositoryGeneration;} set repositoryGeneration(value){this.repositoryOwner().repositoryGeneration=value;}
  get repositoryPublication(){return this.repositoryOwner().repositoryPublication;} set repositoryPublication(value){this.repositoryOwner().repositoryPublication=value;}
  get orphanReadRetries(){return this.repositoryOwner().orphanReadRetries;} set orphanReadRetries(value){this.repositoryOwner().orphanReadRetries=value;}
  get rootRetryAuthorized(){return this.repositoryOwner().rootRetryAuthorized;} set rootRetryAuthorized(value){this.repositoryOwner().rootRetryAuthorized=value;}
  get readWake(){return this.repositoryOwner().readWake;} set readWake(value){this.repositoryOwner().readWake=value;}
  get manualRead(){return this.repositoryOwner().manualRead;} set manualRead(value){this.repositoryOwner().manualRead=value;}
  get fallbackRequest(){return this.repositoryOwner().fallbackRequest;} set fallbackRequest(value){const owner=this.repositoryOwner();owner.fallbackRequest=value;owner.publishState();}
  get webhookDirty(){return this.repositoryOwner().webhookDirty;} set webhookDirty(value){this.repositoryOwner().webhookDirty=value;}
  get disclosureDemand(){return this.repositoryOwner().disclosureDemand;} set disclosureDemand(value){this.repositoryOwner().disclosureDemand=value;}
  get factOrder(){return this.repositoryOwner().factOrder;} set factOrder(value){this.repositoryOwner().factOrder=value;}
  get rootReadWake(){return this.repositoryOwner().rootReadWake;} set rootReadWake(value){this.repositoryOwner().rootReadWake=value;}
  get rootDeferred(){return this.repositoryOwner().rootDeferred;} set rootDeferred(value){this.repositoryOwner().rootDeferred=value;}
  get pullDeferrals(){return this.repositoryOwner().pullDeferrals;} set pullDeferrals(value){this.repositoryOwner().pullDeferrals=value;}
  get checksReadDeferral(){return this.repositoryOwner().checksReadDeferral;} set checksReadDeferral(value){this.repositoryOwner().checksReadDeferral=value;}
  get relatedReadDeferral(){return this.repositoryOwner().relatedReadDeferral;} set relatedReadDeferral(value){this.repositoryOwner().relatedReadDeferral=value;}
  get readScopeSince(){return this.repositoryOwner().readScopeSince;} set readScopeSince(value){this.repositoryOwner().readScopeSince=value;}
  get ciRevision(){return this.repositoryOwner().ciRevision;} set ciRevision(value){this.repositoryOwner().ciRevision=value;}

  controllerContext(cx,admission=false) {
    if(!cx)return cx;
    if(cx[CONTROLLER_CONTEXT]&&!admission)return cx;
    const base=cx[BASE_CONTEXT]??cx;
    const wrap=handler=>next=>handler(this.controllerContext(next));
    const timerHandler=handler=>{
      const epoch=this.readEpoch(false),context=this.context;
      return next=>{
        const view=this.controllerContext(next);
        // Let timer owners retire their own wake/lease even after navigation.
        // Only their obsolete notification must not admit a new panel turn.
        return handler({...view,notify:()=>{if(this.readEpoch(false)===epoch&&this.context===context)view.notify();}});
      };
    };
    return {[CONTROLLER_CONTEXT]:true,[BASE_CONTEXT]:base,
      notify:()=>{if(!admission&&this.entryAdapter.started)this.entryAdapter.request(base);return base.notify?.();},
      spawn:typeof base.spawn==='function'?(handler,...options)=>base.spawn(wrap(handler),...options):undefined,
      sleep:typeof base.sleep==='function'?ms=>base.sleep(ms):undefined,
      timer:base.timer?{
        after:(ms,handler,...options)=>base.timer.after(ms,timerHandler(handler),...options),
        every:typeof base.timer.every==='function'?(ms,handler,...options)=>base.timer.every(ms,timerHandler(handler),...options):undefined,
      }:undefined,
    };
  }

  controllerTurn(cx) {
    if(this.renderClosed)return;
    this.recoverReadTasks();
    const frame=this.captureInput({live:true}),next=this.controllerContext(cx,true);
    this.resumeRefresh(next,false);this.syncMotionPreference(next,frame);this.syncDisclosure(next);
    if(!sidebarPanelEnabled('changes')) {
      this.aggregate?.stop();this.webhooks?.stop();this.notices?.stop();this.enrollmentPicker?.stop();this.selectionOwner().stop();
      this.rootRequest=null;this.pullRequest=null;this.loading=false;this.pullLoading=false;this.resetRepository();this.context=null;
    } else if(!this.syncAggregate(next,frame))this.prepareOrdinary(next,frame);
    this.repositoryOwner().commit();this.publishedEntryIdentity=frame.entryIdentity;
    cx.notify?.();
    return this.rootRequest?.task;
  }

  prepareOrdinary(cx,frame) {
    this.enrollmentPicker?.stop();
    const mappedRepository=this.agentLinks?.cachedRepository?.(location(frame),frame);
    if(this.repositoryGeneration!==undefined&&this.repositoryGeneration!==this.aggregate?.presentationGeneration
      ||(this.entrySeed||Object.values(this.seedTabs??{}).some(Boolean))&&!this.sourceCurrent(this.entrySource)
      ||key(frame)===this.context&&this.repo&&mappedRepository&&this.repo.name.toLowerCase()!==mappedRepository.toLowerCase()) {
      this.resetRepository();this.rootRequest=null;this.loading=false;this.context=null;
    }
    if(key(frame)!==this.context||this.entryRefreshing&&!this.entryAttempted&&!this.entryRootReady&&!this.error&&!this.loading&&this.shown())this.refresh(cx,false,frame);
    this.repositoryOwner().retime();
    this.syncAgent(cx,false,frame);this.resumeDisclosure(cx);
    if(this.shown()&&this.pullsDue(this.view))this.loadPulls(this.view,cx,false,false,false,frame);
    this.loadRelatedPull(cx,false,frame);this.settleManualRefresh();this.syncWebhooks(cx);this.scheduleDiscovery(cx);
    if(!this.shown())this.pinMotion?.cancel();
    this.notices??=new GitNotices();this.panelNotice=this.notices.sync(cx,{enabled:this.shown(),repository:this.repo?.name,pending:Boolean(this.loading||(this.root&&!this.repo&&!this.pullError))});
    this.syncChecksFallback(cx,frame);
  }

  captureInput({live=false}={}) {
    const frame={...(this.agentLinks?.presentationSnapshot?.()??{})};
    frame.settings=settings();frame.epoch=this.readEpoch();frame.providerEpoch=this.readEpoch(false);frame.noticeScope=this.notices?.configuration?.().scope;
    frame.providerRevisions=pluginRuntime.pluginPullRevisions?.()??null;
    const hint=placeModel.entryLocation?.(frame)??location(frame);
    const parents=new Set([hint.space,this.repositoryOwner().published?.source?.parent,this.aggregate?.context?.parent]);
    for(const saved of this.aggregate?.presentations?.values?.()??[]){parents.add(saved.parent);parents.add(saved.snapshot?.source?.parent);}
    frame.pullPresentations=pluginRuntime.pluginPullPresentations?.([...parents].filter(parent=>typeof parent==='string'),{snapshot:frame});
    const context=frame.pullPresentations?.[hint.space]??this.aggregate?.context;
    const coordinator=frame.pullPresentations?frame.pullPresentations[hint.space]?.kind==='tasks':this.context?.startsWith('tasks:')&&(context?.parent??null)===(hint.space??null);
    const target=live||!coordinator?location(frame):hint;frame.place=target;
    if(frame.all&&frame.list&&frame.groups) {
      const members=coordinator?new Set((context?.tasks??context?.links??[]).filter(task=>!task.historical).map(task=>task.terminal)):null;
      frame.targets??=agentModel.agentTargets?.(frame,members?address=>members.has(address):undefined);
      if(frame.targets)frame.targetMap??=new Map(frame.targets.map(target=>[target.address,target]));
    }
    // Native Task completion can skip JS finally. Observe only its terminal
    // lease state here; the coalesced post-yield turn performs bounded recovery.
    const endedReads=[Boolean(this.loading&&this.rootRequest?.task?.is_done?.()),Boolean(this.pullLoading&&this.pullRequest?.task?.is_done?.())];
    frame.entryIdentity=entryIdentity({...target,cwd:coordinator?null:target.cwd,revision:JSON.stringify([this.shown(),sidebarPanelEnabled('changes'),frame.providerEpoch,frame.providerRevisions,Object.entries(frame.pullPresentations??{}).map(([space,context])=>[space,context?.scope,context?.presentationGeneration,context?.stale,context?.loading,context?.verification,context?.links?.map(link=>[link.url,link.terminal,link.task,link.historical,link.space])]),frame.noticeScope,endedReads,target.app,target.pullNumber,target.git,this.selectedTarget(frame).incarnation,
      frame.hosts?.map(m=>[m.name,m.layout]),frame.targets?.map(t=>t.key),frame.groups?.map(s=>[s.id,s.machine,s.tabs?.map(t=>[t.id,t.active,t.name])]),
      frame.list?.map(t=>[t.address,t.state,t.labels?.['crew.kind'],t.labels?.['crew.pr'],t.labels?.['crew.round'],t.labels?.['crew.finding'],t.labels?.['crew.approved']])])});
    return frame;
  }

  entryPresentation(frame=this.captureInput(),catchingUp=true) {
    if(frame.entryProjection?.catchingUp===catchingUp)return frame.entryProjection;
    const owner=this.repositoryOwner(),aggregate=this.aggregate,target=location(frame),scope=folderKey(target);
    const memory=new PresentationMemory();
    for(const [id,saved]of aggregate?.presentations??[])memory.set(id,saved);
    if(aggregate?.context&&aggregate.published)memory.set(aggregate.context.scope,{scope:aggregate.context.scope,parent:aggregate.context.parent,machine:aggregate.context.machine,
      providerGeneration:aggregate.context.presentationGeneration??0,entries:[...aggregate.entries],published:[...aggregate.published],
      ...(aggregate.mode==='all'?{allScope:true,totals:[...aggregate.pages].map(([repo,p])=>[repo,{open:p.open.count,closed:p.closed.count}])}:{})});
    const validGeneration=aggregate?.presentationGeneration===undefined||aggregate.presentationGeneration===JSON.stringify([aggregate?.mode==='all'?`${frame.providerEpoch}:all`:frame.providerEpoch,aggregate.providerGeneration??0]);
    const validSource=source=>{
      const context=frame.pullPresentations?.[source?.parent];
      return Boolean(context?.kind==='tasks'&&context.scope===source?.scope&&(context.machine??null)===(source.machine??null)&&(context.presentationGeneration??0)===(source.providerGeneration??0));
    };
    const state=owner.published,sourceValid=validSource(state?.source);
    const seeded=tab=>state?.seedTabs?.[tab]??state?.seed;
    // A fresh page does not depend on an unselected tab's old task seed.
    // Incompatible seed rows must still be excluded from branch/pin fallback.
    const current=validGeneration&&(!seeded(this.view)||sourceValid)?{...state,
      pulls:Object.fromEntries(VIEWS.map(tab=>[tab,!seeded(tab)||sourceValid?state.pulls[tab]:null])),
      committed:Boolean(owner.repositoryPublication.value)}:null;
    // Project the same remember-before-restore order without touching the
    // bounded controller cache. The real turn performs the actual transfer.
    const published=owner.repositoryPublication.value;
    if(validGeneration&&published?.root&&published.repo?.name&&!published.context?.startsWith('tasks:')&&published.generation===aggregate?.presentationGeneration)
      memory.set(JSON.stringify(['repository',published.on??null,published.repo.name.toLowerCase()]),published);
    const name=this.agentLinks?.cachedRepository?.(target,frame)??aggregate?.presentations?.name?.(target.cwd,target.on);
    const saved=validGeneration?memory.repository(target.on,name,validSource):null;
    const swap=this.pinMotion?.current;
    const carry=Boolean(validGeneration&&current&&swap&&swap.folder===scope&&swap.target===target.terminal&&swap.repo===current.repo?.name);
    const motion=carry&&(swap.snapshot.arrival||current.pulls?.[this.view]===null||current.pulls?.[this.view]?.some(pr=>pr.number===swap.number));
    const handoff=carry?{motion,rows:swap.snapshot.rows,pinned:swap.snapshot.pinned}:null;
    const repo=(current?.context===scope||carry?current:saved)?.repo?.name;
    const labelled=repo?this.agentLinks?.pullNumber?.(target.terminal,repo,frame):null;
    const cached=repo?this.agentLinks?.cachedAssociation?.(target,repo,frame):null;
    const selected=this.selectedTarget(frame),footer=this.agentAssociations?.get(JSON.stringify([agentKey(selected),repo?.toLowerCase()]));
    const footerFresh=footer&&Date.now()-footer.at<LOCAL_CONTEXT_TTL;
    const selection=this.selectionOwner().published;
    const resolved=selection?.key===agentKey(selected)&&selection.resolved===selection.key&&selection.context===scope
      &&(selection.repository??null)===(repo??null)&&selection.generation===frame.providerEpoch;
    const known=labelled!=null||Boolean(cached)||Boolean(footerFresh)||resolved||!['a1','claude-code'].includes(target.app)&&current?.context===scope&&Boolean(current.root)&&!current.work?.root&&(!current.entryVerify||current.entryRootReady);
    // The qualified owner has already reconciled live evidence. Its accepted
    // null/branch decision is authoritative too; discovery/history are hints
    // only until that selection has a resolved publication.
    const association=resolved?{known:true,number:selection.number,branch:selection.branch,error:this.associationError(frame)}
      :{known,number:labelled??cached?.number??(footerFresh?footer.number:null),branch:cached?.branch??(current?.context===scope?current.branch:null),
        error:this.associationError(frame)};
    return frame.entryProjection=projectRepositoryEntry({target,view:this.view,current,context:validGeneration&&current?current.context:null,saved,association,previous:this.pullPresentation,related:current?.target?.pull,handoff,absentScope:current?.target?.absent,catchingUp,online:!target.on||Boolean(frame.hosts?.some(machine=>machine.name===target.on&&machine.layout==='ready')),
      folded:Boolean(repo&&this.foldedRepositories?.has(repo))});
  }
  get presentation(){return this.entryPresentation();}

  init(_props, cx) {
    const menu = props()?.pullMenu;
    if (menu) {
      this.pullMenu = menu;
      this.menuHandle = cx.focus_handle();
      this.menuHandle.focus();
      return;
    }
    this.entryAdapter.start();this.enableReadDiagnostics();
    // Focus outlives render; the host forbids allocating handles in renderAggregate.
    this.enrollmentFocus = cx.focus_handle();
    this.optionsFocus = cx.focus_handle();
    this.optionsTriggerFocus = cx.focus_handle();
    this.headerHovered = false;
    this.agentLinks = new AgentLinks(() => this.shown(),()=>this.readEpoch());
    let view = null;
    try { view = localStorage.getItem(VIEW_KEY); } catch {}
    this.view = VIEWS.includes(view) ? view : 'open';
    this.foldedRepositories = new RepositoryDisclosure();
    // Old installations may have remembered the retired Changes tab.
    if (view !== this.view) try { localStorage.setItem(VIEW_KEY, this.view); } catch {}
    this.resetRepository();
    this.refresh(cx);this.syncMotionPreference(this.controllerContext(cx));
    this.notices??=new GitNotices();this.panelNotice=this.notices.sync(this.controllerContext(cx),{enabled:this.shown(),repository:null,pending:true});
    cx.timer.every(LOCAL_CONTEXT_TTL, cx => {
      if (this.shown()) this.refresh(cx);
    });
  }

  enableReadDiagnostics() {
    // GitReads invokes this best-effort sink only after yielding. Evidence is
    // local runtime state, never a preference or read/action authorization.
    gitReads(exec).onDiagnostic=record=>{
      const key='custom.git.read-diagnostics',state=host.shared(key);
      const entries={...(state?.version===1?state.entries:{})},prior=entries[record.key];
      if(prior && (prior.startedAt>record.startedAt || prior.startedAt===record.startedAt && prior.attempt>record.attempt))return;
      entries[record.key]=record;
      const bounded=Object.entries(entries).sort((a,b)=>b[1].at-a[1].at).slice(0,128);
      host.setShared(key,{version:1,entries:Object.fromEntries(bounded)});
    };
  }

  close() {
    this.loadingLineState=null;this.paintedLayout.close();
    this.renderClosed=true;this.entryAdapter.close();this.renderAttempt=null;this.agentPresentation=null;this.selectionOwner().stop();
    this.checksFallback?.stop();this.factOrder?.reset();
    this.enrollmentPicker?.stop();this.aggregate?.stop();this.webhooks?.stop();this.notices?.stop();
    this.rootRequest=null;this.pullRequest=null;this.relatedRequest=null;
    for(const metrics of this.ordinaryScroll?.values()??[])metrics.handle?.release();
    for(const handle of this.retiredOrdinaryHandles??[])handle.release();
    for(const window of this.taskWindows?.values()??[])window.handle?.release();
    for(const handle of this.retiredTaskHandles??[])handle.release();
  }

  readEpoch(includeManual=true) {let epoch=0;try{epoch=host.shared('custom.git.presentation-generation')??0;}catch{}return includeManual&&this.manualEpoch?`${epoch}:${this.manualEpoch}`:epoch;}

  requestRefresh(cx) {
    if(!this.shown())return;
    this.manualEpoch=(this.manualEpoch??0)+1;
    this.webhooks?.retryNow();this.notices?.retryNow();
    if(this.context?.startsWith('tasks:')){this.aggregate?.refresh(cx);return;}
    // Keep the native flight accounted for until it settles; repeated clicks
    // replace one demand instead of clearing latches or spawning duplicate IO.
    this.refreshDemand={context:this.context,epoch:this.readEpoch()};
    this.resumeRefresh(cx);cx.notify();
  }

  resumeRefresh(cx,notify=true) {
    const demand=this.refreshDemand;if(!demand)return;
    if(demand.context!==this.context || demand.epoch!==this.readEpoch() || !this.shown()){this.refreshDemand=null;return;}
    if(this.loading || this.pullLoading || this.relatedRequest || this.fallbackRequest || this.agentRequest)return;
    this.refreshDemand=null;
    const context=this.context,epoch=this.readEpoch();
    gitReads(exec).finishManual(this.manualRead,false);
    const manual=gitReads(exec).beginManual({on:location().on},()=>this.manualRead===manual && this.context===context
      && this.readEpoch()===epoch && this.shown() && sidebarPanelEnabled('changes'));
    this.rootRetryAuthorized=true;this.manualRead=manual;this.readWake=null;this.rootReadWake=null;this.agentLinks?.invalidate?.();
    this.relatedKey=null;this.relatedRetry=null;this.relatedAbsent=null;this.agentRetry=null;
    if(this.entryVerify){this.entryRefreshing=true;this.entryAttempted=false;}
    this.refresh(cx,notify);this.loadPulls(this.view,cx,true,notify);
  }
  repositoryOnline(f) {return this.repositoryOwner().online(f);}

  // A restored root belongs to the cached presentation, not this destination.
  entryRootPending() {return this.repositoryOwner().rootPending();}

  rememberRepository() {this.repositoryOwner().remember();}
  commitRepository() {return this.repositoryOwner().commit();}

  sourceCurrent(source) {
    if(!source?.parent)return false;
    const context=this.aggregate?.currentContext?.({presentation:true,space:source.parent});
    return context?.scope===source.scope && (context.machine??null)===(source.machine??null)
      && (context.presentationGeneration??0)===(source.providerGeneration??0);
  }

  resetRepository(options={}) {
    this.repositoryOwner().reset(options);this.checksFallback?.stop();this.refreshDemand=null;
    // Geometry outlives data resets: native size callbacks are changed-only.
    this.pinMotion??=new PinSwap();this.pinMotion.cancel();
    this.agentPress=null;this.scrollMotion=null;
    this.selectionOwner().reset();
    this.pinKey=null;this.pinRevealed=true;this.webhooks?.stop();
  }

  recoverReadTasks() {
    // Native task cancellation/deadline can skip JS finally. A completed Task
    // must not leave a permanent busy latch. Healthy in-flight reads are untouched.
    let retired=false;
    for(const [kind,request,busy]of [['root',this.rootRequest,this.loading],['page',this.pullRequest,this.pullLoading]]) {
      if(!busy || !request?.task?.is_done?.())continue;
      retired=true;
      this.orphanReadRetries??=new Set();const repeated=this.orphanReadRetries.has(kind);this.orphanReadRetries.add(kind);
      if(kind==='root'){this.rootRequest=null;this.loading=false;this.entryRootReady=false;this.error=repeated?ROOT_INTERRUPTED:null;}
      else {const state=request.state??this.loadingState??this.view;this.pullRequest=null;this.pullLoading=false;this.loadingState=null;this.appending=false;
        if(this.relatedRequest===request){this.relatedRequest=null;this.relatedKey=null;this.relatedFailure={scope:request.scope,message:'Could not read linked pull request; refresh to retry'};this.relatedRetry={scope:request.scope,until:Date.now()+LOCAL_CONTEXT_TTL};}
        else this.setPullError(state,repeated?'Pull request read interrupted; refresh to retry':null);}
      this.entryRefreshing=!repeated;this.entryAttempted=false;
    }
    if(retired){gitReads(exec).finishManual(this.manualRead,false);this.manualRead=null;gitReads(exec).retireObsolete();}
  }

  settleManualRefresh() {
    const manual=this.manualRead,reads=gitReads(exec);if(!manual?.recovery)return;
    if(!reads.manualCurrent(manual)){reads.finishManual(manual,false);this.manualRead=null;return;}
    if(manual.pageDone&&!this.loading&&!this.pullLoading&&!this.agentRequest&&!this.relatedRequest){reads.finishManual(manual);this.manualRead=null;}
  }

  refresh(cx,notify=true,frame) {this.repositoryOwner().refresh(this.controllerContext(cx,true),notify,frame);}

  scopeChoice() {this.pullScope??=new PullScope();this.pullScope.sync();return this.pullScope.value;}

  syncAggregate(cx,snapshot) {
    const mode=this.scopeChoice();let seed;
    if(this.aggregate && (this.aggregate.mode??'tasks')!==mode) {
      const previous=this.aggregate;
      // Repository-wide totals outlive a round trip through task scope, so a
      // folded repository keeps its header without being bootstrapped again.
      if(previous.mode==='all'&&previous.context)this.allTotals={context:previous.context,totals:[...previous.pages].map(([repo,p])=>[repo,{open:p.open.count,closed:p.closed.count}])};
      const totals=this.allTotals?.context.scope===previous.context?.scope&&(this.allTotals.context.machine??null)===(previous.context?.machine??null)
        &&(this.allTotals.context.presentationGeneration??0)===(previous.context?.presentationGeneration??0)?this.allTotals.totals:[];
      if(mode==='all' && previous.context && !previous.context.stale && previous.hasPresentation)seed={context:previous.context,totals,
        initialized:[...new Set([...previous.entries.values()].filter(entry=>entry.pr||entry.missing).map(entry=>entry.link.repo))],
        entries:[...(previous.presentationEntries?.()??[])].filter(([,entry])=>entry.pr&&previous.eligible(entry))};
      previous.stop();this.aggregate=null;this.gitOptions=null;
    }
    const Controller=mode==='all'?CoordinatorPages:AggregatePulls;
    this.aggregate ??= new Controller({shown:()=>this.shown(),view:()=>this.view,seed,readToken:(repo,sync)=>this.groupReadToken(repo,sync),presentationEpoch:()=>mode==='all'?`${host.shared('custom.git.presentation-generation')??0}:all`:host.shared('custom.git.presentation-generation')??0,
      presentationAlive:saved=>!saved.parent || Boolean(saved.machine && host.machines().some(machine=>machine.name===saved.machine && machine.layout!=='ready'))
        || host.spaces().some(space=>space.id===saved.parent && (space.machine??null)===(saved.machine??null))});
    if(!this.aggregate.sync(cx,snapshot)) return false;
    this.aggregate.syncLoading?.(cx);
    const scope=`tasks:${this.aggregate.context.scope}`;
    if(this.context!==scope || this.aggregateGeneration!==this.aggregate.presentationGeneration) {
      this.rememberRepository();
      this.resetRepository();this.rootRequest=null;this.loading=false;this.context=scope;this.aggregateGeneration=this.aggregate.presentationGeneration;this.commitRepository();
    }
    this.syncTaskWebhooks(cx,snapshot);
    return true;
  }

  // Only the session PR is agent-specific. Never discard repository rows,
  // pagination or in-flight GitHub requests just because focus moved.
  syncAgent(cx,force=false,frame) {if(this.refreshDemand)return;this.selectionOwner().sync(this.controllerContext(cx,true),force,frame);}

  setView(view, cx) {
    if (!VIEWS.includes(view) || view === this.view) return;
    this.pinMotion?.cancel();this.enrollmentPicker?.stop();
    if(this.context?.startsWith('tasks:')){
      this.taskSelectionEpoch=(this.taskSelectionEpoch??0)+1;
      const selected=this.selectedTaskWindow;if(selected){selected.correction=null;selected.anchorMarker=null;selected.scheduledCorrection=null;}
    }
    this.view = view;this.pullError=this.pullErrors?.[view]??null;
    if(this.seedTabs?.[view]) {this.entryRefreshing=true;this.entryAttempted=false;}
    if(this.repo && this.pulls[view]!==null && !this.seedTabs?.[view])this.webhookDirty=true;
    try { localStorage.setItem(VIEW_KEY, view); } catch {}
    if(this.entryAdapter.started)this.controllerTurn(cx);else cx.notify();
  }

  // Only a shown Git panel talks to GitHub; a hidden stack child stays quiet.
  shown() {
    if (!sidebarPanelEnabled('changes')) return false;
    const root = layout(), panel = find(root, 'panel'), body = find(root, 'panel-body');
    return Boolean(panel && !panel.hidden && (!body || body.active === 'changes'));
  }

  setPullError(state,message) {this.repositoryOwner().setPullError(state,message);}
  clearPullRead(state) {return this.repositoryOwner().clearPullRead(state);}
  recheckPullRead(state,failure,cx,options) {return this.repositoryOwner().recheckPullRead(state,failure,this.controllerContext(cx,true),options);}
  pullsDue(state) {return this.repositoryOwner().pullsDue(state);}

  loadPulls(state,cx,force=false,notify=true,append=false,frame) {return this.repositoryOwner().loadPulls(state,this.controllerContext(cx,true),force,notify,append,frame);}

  publishPull(pr,read,repo=this.repo?.name) {return this.repositoryOwner().publishPull(pr,read,repo);}

  // A narrow read can change tabs without clearing the loaded pages or pin.
  // Preserve unaffected order; insert moved rows by the list's created-at order.
  reconcilePulls(values,previous=[]) {return this.repositoryOwner().reconcilePulls(values,previous);}

  // Keep an explicitly linked PR pinnable even when it is older than page 1.
  // This one targeted lookup does not load earlier list pages or alter cursors.
  // A branch-only match prefers the shown tab, like the per-tab row selection.
  pinNumber(f) {
    const [first,second]=this.view==='closed'?['closed','open']:['open','closed'];
    const branch=this.selectionOwner().branchHint??this.branch;
    return this.agentPull ?? location(f).pullNumber ?? [...(this.pulls[first]??[]),...(this.pulls[second]??[])]
      .find(pr=>branch && pr.headRefName===branch)?.number;
  }

  loadRelatedPull(cx, force=false, f) {
    if(this.refreshDemand)return;
    cx=this.controllerContext(cx,true);this.syncDisclosure();
    const selected=agentKey(this.selectedTarget(f));
    if(this.agentResolved!==selected&&(this.agentPending===selected||this.agentFailure?.selection===selected))return;
    const number = this.pinNumber(f);
    // Related reads use the same lease as list, event and fallback snapshots.
    // Do not cache a selection that has not actually acquired the queue.
    if (!this.repo || !number || !this.shown() || this.entryRootPending() || this.pullLoading) return;
    const scope = JSON.stringify([this.context,this.repo.name,number]);
    if (!force && (this.relatedKey === scope || (this.relatedRetry?.scope===scope && this.relatedRetry.until>Date.now()))) return;
    this.relatedKey = scope; this.relatedRequest = null;
    // Manual page-one refresh may need to re-read the older active PR. Keep its
    // pin mounted while that same-number replacement is pending or fails.
    if (this.relatedPull?.number !== number) this.relatedPull = null;
    const known = [...(this.pulls.open ?? []), ...(this.pulls.closed ?? [])].find(pr => pr.number === number);
    if (known && !force) {this.relatedPull=known;this.relatedFailure=null;this.relatedDeferred=null;return;}
    const context = this.context, repo = this.repo, root = this.root, on = this.on;
    const request = this.pullRequest = this.relatedRequest = {scope,selection:selected},read=this.factOrder.begin(),epoch=this.readEpoch(),manual=this.manualRead;
    this.pullLoading=true;
    const current = () => this.readEpoch()===epoch && this.repositoryOnline() && sidebarPanelEnabled('changes') && this.pullRequest===request && this.relatedRequest === request && this.relatedKey === scope && this.context === context
      && key() === context && agentKey(this.selectedTarget())===request.selection && this.shown() && this.pinNumber() === number;
    request.task=cx.spawn(async cx => {
      let accepted=false;
      try {
        await Promise.resolve();if(!current())return;
        cx.notify();
        const result = (await readTargetPulls(exec,[number],repo.name,{cwd:root,on,timeout:30000,current,skipList:this.groupReadToken(repo.name)===null,manual,fresh:Boolean(manual?.fresh)})).get(number);
        if (!current())return;
        if(result.error)throw Object.assign(new Error(result.error.stderr??result.error.message),result.error);
        this.relatedAbsent=null;this.relatedFailure=null;this.relatedDeferred=null;this.relatedReadDeferral=null;
        const pr = result.row;
        if (pr.number === number) {
          const published=this.publishPull(pr,read,repo.name);accepted=published.accepted;
          if(published.value) {
            const previous=this.relatedPull;
            this.relatedPull=published.value;
            if(this.groupReadToken(repo.name)!==null) {
              const moved=this.reconcilePulls([published.value],[previous]);
              if(moved || (previous && ['open','draft'].includes(previous.state)!==['open','draft'].includes(published.value.state)))this.webhookDirty=true;
            }
          }
          if(accepted)this.ciRevision=(this.ciRevision??0)+1;
        }
      } catch(error) {
        gitReads(exec).finishManual(manual,false);
        if(!current())return;
        if(quietRead(error)) {this.relatedReadDeferral={scope,error};this.relatedDeferred=scope;this.relatedRetry={scope,until:error.retryAt};retryRead(this,cx,error,view=>{if(this.shown()&&this.readEpoch()===epoch&&this.context===context)this.loadRelatedPull(view);});}
        else {
          this.relatedDeferred=null;this.relatedReadDeferral=null;
          const failure=pullFailure(error),text=String(error.stderr??error.message??'');
          const exactResource404=/\bHTTP 404\b/i.test(text)&&[...text.matchAll(/https:\/\/api\.github\.com\/repos\/([\w.-]+\/[\w.-]+)\/pulls\/([1-9]\d*)\/?(?=[?#\s)]|$)/gi)]
            .some(match=>match[1].toLowerCase()===repo.name.toLowerCase()&&Number(match[2])===number);
          const absent=failure.kind==='notfound'&&(new RegExp(`Could not resolve to a PullRequest with the number of ${number}\\b`,'i').test(text)||exactResource404);
          if(absent){this.relatedAbsent=scope;this.relatedFailure=null;this.relatedRetry={scope,until:Date.now()+300000};}
          else {
            const failure=await repositoryFailure(exec,error,repo.name,{cwd:root,on,current});
            const message=failure.kind==='notfound'&&!/could not resolve to a Repository/i.test(text)?'Could not read linked pull request; refresh to retry':failure.message;
            if(current())this.relatedFailure=message?{scope,message:/retry/i.test(message)?message:`${message}; refresh to retry`}:null;
          }
        }
      } finally {
        if(this.relatedRequest===request) {
          this.relatedRequest=null;
          if(!accepted && this.relatedKey===scope) {
            this.relatedKey=null;
            // A released cache key permits retry, not a render-driven hot loop.
            const retry=this.relatedRetry?.scope===scope && this.relatedRetry.until>Date.now() ? this.relatedRetry : (this.relatedRetry={scope,until:Date.now()+LOCAL_CONTEXT_TTL});
            cx.timer?.after(Math.max(LOCAL_CONTEXT_TTL,retry.until-Date.now()),view=>{
              if(this.relatedRetry!==retry)return;
              this.relatedRetry=null;if(this.shown())view.notify();
            });
          }
        }
        if(this.pullRequest===request)this.pullLoading=false;
        await Promise.resolve();this.flushWebhook(cx);this.resumeRefresh(cx);cx.notify();
      }
    });
  }

  aggregateCold() {
    const aggregate=this.aggregate;
    const warm=aggregate.hasPresentation??[...(aggregate.entries?.values()??[])].some(e=>e.pr);
    return !aggregate.loadingNotice && !warm && Boolean(aggregate.context.stale || aggregate.waiting);
  }

  repositorySections(snapshot) {
    const aggregate=this.aggregate,groups=new Map(aggregate.repositories(snapshot).map(repo=>[repo,{repo,rows:[],error:aggregate.readNotice(repo,this.view),more:Boolean(aggregate.pageTail?.(repo,this.view)),foldedOnly:Boolean(aggregate.foldedHeader?.(repo,this.view))}]));
    for(const row of (aggregate.presentationRows?.(this.view)??aggregate.rows(this.view)))groups.get(row.repo)?.rows.push(row);
    return [...groups.values()].filter(section=>section.rows.length || section.error || section.foldedOnly);
  }

  fallbackSnapshot(snapshot) {
    const aggregate=this.aggregate,task=this.context?.startsWith('tasks:');
    const on=task?aggregate?.context?.machine:this.on;
    let online=!on;
    if(on)try {online=machinesOf(snapshot).some(m=>m.name===on && m.layout==='ready');}catch {}
    const enabled=this.shown() && online && (task
      ? !aggregate?.context?.stale && aggregate?.frameContext(snapshot)?.scope===aggregate?.context?.scope
      : key(snapshot)===this.context && !this.entryVerify && !this.loading && Boolean(this.root && this.repo));
    const uncovered=name=>Boolean(this.notices?.active && this.notices.members?.get(name.toLowerCase())!==true);
    if(task) {
      const repositories=aggregate?.repositories(snapshot)??[];
      const sections=this.repositorySections(snapshot);
      const paging=this.taskSections(sections,aggregate.context.scope);
      // The native host cannot reliably notify viewport motion. Safety covers
      // the entire revealed unfolded batch, never guessed pixel intersections.
      const shownRows=paging.revealedRows;
      return {enabled,scope:JSON.stringify([this.context,on,this.view,aggregate.presentationGeneration,this.taskSelectionEpoch,paging.window.selectionGeneration]),repositories:repositories.map(name=>({name,uncovered:uncovered(name),rows:shownRows.filter(pr=>pr.repo===name)}))};
    }
    const selection=this.pullSelection(snapshot);
    const admission=this.repo?this.groupReadToken(this.repo.name):null;
    return {enabled,scope:JSON.stringify([this.context,on,this.view,this.repo?.name,admission,this.disclosureReads?.get(this.repo?.name?.toLowerCase())?.epoch]),repositories:this.repo?[{name:this.repo.name,uncovered:uncovered(this.repo.name),rows:admission===null?(selection.active?[selection.active]:[]):[...(this.pulls[this.view]??[]),...(selection.active?[selection.active]:[])]}]:[]};
  }

  syncChecksFallback(cx,snapshot) {
    cx=this.controllerContext(cx,true);
    this.checksFallback ??= new ChecksFallback({snapshot:()=>this.fallbackSnapshot(),read:(repo,view,current,retire)=>this.readPendingChecks(repo,view,current,retire)});
    // Only synchronous scheduling uses frame facts. The timer/read callbacks
    // retain their original fresh snapshot function, never this frame object.
    this.checksFallback.sync(cx,snapshot?this.checksFallback.eligible(this.fallbackSnapshot(snapshot)):undefined);
  }

  async readPendingChecks(repo,cx,current,retire) {
    const aggregate=this.context?.startsWith('tasks:')?this.aggregate:null;
    const token=this.groupReadToken(repo.name),pin=!aggregate && token===null?this.pinNumber():null;
    let request;
    const admitted=current,epoch=this.readEpoch(),revision=aggregate?.readRevision;current=()=>!request?.retired && this.readEpoch()===epoch && aggregate?.readRevision===revision && admitted()
      && (pin!=null?this.pinNumber()===pin:token!==null && this.groupReadToken(repo.name,true)===token);
    if(!current())return;
    if(this.refreshDemand || this.pullLoading || this.relatedRequest || aggregate?.busy)return {busy:true};
    const root=this.root,on=aggregate?aggregate.context.machine:this.on;
    request=this.fallbackRequest={startedAt:Date.now()};const order=aggregate?aggregate.factOrder:this.factOrder,read=order.begin();
    if(aggregate) {
      aggregate.rememberCounts();request.repository=repo.name;
      request.retire=(view,failed)=>{
        if(this.fallbackRequest===request)this.fallbackRequest=null;
        if(failed)for(const entry of aggregate.entries.values())if(entry.link.repo===repo.name)entry.checksFailure={kind:'read',message:'Pull request read interrupted; refresh to retry'};
        retire?.(view);
      };
      aggregate.fallbackBusy=request;aggregate.syncLoading?.(cx);
    }
    else {this.pullLoading=true;this.pullRequest=request;}
    cx.notify();
    let retryAfter=0,rateLimited=false;
    try {
      if(!current())return;
      if(pin!=null) {
        const value=(await readTargetPulls(exec,[pin],repo.name,{cwd:root,on,timeout:30000,current,skipList:true,fresh:repo.fresh})).get(pin);
        if(!current())return;
        if(value.error)throw Object.assign(new Error(),value.error);
        this.relatedPull=this.publishPull(value.row,read,repo.name).value;
        this.ciRevision=(this.ciRevision??0)+1;this.checksReadDeferral=null;
        return {failed:false};
      }
      const updates=new Map(),previous=new Map(repo.rows.map(pr=>[pr.number,pr]));let counts=null;
      const gh=async args=>{
        if(!current())throw Error('Obsolete safety read');
        const result=await repositoryRead(exec,args,repo.name,{...(root?{cwd:root}:{}),on,timeout:30000,current,fresh:repo.fresh,onProgress:()=>{if(current())aggregate?.readProgress?.(request,cx);}});
        if(!current())throw Error('Obsolete safety read');
        retryAfter=Math.max(retryAfter,pullRetryAfter(result));
        if(result.code!==0 || result.timed_out || result.timedOut || result.signal) {
          throw Object.assign(new Error(),await repositoryFailure(exec,result,repo.name,{...(root?{cwd:root}:{}),on}));
        }
        return pullPayload(result.stdout);
      };
      let first=true;
      for(const rows of stateBatches([...previous.values()])) {
        if(!current())return;
        const batch=rows.map(pr=>pr.number),detailed=rows.filter(needsChecks).map(pr=>pr.number);
        const stdout=await gh(pullStateArgs(batch,repo.name,!aggregate && first,detailed));
        for(const [number,value] of parsePullStates(stdout,batch,detailed))updates.set(number,value);
        if(!aggregate && first) {
          counts=parseCounts(stdout);
          if(!Number.isInteger(counts?.open) || !Number.isInteger(counts?.closed))throw Error('Incomplete pull request counts');
        }
        first=false;
      }
      const changed=[];
      for(const [number,value]of updates) {
        const old=order.published.get(`${repo.name.toLowerCase()}#${number}`)?.value??previous.get(number);
        if(Object.hasOwn(value,'checks'))continue; // Pending counts arrived in the state batch.
        value.checks=value.checkSummary==null?null:old?.checks??null;
        if(value.checkSummary!=null && (old?.checksKnown!==true || (old?.headRefOid??null)!==(value.headRefOid??null) || (old?.checkSummary??old?.checks?.state??null)!==value.checkSummary))changed.push(number);
      }
      for(let at=0;at<changed.length;at+=CHECKS_BATCH_SIZE) {
        if(!current())return;
        const batch=changed.slice(at,at+CHECKS_BATCH_SIZE),details=parsePendingChecks(await gh(pendingChecksArgs(batch,repo.name)),batch);
        for(const [number,value]of details) {
          const probe=updates.get(number);
          if((probe.headRefOid??null)!==(value.headRefOid??null) || probe.state!==value.state || probe.isDraft!==value.isDraft)throw Error('Pull request changed during safety read');
          probe.checks=value.checks;probe.checksReadAt=value.checksReadAt;
        }
      }
      if(!current())return;
      // Commit only a complete selection. Failed chunks retain every old row.
      let accepted=true;
      const update=pr=>{
        if(!updates.has(pr?.number))return pr;
        const published=order.publish(read,`${repo.name.toLowerCase()}#${pr.number}`,previous=>refreshPullFacts(previous??pr,updates.get(pr.number)));
        accepted=accepted && published.accepted;
        if(published.accepted)rememberPull(exec,repo.name,published.value,{on});
        return published.value??pr;
      };
      if(aggregate) {
        for(const entry of aggregate.entries.values())if(entry.link.repo===repo.name && entry.pr) {
          entry.pr=update(entry.pr);
          const at=Date.parse(entry.pr.mergedAt??entry.pr.closedAt??'');
          entry.completedAt=at<=Date.now()?at:NaN;
        }
      } else {
        const refreshed=[...new Map([...VIEWS.flatMap(state=>this.pulls[state]??[]),...(this.relatedPull?[this.relatedPull]:[])].map(pr=>[pr.number,pr])).values()].map(update);
        this.reconcilePulls(refreshed);
        if(accepted)this.counts=counts;
      }
      this.ciRevision=(this.ciRevision??0)+1;
      if(aggregate)for(const entry of aggregate.entries.values())if(entry.link.repo===repo.name){entry.checksDeferred=null;entry.checksFailure=null;}
      if(this.checksReadDeferral?.repository===repo.name)this.checksReadDeferral=null;
      return {failed:false};
    } catch(error) {
      if(current()&&quietRead(error)) {
        if(aggregate){for(const entry of aggregate.entries.values())if(entry.link.repo===repo.name)entry.checksDeferred=error;}
        else this.checksReadDeferral={repository:repo.name,pin,error};
      }
      return {failed:true,rateLimited:rateLimited || error.kind==='rate',retryAt:error.retryAt,retryAfter:Math.max(retryAfter,(error.retryAt??0)-Date.now())};
    } finally {
      if(this.fallbackRequest===request)this.fallbackRequest=null;
      if(aggregate) {if(aggregate.fallbackBusy===request)aggregate.fallbackBusy=false;aggregate.pump(cx);cx.notify();}
      else if(this.pullRequest===request) {this.pullLoading=false;this.commitRepository();this.flushWebhook(cx);this.resumeRefresh(cx);cx.notify();}
    }
  }

  syncTaskWebhooks(cx,snapshot) {
    this.webhooks ??= new GitWebhooks();
    const aggregate=this.aggregate,scope=aggregate.context.scope;
    const repositories=aggregate.repositories(snapshot).slice().sort();
    this.webhooks.sync(cx,{enabled:this.shown() && !aggregate.context.stale && repositories.length>0,scope:JSON.stringify(['tasks',scope,repositories]),repositories,
      isCurrent:()=>this.shown() && !aggregate.context.stale && aggregate.currentContext()?.scope===scope && this.context===`tasks:${scope}`,
      onChange:(event,view)=> {
        if(!this.shown() || aggregate.currentContext()?.scope!==scope || this.context!==`tasks:${scope}`)return;
        aggregate.invalidate(event?.repository??null);aggregate.pump(view);view.notify();
      }});
  }

  syncWebhooks(cx) {
    this.webhooks ??= new GitWebhooks();
    const shown = this.shown(), context=this.context, repo=this.repo;
    if (shown && this.webhookShown === false && this.repo) this.webhookDirty = true;
    this.webhookShown = shown;
    this.webhooks.sync(cx, {enabled:shown && Boolean(this.repo),scope:JSON.stringify([this.context,this.repo?.name]),repository:this.repo?.name,
      isCurrent:()=>this.shown() && this.context===context && key()===context && this.repo===repo,
      onChange:(event,cx) => this.queueWebhook(event,cx)});
    this.flushWebhook(cx);
  }

  queueWebhook(event, cx) {
    if (!this.shown() || key() !== this.context) { this.webhooks?.stop(); return; }
    if (!this.repo || (event && event.repository.toLowerCase() !== this.repo.name.toLowerCase())) return;
    this.webhookDirty = true;
    this.flushWebhook(cx);
  }

  // Coalesce bursts behind one request. Re-read every loaded page, not just the
  // selected PR, preserving expanded lists/cursors and handling newly opened PRs.
  // Reconnection/opening performs the same catch-up; no periodic GitHub requests.
  flushWebhook(cx) {
    this.resumeDisclosure(cx);
    if (this.refreshDemand || !this.repositoryOnline() || this.entryVerify || this.loading || this.readWake?.due>Date.now() || !this.webhookDirty || !this.repo || !this.root || this.pullLoading || !this.shown() || key() !== this.context) return;
    this.webhookDirty = false;
    if(this.groupReadToken(this.repo.name)===null) {this.loadRelatedPull(cx,true);return;}
    // A cold event must populate the first page, not release errors on counts alone.
    if(this.pulls[this.view]===null){this.loadPulls(this.view,cx,true,false);return;}
    // Related/older reads cannot overlap this snapshot's queue lease.
    const root=this.root,on=this.on,repo=this.repo,context=this.context,requestedState=this.view;
    const request=this.pullRequest={state:requestedState},read=this.factOrder.begin(),epoch=this.readEpoch(),admission=this.groupReadToken(repo.name);this.pullLoading=true;
    const current=()=>admission!==null && this.groupReadToken(repo.name,true)===admission && this.readEpoch()===epoch && this.repositoryOnline() && this.pullRequest===request && this.context===context && key()===context && this.repo===repo && this.shown();
    cx.spawn(async cx=>{
      await Promise.resolve(); // request feedback must not notify synchronously from render
      try {
        if(!current())return;
        cx.notify();
        const gh=async args=>{
          if(!current())throw Error('Obsolete request');
          const r=await repositoryRead(exec,args,repo.name,{cwd:root,on,timeout:30000,current,manual:this.manualRead,fresh:Boolean(this.manualRead?.fresh)});
          if(!current())throw Error('Obsolete request');
          if(r.code!==0 || r.timed_out || r.timedOut || r.signal)throw Object.assign(new Error(),await repositoryFailure(exec,r,repo.name,{cwd:root,on}));
          return r.stdout;
        };
        const updates={},previousRows=VIEWS.flatMap(state=>this.pulls[state]??[]);
        for(const state of [requestedState]) {
          if(this.pulls[state]===null)continue;
          const depth=Math.max(1,this.pullDepth[state]??0,Math.ceil(this.pulls[state].length/PR_PAGE_SIZE));
          let after=null,page,rows=[];
          for(let i=0;i<depth;i++) {
            page=await readPullPage(exec,state,repo.name,after,{cwd:root,on,timeout:30000,current,manual:this.manualRead,fresh:Boolean(this.manualRead?.fresh)});
            rows.push(...page.rows);
            if(!page.hasMore || page.cursor===after)break;
            after=page.cursor;
          }
          const seen=new Set();rows=rows.filter(pr=>!seen.has(pr.number) && seen.add(pr.number));
          updates[state]={rows,page};
        }
        const missing=previousRows.filter(pr=>['open','draft'].includes(pr.state) && updates.open && !updates.open.rows.some(row=>row.number===pr.number));
        const transitions=missing.length?await readTargetPulls(exec,missing.map(pr=>pr.number),repo.name,{cwd:root,on,timeout:30000,current,manual:this.manualRead,fresh:Boolean(this.manualRead?.fresh)}):new Map();
        for(const value of transitions.values())if(value.error)throw Object.assign(new Error(),value.error);
        const number=this.agentPull ?? location().pullNumber;
        let related=number?transitions.get(number)?.row:null;
        related??=number ? Object.values(updates).flatMap(u=>u.rows).find(pr=>pr.number===number) : null;
        if(number && !related) {
          const value=(await readTargetPulls(exec,[number],repo.name,{cwd:root,on,timeout:30000,current,manual:this.manualRead,fresh:Boolean(this.manualRead?.fresh)})).get(number);
          if(value.error)throw Object.assign(new Error(),value.error);
          related=value.row;
        }
        const counts=Object.values(updates).map(update=>update.page.counts).find(Boolean) ?? parseCounts(await gh(countArgs(repo.name)));
        if(!current())return;
        for(const [state,{rows,page}] of Object.entries(updates)) {
          this.pulls[state]=rows.map(pr=>this.publishPull(pr,read,repo.name).value).filter(Boolean);this.pullsAt[state]=Date.now();
          this.pages[state]={...this.pages[state],cursor:page.cursor,hasMore:page.hasMore};this.clearPullRead(state);
        }
        if((this.agentPull ?? location().pullNumber)===number) {
          const published=related?this.publishPull(related,read,repo.name):null;
          this.relatedPull=published?.value??null;
          this.relatedKey=published?.accepted?JSON.stringify([context,repo.name,number]):null;
          if(published?.accepted){this.relatedReadDeferral=null;this.relatedDeferred=null;this.relatedFailure=null;}
        }
        this.reconcilePulls([...Object.keys(updates).flatMap(state=>this.pulls[state]??[]),...[...transitions.values()].map(value=>value.row),...(this.relatedPull?[this.relatedPull]:[])],previousRows);
        this.counts=counts ?? this.counts;this.setPullError(requestedState,null);this.ciRevision=(this.ciRevision??0)+1;
        this.entrySeed=false;this.entryRefreshing=false;this.commitRepository();
      } catch(e) { if(current()) {
        this.pullDeferrals[requestedState]=quietRead(e)?e:null;
        if(retryRead(this,cx,e,view=>this.flushWebhook(view)))this.webhookDirty=true;
        else {const failure=pullFailure(e);this.setPullError(requestedState,failure.message);this.relatedKey=null;this.relatedRetry=null;this.recheckPullRead(requestedState,failure,cx,{event:true});}
      } }
      finally {
        if(this.pullRequest===request)this.pullLoading=false;
        this.flushWebhook(cx);this.resumeRefresh(cx);cx.notify();
      }
    });
  }

  // CI auto-fix delivery is owned by each Core-side monitor, never this panel.

  // Pure projection of work, not pending CI, totals or retry history. Native
  // motion owns every frame; removing the track stops the animation.
  panelLoading() {
    if (!this.shown()) return false;
    if (this.context?.startsWith('tasks:')) {
      const aggregate=this.aggregate;
      return Boolean(aggregate?.busy || aggregate?.context?.loading
        || !aggregate?.context?.stale && aggregate?.updating);
    }
    return Boolean(this.loading || this.pullLoading || this.relatedRequest || this.fallbackRequest);
  }

  morePulls(state, cx) { this.loadPulls(state, cx, true, true, true); }

  contentMotion(event, kind, state) {
    if (!event.bounds || !event.position) return;
    this.scrollMotion = {kind,state,context:this.context,x:event.position.x,y:event.position.y,
      bottom:event.bounds.y + event.bounds.height,delta:event.delta?.y ?? 0};
  }

  scrollMotionAt(event, kind, state, cx) {
    if (kind === 'wheel' && this.pinMotion?.current) { this.pinMotion.cancel(); cx.notify(); return; }
    const motion = this.scrollMotion;
    if (!motion || !event.bounds || !event.position || motion.kind !== kind || motion.state !== state
      || motion.context !== this.context || motion.x !== event.position.x || motion.y !== event.position.y) return;
    this.scrollMotion = null;
    if (kind === 'wheel' && motion.delta >= 0) return;
    const remaining = motion.bottom + (kind === 'wheel' ? motion.delta : 0) - event.bounds.y - event.bounds.height;
    if (remaining <= 120 && this.pageError?.state !== state) this.morePulls(state, cx);
  }

  // Always this computer's browser, even for a space on another machine.
  openUrl(url) {
    if (!/^https:\/\/github\.com\/[^\s"']+$/.test(url ?? '')) return;
    const platform = window()?.platform;
    const [cmd, args] = platform === 'windows' ? ['cmd', ['/c', 'start', '', url]]
      : platform === 'macos' ? ['open', [url]] : ['xdg-open', [url]];
    exec(cmd, args, { timeout: 15000 }).catch(() => {});
  }
  openPull(pr) { this.openUrl(pr?.url); }

  showPullMenu(pr, cx) {
    if (!pr?.url) return;
    const menu = {url:pr.url};
    // The panel owns browser work: closing the popup ends its async tasks.
    this.menuTarget = {open:menu.url};
    if (!this.listening) {
      this.listening = true;
      cx.spawn(async () => {
        for (;;) {
          const command = await nextCommand(), targets = this.menuTarget;
          const url = command === 'open-external' ? targets?.open : null;
          if (!url) continue;
          this.menuTarget = null;
          this.openUrl(url);
        }
      });
    }
    // Capture the clicked PR, never a later selection.
    openOverlay({ mod: 'custom-changes', kind: 'popup', frame: 'none', width: 180, height: menuFootprint(2, { separators: 1 }),
      props: { pullMenu: menu } });
  }

  renderPullMenu(t) {
    const overlay = props()?.overlay, url = this.pullMenu.url;
    const items = [
      { id: 'open', label: 'Open...', icon: 'arrow-up-right', run: () => run('custom-changes.open-external') },
      { id: 'copy-path', label: 'Copy path', icon: 'copy', run: cx => {
        cx.write_to_clipboard(url);
        notify({ title: 'Path copied', body: url, level: 'success', timeout: 3000 });
      } }];
    const choose = (item, cx) => { item.run(cx); closeOverlay(overlay); };
    return contextMenu(t, { id: 'git-context-menu', prefix: 'git-context', focus: this.menuHandle, state: this,
      items: items.map(item => ({ ...item, icon: `mods/custom-changes/${item.icon}.svg`, separator: item.id === 'copy-path' })),
      onChoose: choose, onClose: () => closeOverlay(overlay) });
  }

  segment(t, id, label, on, onClick) {
    return h_flex().id(id).h(U.control).px(8).flex_none().items_center().rounded(U.radius).cursor_pointer()
      .role('button').accessibility_label(label)
      .text_size(U.font).text_color(on ? t.foreground : t.muted).when(on, el => el.font_semibold())
      .hover(s => s.bg(t.hover)).on_click((_e, cx) => onClick(cx))
      .child(div().id(`${id}-label`).flex_none().child(label));
  }

  // Repository-scoped epochs retire only changed groups, including an
  // expanded -> collapsed -> expanded transition while a read is held.
  groupReadToken(repo,sync=false) {
    if(sync)this.syncDisclosure();
    return this.disclosureToken(repo);
  }

  disclosureToken(repo) {
    const name=repo.toLowerCase();
    // First discover real sections/counts, then enforce remembered folding.
    // Task bootstrap is owned by AggregatePulls, independently of folder state.
    const bootstrap=!this.context?.startsWith('tasks:') && this.repo?.name?.toLowerCase()===name && VIEWS.every(state=>this.pulls?.[state]===null);
    const folded=Boolean(this.foldedRepositories?.has(name)) && !bootstrap;
    this.disclosureReads??=new Map();
    let state=this.disclosureReads.get(name);
    if(!state || state.folded!==folded) {
      state={folded,epoch:this.disclosureReadSequence=(this.disclosureReadSequence??0)+1};this.disclosureReads.set(name,state);
      while(this.disclosureReads.size>256)this.disclosureReads.delete(this.disclosureReads.keys().next().value);
    }
    return folded?null:state.epoch;
  }

  invalidateDisclosure(cx) {
    for(const [name,prior]of this.disclosureReads??[]) {
      this.disclosureToken(name);
      if(prior.folded && !this.disclosureReads.get(name)?.folded)this.disclosureDemand=true;
    }
    this.aggregate?.reconcileDisclosure?.();
    this.taskSelectionEpoch=(this.taskSelectionEpoch??0)+1;
    this.pinMotion?.cancel();
    if(cx)this.resumeDisclosure(cx);
  }

  resumeDisclosure(cx) {
    if(!this.disclosureDemand || !this.shown())return;
    if(this.context?.startsWith('tasks:')) {
      this.disclosureDemand=false;this.aggregate?.pump?.(cx);return;
    }
    if(!this.repo || !this.root || this.loading || this.pullLoading || this.entryRootPending() || key()!==this.context)return;
    this.disclosureDemand=false;
    if(this.groupReadToken(this.repo.name)===null)return;
    if(this.pulls[this.view]===null || this.seedTabs?.[this.view] || this.entryVerify)this.loadPulls(this.view,cx,true,false);
    else {this.webhookDirty=true;this.flushWebhook(cx);}
  }

  syncDisclosure() {
    if(this.foldedRepositories?.sync?.())this.invalidateDisclosure();
  }

  refreshTool(t,options) {
    const dim=!options.enabled || options.busy || refreshFeedbackActive(this,options.id,options.scope);
    return reveal(refreshButton(t,{...options,pointerEnabled:Boolean(this.headerHovered)}),this.headerHovered)
      .when(Boolean(this.headerHovered&&dim),el=>el.opacity(0.4))
      .focus(s=>s.opacity(dim?0.4:1));
  }

  optionsKey(frame) {
    const source=location(frame);
    // Coordinator frames deliberately omit the shell directory. Live event
    // guards must use that same identity: this menu belongs to the task home,
    // not its owner's cwd. Ordinary folder menus still guard the exact cwd.
    const target=this.context?.startsWith('tasks:')?{...source,cwd:null}:source;
    return JSON.stringify([this.context,this.view,target,this.readEpoch(false),this.shown(),this.pullScope?.value]);
  }
  disclosureCold(frame) {return this.context?.startsWith('tasks:')?this.aggregateCold():this.pullFeedback([],frame).cold;}

  disclosureButton(t,f) {
    const key=this.optionsKey(f);
    const collapsed=Boolean(this.foldedRepositories?.collapsed);
    const available=!this.disclosureCold(f);
    const choose=(item,cx,opening)=>{
      if(item.id==='disclosure' && !this.disclosureCold()) {
        // A retained menu callback describes one desired state, not a second
        // inversion of whichever default a later render happens to expose.
        this.foldedRepositories.setAll(opening.collapsed);
        this.invalidateDisclosure(cx);
      } else if(['tasks','all'].includes(item.id) && this.context?.startsWith('tasks:')) {
        this.pullScope??=new PullScope();this.pullScope.set(item.id);this.syncAggregate(cx);
      }
    };
    const coordinator=this.context?.startsWith('tasks:'),scope=this.pullScope?.value??'tasks';
    const rows=[{id:'disclosure',label:`${collapsed?'Expand':'Collapse'} all`,
      icon:`mods/custom-changes/sections-${collapsed?'expanded':'collapsed'}.svg`,available},...(coordinator?[
        {id:'tasks',label:'Current scope',icon:'mods/custom-changes/git-pull-request.svg',available:true,selected:scope==='tasks',heading:'Show pull requests for'},
        {id:'all',label:'All scopes',icon:'mods/custom-workspace-chrome/layers.svg',available:true,selected:scope==='all'},
      ]:[])];
    return div().id('git-options-slot').size(U.control).flex_none().mr(trailingInset(U.control)-trailingInset())
      .child(panelKit.optionsPopover(t,{id:'git-options',triggerId:'git-disclosure',label:'Git options',focus:this.optionsFocus,triggerFocus:this.optionsTriggerFocus,
        state:this,property:'gitOptions',key,currentKey:()=>this.optionsKey(),canOpen:()=>this.shown(),
        capture:()=>({collapsed:!collapsed}),rows,onChoose:choose,zoom:settingsOf(f).zoom}));
  }

  pullIcon(t, pr) {
    if (pr.mergeConflict && ['open','draft'].includes(pr.state)) return div().size(U.icon).flex_none()
      .tooltip('Merge conflicts').accessibility_label('Merge conflicts')
      .child(svg('mods/custom-changes/merge-conflict.svg').size(U.icon).text_color(t.ansi1));
    const asset = pr.state === 'merged' ? 'git-merge' : pr.state === 'closed' ? 'git-pull-request-closed' : 'git-pull-request';
    const color = pr.state === 'merged' ? t.ansi5 : pr.state === 'closed' ? t.ansi1 : pr.state === 'draft' ? t.dim : t.ansi2;
    const stated=pr.when?.startsWith(`${pr.state} `);
    return svg(`mods/custom-changes/${asset}.svg`).size(U.icon).flex_none().text_color(color)
      .when(!stated,el=>el.tooltip(pr.state==='draft'?'Draft pull request':pr.state==='open'?'Open pull request':pr.state==='merged'?'Merged pull request':'Closed pull request'));
  }

  beginAgentMotion(pr,press,agent,cx,controlOffset=6) {
    if(!agent?.address || press?.number!==pr.number || Date.now()-press.at>=2000)return false;
    let clicked=pr,snapshot=this.pullPresentation;
    if(pr.key) {
      const window=this.selectedTaskWindow;if(!window || !agent.cwd)return false;
      const items=window.range().items;if(!items.some(item=>item.key===pr.key))return false;
      let top=4-window.offset;
      const backdrop=items.map(item=>{
        const value={...item,top,count:window.repositoryCounts?.get(item.repo)?.value};top+=item.height+item.gap;return value;
      });
      clicked={...pr,key:undefined,repo:undefined};
      snapshot={context:this.context,state:this.view,rows:[clicked],pinned:null,arrival:true,originKey:pr.key,backdrop};
    }
    const repo=pr.repo??this.repo?.name;
    if(!this.pinMotion?.start(snapshot,clicked,press,{source:location().terminal,target:agent.address,folder:folderKey(agent),repo,controlOffset,pinTop:4},cx))return false;
    if(pr.key) {
      // Only presentation is carried from the verified task PR. The destination
      // still reads its own repository inventory/counts and resolves selection.
      this.repo={name:repo,owner:repo.split('/')[0],url:`https://github.com/${repo}`};
      this.relatedPull=clicked;this.commitRepository();
    }
    cx.notify();return true;
  }

  stageDescriptor(pr,rowContext) {
    // Initial ship/fix work has no managed GitHub label yet. Resolve the same
    // build-owner action without writing an inferred stage into cached facts.
    if(!pr.stage && !['open','draft'].includes(pr.state))return null;
    const stage=pr.stage??'build';
    const frame=rowContext?.frame??this.agentPresentation;
    const role=stage==='review'?'review':'build',repo=pr.repo??rowContext?.repository?.repo?.name??this.repo?.name,context=rowContext?.context??this.context;
    const scope=this.aggregate?.context?.scope;
    const target=role && pr.key?(pr.stage&&this.aggregate?.stagePresentation?this.aggregate.stagePresentation(pr,role,this.agentLinks,frame):this.aggregate?.stageTarget?.(pr,role,this.agentLinks,frame)):null;
    const agent=role?(pr.key?target?.agent:this.agentLinks?.related?.(pr,repo,location(frame).terminal,role,undefined,frame)):null;
    const available=agent?.availability==='live';
    if(!pr.stage && (!available || !['ship','fix'].includes(agent?.crew?.kind)))return null;
    const round=role==='build'?agent?.crew?.round:null;
    const label=stageLabels({...pr,stage}).find(label=>label.stage);
    if(!label)return null;
    // Crew publishes the current round (starts at 1), not completed reviews.
    const caption=stage==='build'&&round>1?`Build ${round}`:label.name;
    return {stage,role,repo,context,scope,target,agent,available,round,label:{...label,name:caption}};
  }

  stageInteraction(element,t,pr,interactive,probe,descriptor) {
    if(!descriptor)return element;
    const {role,repo,context,scope,target,agent,available}=descriptor;
    const reason=!role||available?null:agent?.availability==='disconnected'?`on ${agent.on}, not connected`
      :agent?.availability==='ended'?(role==='review'?'reviewer ended without a verdict':`build agent ended${pr.checks?.state?` - CI ${pr.checks.state}`:''}`)
      :role==='review'?'reviewer unavailable':'build agent unavailable';
    const activate=(_event,cx)=>{
      cx.stop_propagation();const press=this.agentPress;this.agentPress=null;
      if(this.context!==context || !this.shown())return;
      if(!role){this.openPull(pr);return;}
      if(!available)return;
      if(pr.key) {
        const latest=this.aggregate?.entries?.get(pr.key)?.pr;
        if(descriptor.verdict && latest?.review!==descriptor.verdict)return;
        if(!pr.stage && (!latest || !['open','draft'].includes(latest.state)))return;
        this.aggregate?.focus(pr,target,scope,this.agentLinks,current=>this.beginAgentMotion(pr,press,current.agent,cx,STAGE_CONTROL_OFFSET));return;
      }
      if(key()!==context || this.repo?.name!==repo)return;
      const current=this.agentLinks?.related?.(pr,repo,location().terminal,role);
      if(current?.key!==agent.key || current.availability!=='live')return;
      const latest=[...(this.pulls?.open??[]),...(this.pulls?.closed??[]),this.relatedPull].find(row=>row?.number===pr.number);
      if(!pr.stage && (!latest || !['open','draft'].includes(latest.state)))return;
      if(latest && (latest.stage!==pr.stage || descriptor.verdict && latest.review!==descriptor.verdict))return;
      this.beginAgentMotion(pr,press,current,cx,STAGE_CONTROL_OFFSET);
      run('agent.focus',{terminal:current.address});
    };
    // Do not send inert conditional builders across the native bridge for
    // every visible/probe verdict. Keep the same elements and interactions.
    if(!probe&&role&&!available)element.opacity(0.45).cursor_default().accessibility_label(`${descriptor.verdictCaption?`${descriptor.verdictCaption}. `:''}${reason}`);
    if(interactive)element.on_mouse_down('left',(event,cx)=>{
      cx.stop_propagation();
      if(available)this.agentPress={number:pr.number,position:event.position,bounds:event.bounds,at:Date.now()};
    }).on_click(activate);
    if(interactive&&(!role||available))element.role('button').tab_index(0)
      .accessibility_label(`${descriptor.verdictCaption?`${descriptor.verdictCaption}. `:''}${role?`Open ${role==='review'?'reviewer':'build agent'} for ${this.repositoryDisplayName(repo)} #${pr.number}`:`Open pull request #${pr.number}`}`)
      .on_key_down((event,cx)=>{if(['enter','space',' '].includes(event.key)){this.agentPress=null;activate(event,cx);}})
      .cursor_pointer().hover(s=>s.bg(subtleActionFill(t))).focus(s=>s.bg(subtleActionFill(t)));
    return element;
  }

  renderZoom() {
    const zoom=(this.agentPresentation?.settings??settings()).zoom;
    return zoom>0?zoom:1;
  }

  stageBoxStyle() {
    const look=this.agentPresentation?.settings??settings();
    return JSON.stringify([look.zoom>0?look.zoom:1,look.ui_font_family??'',look.ui_font_size??'',U.meta]);
  }

  stageBoxWidth() {
    return this.stageBoxWidths?.get(this.stageBoxStyle())??0;
  }

  stageBoxProbe() {
    const zoom=this.renderZoom(),style=this.stageBoxStyle();
    this.stageBoxWidths??=new Map();
    if(this.stageBoxWidths.has(style))return null;
    // Only actual stages and normal rounds set the common width. Verdicts
    // and rare huge rounds must never reserve space in every other PR row.
    const captions=[...MANAGED_STAGES.map(stage=>stage.name),...Array.from({length:98},(_,i)=>`Build ${i+2}`)];
    return h_flex().id(`pr-stage-box-probes-${style}`).absolute().left(0).top(0).w(0).h(0).overflow_hidden().invisible()
      .child(v_flex().id(`pr-stage-box-measure-${style}`).flex_none().items_start().text_size(U.meta).line_height('18px')
        .children(captions.map(caption=>div().h(18).px(6).flex_none().whitespace_nowrap().child(caption)))
        .on_size_change((size,cx)=>{
          if(!(size.width>0)||this.stageBoxStyle()!==style||!this.shown())return;
          if(this.stageBoxWidths.get(style)===size.width/zoom)return;
          this.stageBoxWidths.set(style,size.width/zoom);
          if(this.stageBoxWidths.size>8)this.stageBoxWidths.delete(this.stageBoxWidths.keys().next().value);
          cx.notify();
        }));
  }

  stageChip(t,pr,interactive=true,probe=false,descriptor=this.stageDescriptor(pr)) {
    if(!descriptor)return null;
    const color=pr.stage==='approved'?t.ansi2:descriptor.role==='review'?t.ansi5:t.ansi3;
    const width=this.stageBoxWidth(),caption=descriptor.label.name;
    const text=div().h(18).min_w(0).overflow_hidden().whitespace_nowrap().child(caption);
    const element=div().id(`${probe?'probe-':interactive?'':'swap-'}pr-stage-${pr.key??pr.number}`)
      .h(18).w(width||12).px(6).flex_none().flex().items_center().justify_center().rounded(U.insetRadius)
      .bg(t.raised).text_color(color).text_size(U.meta).overflow_hidden();
    // Rare long rounds use the existing caption element, not a hidden probe.
    // Measure its intrinsic width while the fixed parent clips the overflow.
    if(descriptor.round>99&&!probe){
      const style=this.stageBoxStyle(),zoom=this.renderZoom(),key=`${style}\0${caption}`;
      text.id(`${interactive?'':'swap-'}pr-stage-caption-${pr.key??pr.number}-${JSON.stringify([style,caption])}`)
        .flex_none().on_size_change((size,cx)=>{
        if(this.stageBoxStyle()!==style||!this.shown()||!(size.width>0))return;
        this.stageCaptionWidths??=new Map();
        if(this.stageCaptionWidths.get(key)===size.width/zoom)return;
        this.stageCaptionWidths.set(key,size.width/zoom);
        if(this.stageCaptionWidths.size>64)this.stageCaptionWidths.delete(this.stageCaptionWidths.keys().next().value);
        cx.notify();
      });
      if(this.stageCaptionWidths?.get(key)>width-12)element.justify_start().tooltip(caption);
    }
    return this.stageInteraction(element.child(text),t,pr,interactive,probe,descriptor);
  }

  verdictChip(t,pr,id,caption,interactive,probe,rowContext) {
    const descriptor=this.stageDescriptor({...pr,stage:'approved'},rowContext);
    // Verdict policy stays isolated: natural-width in the left run, never a
    // stage-width input. Only the shortened Changes caption adds a full hint.
    const short=pr.review==='changes';
    const element=div().id(id).h(18).min_w(0).px(6).rounded(U.insetRadius).bg(t.raised)
      .whitespace_nowrap().text_size(U.meta).text_center().text_color(pr.review==='approved'?t.ansi2:t.ansi1).child(short?'Changes':caption);
    if(short&&!probe)element.tooltip(caption);
    return this.stageInteraction(element,t,pr,interactive,probe,{...descriptor,verdict:pr.review,verdictCaption:short?caption:null});
  }

  agentButton(t, pr, interactive = true,rowContext) {
    if(!['open','draft'].includes(pr.state))return null;
    if(pr.key) {
      const target=this.aggregate?.target(pr,this.agentPresentation),scope=this.aggregate?.context?.scope;
      const name=target?this.agentLinks?.displayName?.(target.terminal,this.agentPresentation):null;
      return target ? div().id(`${interactive ? '' : 'swap-'}pr-agent-${pr.key}`).absolute().left(0).top((20-U.insetControl)/2)
        .size(U.insetControl).flex_none().flex().items_center().justify_center().rounded(U.insetRadius).text_color(t.foreground)
        .when(interactive, el=>el.cursor_pointer().role('button').accessibility_label(`Open related agent for ${pr.repo} #${pr.number}`)
          .hover(s=>s.bg(subtleActionFill(t))).on_mouse_down('left',(event,cx)=>{
            cx.stop_propagation();this.agentPress={number:pr.number,position:event.position,bounds:event.bounds,at:Date.now()};
          })
          .on_click((_e,cx)=>{
            cx.stop_propagation();const press=this.agentPress;this.agentPress=null;
            this.aggregate.focus(pr,target,scope,undefined,current=>this.beginAgentMotion(pr,press,this.agentLinks?.liveTarget?.(current.terminal),cx,4));
          }))
        .when(Boolean(name),el=>el.tooltip(`Open agent: ${name}`))
        .child(svg('icons/agent.svg').size(U.icon)) : null;
    }
    const frame=rowContext?.frame??this.agentPresentation,repo=rowContext?.repository?.repo?.name??this.repo?.name,context=rowContext?.context??this.context;
    const agent = this.agentLinks?.related(pr,repo,location(frame).terminal,null,undefined,frame);
    if (!agent) return null;
    // A separate foreground robot, like the Agents sidebar. Its usual 24px
    // target fits around the title line without changing the PR icon or height.
    return div().w(U.insetControl).h(20).flex_none().relative()
      .child(div().id(`${interactive ? '' : 'swap-'}pr-agent-${pr.number}`).absolute().left(0).top((20 - U.insetControl) / 2)
        .size(U.insetControl).flex().items_center().justify_center().rounded(U.insetRadius)
        .text_color(t.foreground)
        .when(interactive, el => el.role('button').accessibility_label(`Open related agent for pull request #${pr.number}`).cursor_pointer()
          .hover(s => s.bg(subtleActionFill(t)))
          .on_mouse_down('left', (event, cx) => {
            cx.stop_propagation(); this.agentPress = {number:pr.number,position:event.position,bounds:event.bounds,at:Date.now()};
          })
          .on_click((_e, cx) => {
            cx.stop_propagation();
            const press = this.agentPress; this.agentPress = null;
            if (this.context !== context || key() !== context || this.repo?.name !== repo) return;
            const current = this.agentLinks.related(pr, repo, location().terminal);
            if (current?.key !== agent.key) return;
            // Capture presentation only. Focus changes immediately; the new
            // footer/selection must resolve before any row starts moving.
            this.beginAgentMotion(pr,press,current,cx,4);
            run('agent.focus', {terminal:current.address});
          }))
        .when(Boolean(agent.displayName),el=>el.tooltip(`Open agent: ${agent.displayName}`))
        .child(svg('icons/agent.svg').size(U.icon).flex_none().text_color(t.foreground)));
  }

  taskRing(t, done, total) {
    const size = U.tinyIcon, c = size / 2, r = c - 1, fraction = Math.min(0.999, Math.max(0, done / total));
    this.rings ??= new Map();
    const ring = this.rings.get('ring') ?? PathBuilder.stroke(2).move_to(c, c - r).arc_to(r, r, 0, false, true, c, c + r).arc_to(r, r, 0, false, true, c, c - r).build();
    this.rings.set('ring', ring);
    const key = fraction.toFixed(3);
    let arc = this.rings.get(key);
    if (!arc && fraction > 0) {
      const a = fraction * 2 * Math.PI;
      arc = PathBuilder.stroke(2).move_to(c, c - r).arc_to(r, r, 0, fraction > 0.5, true, c + r * Math.sin(a), c - r * Math.cos(a)).build();
      this.rings.set(key, arc);
    }
    return div().size(size).flex_none().relative()
      .child(globalThis.window.paint_path(ring, t.raised).absolute().inset_0().size_full())
      .when(Boolean(arc), el => el.child(globalThis.window.paint_path(arc, t.ansi5).absolute().inset_0().size_full()));
  }

  taskIcon(t, task) {
    if (task.done === 0) return svg('mods/custom-changes/checklist.svg').size(U.tinyIcon).text_color(t.muted);
    if (task.done === task.total) return svg('mods/custom-changes/circle-check.svg').size(U.tinyIcon).text_color(t.ansi5);
    return this.taskRing(t, task.done, task.total);
  }

  // Native ink measurements put both lower lines' x-height centre 1px below
  // their line-box centre. Move only dot paint, not text, icons or layout.
  metaSeparator(t) {
    return div().size(3).flex_none().rounded_full().bg(t.muted).relative().top(1);
  }

  labelPill(t, label, id) {
    this.rowPresentations ??= new RowPresentations();
    const {background,foreground,border} = this.rowPresentations.labelStyle(t,label.color,labelColors);
    // Border-box: 4px padding + 1px border preserves the original 5px inset.
    return h_flex().id(id).flex_none().min_w(0).max_w_full().h(18).px(4).border_1().border_color(border).rounded_full()
      .items_center().overflow_hidden().bg(background).text_color(foreground)
      .child(div().min_w(0).overflow_hidden().whitespace_nowrap().child(label.name));
  }

  // Natural-width runs, with an optional right-anchored final group. Native
  // probes measure both sides together; only whole-line overflow shortens text.
  // Keep geometry by native element ID (not PR-data revision): unchanged sizes
  // need not be reported again by the host after a refresh or context switch.
  pullLine(t, id, items, clipOrder = [],rowContext) {
    this.pullLineSizes ??= new Map();
    const sizes = this.pullLineSizes.get(id) ?? {};
    this.pullTextWidths ??= new Map();
    this.pullTextPending ??= new Set();
    this.pullTextRequests ??= new Map();
    const zoom = this.renderZoom();
    const context = rowContext?.context??this.context;
    const textKey = (item, short) => `${zoom}\0${item.kind}\0${short ? item.compactKey : item.measureKey}`;
    const keyed = context?.startsWith('tasks:') && items.every(item => item.measureKey != null);
    for (const item of items) for (const short of [false, ...(item.compact ? [true] : [])]) {
      const name = `${item.kind}-${short ? 'compact' : 'full'}`;
      if (keyed) sizes[name] = this.pullTextWidths.get(textKey(item, short));
    }
    const measure = (name, size, cx) => {
      if (this.context !== context || !this.shown() || !Number.isFinite(size.width) || (settings().zoom > 0 ? settings().zoom : 1) !== zoom) return;
      const width = size.width / zoom;
      if (Math.abs((sizes[name] ?? -1) - width) < 0.01) return;
      sizes[name] = width; this.pullLineSizes.set(id, sizes); cx.notify();
    };
    this.rowPresentations ??= new RowPresentations();
    const {widths,ready,compact,visible}=this.rowPresentations.layout(id,sizes,items,clipOrder);
    const hiddenItems=items.filter((item,index)=>item.omitted||(ready&&widths[index]===0)).map(item=>item.tooltip).filter(Boolean);
    // A stage must not inherit any popup region, even one about unrelated data.
    // Move omitted-item summaries to a surviving left-run item in such lines.
    const scoped=items.some(item=>item.scopedTooltip),summaryAt=scoped?visible.find(index=>!items[index].trailing):null;
    const line = h_flex().id(id).w_full().min_w(0).h(18).flex_none().gap(6).items_center()
      .overflow_hidden().line_height('18px').text_size(11).text_color(t.muted)
      .on_size_change((size, cx) => measure('available', size, cx))
      .children(visible.flatMap((index, at) => {
        const item=items[index];
        const hidden=compact.has(item.kind)||(ready&&widths[index]+0.01<sizes[`${item.kind}-full`])||item.omitted;
        const ownTooltip=item.info||(hidden?item.tooltip:null);
        const tooltip=index===summaryAt?[...new Set([ownTooltip,...hiddenItems].filter(Boolean))].join('\n'):ownTooltip;
        const node = item.render(compact.has(item.kind), false, tooltip).flex_none()
          .when(ready && clipOrder.includes(item.kind), el => el.w(widths[index]))
          .when(Boolean(tooltip&&!item.scopedTooltip),el=>el.tooltip(tooltip));
        // The flexible slot owns only the free space, never the task/check
        // cells. There is one normal gap, but no dot, before assigned labels.
        if (item.trailing) return [h_flex().id(`${id}-right`).flex_1().min_w(0).h(18).justify_end().overflow_hidden().child(node)];
        return at ? [this.metaSeparator(t), node] : [node];
      }));
    // These absolute invisible children are outside the visible run, so their
    // text never adds a line, gap, hover target or horizontal reservation.
    if(!scoped&&hiddenItems.length)line.tooltip(hiddenItems.join('\n'));
    const pending = items.flatMap(item => [false, ...(item.compact ? [true] : [])].flatMap(short => {
        const key = keyed ? textKey(item, short) : null;
        if (key && (this.pullTextWidths.has(key) || this.pullTextPending.has(key))) return [];
        let measurement;
        if (key) {
          this.pullTextPending.add(key);
          measurement=this.pullTextRequests.get(key);
          if (measurement == null) {
            measurement=this.pullTextSequence=(this.pullTextSequence??0)+1;
            this.pullTextRequests.set(key,measurement);
            if (this.pullTextRequests.size>TEXT_CACHE_LIMIT) this.pullTextRequests.delete(this.pullTextRequests.keys().next().value);
          }
        }
        return [h_flex().absolute().left(0).top(0).child(item.render(short, true).flex_none()
          .id(`${id}-probe-${item.kind}-${short ? 'compact' : 'full'}${key ? `-measure-${measurement}` : ''}`)
          .on_size_change((size, cx) => {
            if (this.context !== context || !this.shown() || !Number.isFinite(size.width) || (settings().zoom > 0 ? settings().zoom : 1) !== zoom) return;
            if (key) {
              if (this.pullTextRequests.get(key)!==measurement) return;
              this.pullTextRequests.delete(key);
              this.pullTextWidths.set(key, size.width / zoom);
              if (this.pullTextWidths.size > TEXT_CACHE_LIMIT) this.pullTextWidths.delete(this.pullTextWidths.keys().next().value);
            }
            measure(`${item.kind}-${short ? 'compact' : 'full'}`, size, cx);
          }))];
      }));
    const probes = pending.length ? div().id(`${id}-probes`).absolute().left(0).top(0).w(0).h(0).overflow_hidden().invisible()
      .text_size(11).line_height('18px').children(pending) : null;
    return {line, probes};
  }

  // Keep the innermost component if the native VM aborts before JS can catch.
  renderPart(component, build) { return framePart(this,component,build); }

  pullRow(t, pr, ghost = false,rowContext) {
    try {return this.renderPart(`pull-row:${pr.key??pr.number}`,()=>this.renderPullRow(t,pr,ghost,rowContext));}
    catch {
      // Isolate ordinary JS row failures, retaining geometry and a safe PR link.
      // QuickJS deadline interrupts are uncatchable and use the frame retry below.
      return v_flex().id(`${ghost?'swap-':''}pr-${pr.key??pr.number}`).h(74).flex_none().px(8).py(6).gap(3).rounded(U.radius)
        .when(!ghost,el=>el.cursor_pointer().on_click(()=>this.openPull(pr)))
        .child(div().h(20).truncate().text_size(U.font).child(typeof pr.title==='string'?pr.title:'Pull request'))
        .child(div().h(18).text_size(11).text_color(t.muted).child(`#${pr.number}`))
        .child(div().h(18).text_size(11).text_color(t.muted).child('Row unavailable; refresh to retry'));
    }
  }

  renderPullRow(t, pr, ghost = false,rowContext) {
    const prefix = ghost ? 'swap-' : '', rowId = pr.key ?? pr.number;
    const stage=this.stageDescriptor(pr,rowContext);
    const agentButton = stage?null:this.agentButton(t, pr, !ghost,rowContext);
    // Cache presentation by immutable fact identity; never retain native rows:
    // their event callbacks belong to the current native snapshot build.
    this.rowPresentations ??= new RowPresentations();
    const labelsFor=row=>stageLabels(stage?{...row,stage:stage.stage}:row).map(label=>label.stage&&stage?stage.label:label);
    const {facts:presentation,id:groupId}=this.rowPresentations.get(pr,(rowContext?.context??this.context)?.startsWith('tasks:')?3:Infinity,ghost,labelsFor,stage?.label.name);
    const {labels,labelNames}=presentation;
    const text = (kind, value, probe) => div().id(groupId(kind, probe)).min_w(0).h(18)
      .overflow_hidden().whitespace_nowrap().child(value);
    const byline = this.pullLine(t, `${prefix}pr-byline-${rowId}`, [
      {kind:'number', measureKey:presentation.number, tooltip:presentation.number, render:(_short, probe) => text('number', presentation.number, probe)},
      ...(pr.login ? [{kind:'author', measureKey:pr.login, tooltip:pr.login, render:(_short, probe) => text('author', pr.login, probe)}] : []),
      ...(pr.when ? [{kind:'time', measureKey:pr.when, compactKey:pr.compactWhen, compact:true, tooltip:pr.when, info:presentation.timeInfo, render:(short, probe) => text('time', short ? pr.compactWhen : pr.when, probe)}] : []),
    ], ['author'],rowContext);
    const meta = this.pullLine(t, `${prefix}pr-meta-${rowId}`, [
      ...(pr.tasks ? [{kind:'tasks', measureKey:pr.tasks.label, compactKey:presentation.taskFraction, compact:true, tooltip:pr.tasks.label, render:(short, probe) => h_flex().id(groupId('tasks', probe)).min_w(0).h(18).gap(4).items_center()
        .child((probe ? div().size(U.tinyIcon) : this.taskIcon(t, pr.tasks)).id(groupId('task-icon', probe)).flex_none().relative().top(1))
        .child(div().flex_none().whitespace_nowrap().child(short ? presentation.taskFraction : pr.tasks.label))}] : []),
      ...(pr.checks ? [{kind:'checks', measureKey:pr.checks.label, tooltip:pr.checks.label, info:presentation.checkInfo, render:(_short, probe) => {
        const color = pr.checks.state === 'success' ? t.ansi2 : pr.checks.state === 'failure' ? t.ansi1 : t.ansi3;
        const icon = pr.checks.state === 'success' ? svg('mods/custom-workspace-chrome/check.svg').size(U.tinyIcon).text_color(color)
          : pr.checks.state === 'failure' ? svg('mods/custom-workspace-chrome/x.svg').size(U.tinyIcon).text_color(color)
          : div().size(8).rounded_full().bg(color);
        return h_flex().id(groupId('checks', probe)).h(18).gap(4).items_center()
          .child(div().id(groupId('check-icon', probe)).size(U.tinyIcon).flex_none().relative().top(1).flex().items_center().justify_center().child(icon.flex_none()))
          .child(div().flex_none().whitespace_nowrap().underline().child(pr.checks.label));
      }}] : []),
      ...(pr.review ? [{kind:'review', measureKey:`${pr.review}\0${this.stageBoxWidth()}`,  scopedTooltip:true, render:(_short, probe) => this.verdictChip(t,pr,groupId('review',probe),presentation.review,!ghost&&!probe,probe,rowContext)}] : []),
      ...(labels.length ? [{kind:'labels', trailing:true, scopedTooltip:Boolean(stage), tooltip:labelNames, omitted:presentation.omittedLabels, measureKey:`${presentation.labelKey}\0${this.stageBoxWidth()}`,  render:(_short, probe, tooltip) => h_flex().id(groupId('labels', probe)).min_w(0).pr(stage?STAGE_TRAILING_PADDING:TRAILING.slot/2).gap(4).items_center().justify_end().overflow_hidden()
        .children(labels.map((label,index)=>label.stage?this.stageChip(t,pr,!ghost&&!probe,probe,stage):this.labelPill(t,label,`${groupId('label',probe)}-${index}`)
          .when(Boolean(stage&&!probe&&tooltip),el=>el.tooltip(stage.round>99?`${stage.label.name}\n${tooltip}`:tooltip))))}] : []),
    ], ['review', 'labels'],rowContext);
    // Targets end on the shared rail; half-slot label-group padding puts
    // unmanaged label edge on its icon centre. Stages use the local half-gap.
    return h_flex().id(`${prefix}pr-${rowId}`).relative().w_full().h(74).flex_none().pl(8).pr(trailingInset(U.insetControl,LIST_INSET)).py(6).gap(U.gap).items_start().rounded(U.radius)
      .when(!ghost, el => el.cursor_pointer().role('button').accessibility_label(presentation.accessibility)
        .hover(s => s.bg(t.hover)).on_click(() => this.openPull(pr))
        .on_mouse_down('right', (_event, cx) => { cx.stop_propagation(); this.showPullMenu(pr, cx); })
        .when(!pr.key, el=>el.on_size_change(size => this.pinMotion?.measureRow(pr.number,size,settings().zoom))
          .on_mouse_move(event => this.pinMotion?.rowPointer(pr.number,event))))
      .child(div().id(`${prefix}pr-state-slot-${rowId}`).w(U.icon).h(20).flex_none().flex().items_center().child(this.pullIcon(t, pr)))
      .child(v_flex().flex_1().min_w(0).gap(3)
        .child(h_flex().id(`${prefix}pr-title-line-${rowId}`).w_full().min_w(0).h(20).flex_none().gap(4).items_center().line_height('20px')
          .child(div().id(`${prefix}pr-title-${rowId}`).flex_1().min_w(0).h(20).truncate().text_size(U.font).font_semibold().text_color(t.foreground).tooltip(pr.title).child(pr.title))
          .when(Boolean(agentButton),el=>el.child(div().id(`${prefix}pr-agent-slot-${rowId}`).w(U.insetControl).h(20).flex_none().relative().child(agentButton))))
        .child(byline.line).child(meta.line))
      .when(Boolean(byline.probes),el=>el.child(byline.probes))
      .when(Boolean(meta.probes),el=>el.child(meta.probes));
  }

  swapOverlay(t, swap) {
    return div().id(`pin-swap-${swap.id}`).absolute().inset_0().overflow_hidden()
      .on_mouse_down('left', (_e,cx) => cx.stop_propagation()).on_click((_e,cx) => cx.stop_propagation())
      .on_scroll_wheel((_e,cx) => { this.pinMotion.cancel(); cx.notify(); cx.stop_propagation(); })
      .on_size_change((_size,cx) => this.pinMotion.arm(swap,cx))
      .children([...swap.cards].reverse().map(card => div().id(`pin-swap-${swap.id}-${card.pr.number}`).absolute().left(LIST_INSET).right(LIST_INSET)
        .top(swap.phase === 'moving' ? card.to : card.from)
        .transition('top',{duration:PIN_SWAP_MS,easing:'ease-in-out'})
        .bg(t.background).rounded(U.radius).shadow_sm().child(this.pullRow(t,card.pr,true))));
  }

  repositoryPresentation() {
    const current={pulls:this.pulls,counts:this.counts};
    return this.repositoryPublication?.project(current,Boolean(this.pullLoading || this.entryRefreshing))??current;
  }

  pullSelection(f) {
    // Missing footer evidence does not veto the explicit-tab or branch fallback.
    const state = this.view, list = this.repositoryPresentation().pulls[state], pullNumber = this.pinNumber(f);
    const related = this.relatedPull && this.relatedPull.number === pullNumber && (state === 'open'
      ? ['open','draft'].includes(this.relatedPull.state) : ['closed','merged'].includes(this.relatedPull.state)) ? this.relatedPull : null;
    // The independent live pin may have moved tabs while its folded sibling
    // snapshot stays frozen. Never leave its old duplicate in the other tab.
    const rows=(list??[]).filter(pr=>pr.number!==this.relatedPull?.number || !this.relatedPull || (state==='open'?['open','draft']:['closed','merged']).includes(this.relatedPull.state))
      .map(pr=>pr.number===related?.number?related:pr);
    let liveRows = related && !rows.some(pr => pr.number === related.number) ? [...rows,related] : rows;
    const scope=JSON.stringify([this.context,this.repo?.name,pullNumber]),selection=agentKey(this.selectedTarget(f));
    const uncertain=this.agentPending===selection || this.agentFailure?.selection===selection || this.relatedFailure?.scope===scope || this.relatedDeferred===scope;
    // An unresolved same-repository selection also holds the last painted pin.
    const hold=this.relatedAbsent!==scope&&(uncertain || pullNumber!=null&&!liveRows.some(pr=>pr.number===pullNumber))&&Boolean(this.error||this.pullError||this.associationError(f)||this.relatedDeferred===scope||this.rootDeferred)
      || this.retainsAssociation(f);
    const previous=this.pullPresentation&&this.pullPresentation.context===this.context&&this.pullPresentation.state===state&&this.pullPresentation.repo===this.repo?.name&&this.pullPresentation.generation===this.repositoryGeneration?this.pullPresentation:null;
    // A targeted-only old pin is not in page one, and loadRelatedPull retires
    // that slot before looking up the new association. Keep its compatible
    // presentation on failure/defer, not after replacement or proven absence.
    const prior=hold&&previous?.pinned;
    if(prior&&!liveRows.some(pr=>pr.number===prior.number)&&this.relatedAbsent!==JSON.stringify([this.context,this.repo?.name,prior.number])){
      const current=[...(this.pulls.open??[]),...(this.pulls.closed??[])].find(pr=>pr.number===prior.number)??prior;
      if((state==='open'?['open','draft']:['closed','merged']).includes(current.state))liveRows=[...liveRows,current];
    }
    const active = hold ? liveRows.find(pr=>pr.number===previous?.pinned?.number) : liveRows.find(pr => pullNumber != null
      ? pr.number === pullNumber : Boolean(this.branch && pr.headRefName === this.branch));
    return {liveRows,active};
  }

  ordinaryScrollState(state, f,context=this.context) {
    if(!this.ordinaryScroll || this.ordinaryScrollScope!==context) {
      this.retiredOrdinaryHandles??=[];for(const old of this.ordinaryScroll?.values()??[])if(old.handle)this.retiredOrdinaryHandles.push(old.handle);
      this.ordinaryScrollScope=context;this.ordinaryScroll=new Map();
    }
    let metrics=this.ordinaryScroll.get(state);
    if(!metrics) {
      metrics=new SidebarScrollState();this.ordinaryScroll.set(state,metrics);
    }
    if(this.selectedOrdinaryMetrics!==metrics) {
      this.selectedOrdinaryMetrics=metrics;
      metrics.measurement=this.ordinaryMeasureSequence=(this.ordinaryMeasureSequence??0)+1;
    }
    const zoom=settingsOf(f).zoom>0?settingsOf(f).zoom:1;
    const scale=metrics.zoom?zoom/metrics.zoom:1;
    if(metrics.zoom&&metrics.zoom!==zoom){
      metrics.awaitZoom=true;
      metrics.measurement=this.ordinaryMeasureSequence=(this.ordinaryMeasureSequence??0)+1;
    }
    // This physical frame survives tab/context changes. Its unchanged native
    // dimensions will not be emitted again for a newly created tab state.
    metrics.setMetrics({offset:metrics.offset*scale,content:metrics.content*scale,
      viewport:this.ordinaryViewportHeight??metrics.viewport});
    metrics.zoom=zoom;
    return metrics;
  }

  sampleNativeScroll(metrics,handle,zoom) {
    if(metrics.awaitZoom||!handle?.offset||!handle?.viewport_size||!handle?.content_size)return false;
    try{
      const offset=handle.offset()?.y,viewport=handle.viewport_size()?.height,content=handle.content_size()?.height;
      if(!Number.isFinite(offset)||!Number.isFinite(viewport)||!Number.isFinite(content)||viewport<=0)return false;
      metrics.setMetrics({offset:offset*zoom,viewport:viewport*zoom,content:content*zoom});return true;
    }catch{return false;}
  }

  ordinaryHandle(metrics,cx) {
    for(const old of this.retiredOrdinaryHandles??[])old.release();this.retiredOrdinaryHandles=[];
    if(!metrics.handle&&base.ScrollHandle){metrics.handle=base.ScrollHandle.new();cx.notify();}
  }

  ordinaryMotion(metrics,cx) {
    if(!this.shown()||this.ordinaryScroll?.get(this.view)!==metrics)return;
    if(this.sampleNativeScroll(metrics,metrics.handle,metrics.zoom))metrics.update(cx);
  }

  measureOrdinaryViewport(size,cx) {
    if(!Number.isFinite(size.height))return;
    this.ordinaryViewportHeight=Math.max(0,size.height);
    const metrics=this.ordinaryScroll?.get(this.view);if(metrics){this.ordinaryHandle(metrics,cx);metrics.measure('viewport',size,cx);}
  }

  associationError(f) {
    const place=location(f);
    if(this.agentFailure?.selection===agentKey(this.selectedTarget(f)))return this.agentFailure.message;
    const scope=JSON.stringify([this.context,this.repo?.name,this.agentPull??place.pullNumber]);
    if(this.relatedFailure?.scope===scope)return this.relatedFailure.message;
    const number=this.agentPull??place.pullNumber;
    const unknown=this.agentPending===agentKey(this.selectedTarget(f)) || number!=null&&![...(this.pulls.open??[]),...(this.pulls.closed??[]),this.relatedPull].some(pr=>pr?.number===number);
    return this.on&&unknown&&!this.repositoryOnline(f)?'Repository machine unavailable; reconnect or refresh to retry':null;
  }

  associationPending(f) {
    if(this.pinMotion?.current || this.error || this.pullError || this.associationError(f))return false;
    if(this.rootDeferred&&this.repositoryPresentation().pulls[this.view]!==null)return false;
    const place=location(f);
    const scope=JSON.stringify([this.context,this.repo?.name,this.agentPull??place.pullNumber]);
    if(this.relatedDeferred===scope && this.repositoryPresentation().pulls[this.view]!==null)return false;
    if(this.agentPending===agentKey(this.selectedTarget(f)))return true;
    const number=this.agentPull??place.pullNumber;
    if(this.agentResolved!==agentKey(this.selectedTarget(f)) || number==null || !this.repo)return false;
    const known=[...(this.pulls.open??[]),...(this.pulls.closed??[]),this.relatedPull].some(pr=>pr?.number===number);
    return !known && this.relatedAbsent!==JSON.stringify([this.context,this.repo.name,number]);
  }

  // While a same-repository selection is unresolved (its footer read, then any
  // targeted read of an older destination PR), keep the committed list and the
  // exact pin that was last painted, then publish the destination layout once.
  // Ends on resolution, failure (actionable error) or authoritative absence.
  // A new folder, cold list or uncommitted rows still wait behind Loading.
  // Presentation only: reads and actions re-resolve the live selection.
  retainsAssociation(f) {
    const previous=this.pullPresentation;
    return Boolean(previous && this.repositoryPublication?.value && previous.context===this.context && previous.repo===this.repo?.name
      && previous.state===this.view && previous.generation===this.repositoryGeneration && previous.rows.length && this.associationPending(f));
  }

  associationMasked(f) {return this.associationPending(f) && !this.retainsAssociation(f);}

  pullFeedback(rows, f) {
    rows ??= this.pinMotion?.current?.snapshot.rows ?? this.pullSelection(f).liveRows;
    if(this.associationMasked(f))return {text:'Loading…',cold:true};
    const list=this.repositoryPresentation().pulls[this.view];
    if(this.root && this.repo && this.groupReadToken(this.repo.name)===null && list===null && !this.error && !this.pullError && !this.associationError(f))return {text:null,cold:false};
    const text=this.error || this.pullError || this.associationError(f) || (!this.root ? (this.loading || location(f).cwd ? 'Loading…' : 'No folder')
      : list === null ? 'Loading…' : `No ${this.view} pull requests`);
    return {text,cold:!rows.length && text==='Loading…'};
  }

  outageNotice(f,entry) {
    if(entry?.catchingUp)return null;
    const repo=entry?entry.repository?.repo:this.repo,deferrals=entry?.repository?.deferrals;
    const pin=entry?entry.selectedNumber??entry.pinned?.number??null:this.pinNumber(f);
    const scope=JSON.stringify([entry?.context??this.context,repo?.name,pin]);
    const notice=error=>error?readOutage({...error,since:Math.max(error.since,(entry?deferrals?.since:this.readScopeSince)??0)}):null;
    const folded=this.foldedRepositories?.has(repo?.name?.toLowerCase()),checks=entry?deferrals?.checks:this.checksReadDeferral;
    const related=entry?deferrals?.related:this.relatedReadDeferral,pulls=entry?deferrals?.pulls:this.pullDeferrals;
    return (!folded?notice(pulls?.[this.view]):null)
      ||(related?.scope===scope?notice(related.error):null)
      ||(checks&&checks.repository===repo?.name&&(!folded||checks.pin!=null&&checks.pin===pin)?notice(checks.error):null);
  }

  // Feedback replaces a repository header, not a PR title. Keep the same
  // 28px row and 8px inner inset; wrapping adds height below its first line.
  bodyMessage(t,id,text,{error=false}={}) {
    const lineHeight=U.font*1.5;
    return div().id(id).flex_none().w_full().px(8).py((U.control-lineHeight)/2).min_h(U.control)
      .text_size(U.meta).line_height(`${lineHeight}px`).text_color(error&&text!==GITHUB_RETRYING?t.ansi1:t.dim)
      .child(div().min_w(0).whitespace_normal().child(this.repositoryDisplayText(text)));
  }

  noticeFooterLimit() {
    const available=this.noticePanelHeight==null?U.row*6:Math.max(0,this.noticePanelHeight/this.renderZoom()-U.section-GIT_VIEWS_HEIGHT-2);
    return Math.min(NOTICE_FOOTER_MAX,available/3);
  }
  measureNoticePanel(size,cx) {
    if(!Number.isFinite(size.height)||size.height<=0)return;
    const before=this.noticeFooterLimit();this.noticePanelHeight=size.height;
    if(Math.abs(before-this.noticeFooterLimit())>.5)cx.notify();
  }
  readNoticeFooter(t,notices) {
    const seen=new Set(),applicable=notices.filter(n=>{const key=n.text===GITHUB_RETRYING?n.text:JSON.stringify([n.repository,n.text]);return n.text&&!seen.has(key)&&seen.add(key);});
    if(!applicable.length)return null;
    return noticeFooter(t,'git-read-footer',applicable.map(n=>noticeCard(t,`git-notice-${n.id}`,
      div().id(`git-notice-text-${n.id}`).flex_1().min_w(0).min_h(20).whitespace_normal().text_size(U.meta).font_normal()
        .child(this.repositoryDisplayText(n.repository&&n.text!==GITHUB_RETRYING&&!n.text.includes(n.repository)?`${n.repository}: ${n.text}`:n.text)))
      .id(n.id).text_color(n.error&&n.text!==GITHUB_RETRYING?t.ansi1:t.dim)),this.noticeFooterLimit());
  }
  ordinaryReadNotices(f,entry) {
    if(entry?.catchingUp)return [];
    const repo=entry?entry.repository?.repo:this.repo,folded=this.foldedRepositories?.has(repo?.name?.toLowerCase());
    const error=entry?entry.error:this.error||this.pullError||this.associationError(f),page=entry?entry.repository?.errors?.page:this.pageError;
    return [{id:'git-read-error',text:isRepositoryEmptyState(error)?null:error,error:true},
      {id:'git-outage',text:this.outageNotice(f,entry)},
      {id:'git-page-error',text:!folded&&page?.state===this.view?page.message:null,error:true}];
  }
  renderPulls(t,f,entry,setup) {
    const footer=this.readNoticeFooter(t,this.ordinaryReadNotices(f,entry));
    return v_flex().id('git-pulls-region').flex_1().min_h(0).overflow_hidden().child(this.renderPullList(t,f,entry))
      .when(Boolean(setup),el=>el.child(this.liveCIInfo(t,setup))).when(Boolean(footer),el=>el.child(footer));
  }
  renderPullList(t, f,entry) {
    const coldLayout={context:entry?.context??this.context,repo:entry?.repository?.repo?.name??this.repo?.name,state:this.view,rows:[],pinned:null,generation:entry?.repository?.generation??this.repositoryGeneration};
    if(entry?entry.mask:this.associationMasked(f))return v_flex().id('git-association-pending').flex_1().min_h(0).pt(4).px(LIST_INSET)
      .on_size_change(()=>this.paintedLayout.accept(coldLayout))
      .child(this.loadingMessage(t,'git-agent-loading'));
    const state = this.view,context=entry?.context??this.context,repository=entry?.repository??null,rowContext=entry?{...entry,frame:f}:undefined;
    const selection=entry?{liveRows:entry.rows,active:entry.pinned}:this.pullSelection(f),liveRows=selection.liveRows;
    // Every selection path uses the resolved selected-agent PR, never click state.
    const active=selection.active;
    const metrics=this.ordinaryScrollState(state,f,entry?.motion?(this.ordinaryScrollScope??context):context),zoom=metrics.zoom,measurement=metrics.measurement;
    this.sampleNativeScroll(metrics,metrics.handle,zoom);
    if(!entry?.catchingUp) {
      this.pinMotion?.rebaseZoom?.(zoom);this.pinMotion?.active(context,state);
      this.pinMotion?.resolve(location(f).terminal,entry?entry.selectedNumber:selection.active?.number,entry?entry.associationResolved:this.agentResolved === agentKey(this.selectedTarget(f)));
    }
    const retained=entry?(entry.motion||!entry.catchingUp?this.pinMotion?.current:null):this.pinMotion?.current;
    if(retained?.arrived)this.pinMotion.rebasePinTop?.(4);
    const rows = retained?.snapshot.rows ?? liveRows, pinned = retained ? retained.snapshot.pinned : active;
    const painted={context,repo:entry?repository?.repo?.name:this.repo?.name,state,rows,pinned,generation:entry?repository?.generation:this.repositoryGeneration};
    // Measurement already scopes the native content identity. Verified motion
    // rebases that scope without remounting its unchanged scroll geometry.
    const receipt=layoutKey({...painted,context:null});
    const swap = retained && retained.phase !== 'waiting' ? retained : null;
    const settled = !entry&&this.pinMotion?.settled(context,state,pinned?.number);
    const pinKey = JSON.stringify([context,state,pinned?.number ?? null]);
    if (pinKey !== this.pinKey) {
      this.pinRevealed = this.pinKey == null || !pinned || Boolean(retained) || settled;
      this.pinKey = pinKey;this.pinRevealSequence=(this.pinRevealSequence??0)+1;
    }
    const sectionRepo=entry?(entry.section?repository?.repo?.name:null):this.sectionEntry?this.repo?.name:null,folded=sectionRepo && this.foldedRepositories?.has(sectionRepo);
    const remaining = folded?[]:rows.filter(pr => pr !== pinned);
    const {text:empty,cold}=entry?{text:entry.feedback,cold:entry.cold}:this.pullFeedback(rows,f);
    const error=entry?entry.error:this.error||this.pullError||this.associationError(f);
    const pageError=entry?repository?.errors?.page:this.pageError,pages=entry?repository?.pages??{}:this.pages;
    const countLoading=entry?repository?.seed||repository?.seedTabs?.[state]:this.entrySeed||this.seedTabs?.[state];
    if(retained?.snapshot.arrival)return v_flex().id('pulls-body').relative().flex_1().min_h(0).overflow_hidden()
      .on_size_change((size,cx)=>{this.paintedLayout.accept(painted);const before=this.pinMotion.bodySize?.width;this.pinMotion.measureBody(size,settings().zoom);if(before!==this.pinMotion.bodySize?.width)cx.notify();})
      .on_mouse_move(event=>this.pinMotion.bodyPointer(event))
      .on_scroll_wheel((_event,cx)=>{this.pinMotion.cancel();cx.notify();cx.stop_propagation();})
      .on_mouse_down('left',(_event,cx)=>cx.stop_propagation()).on_click((_event,cx)=>cx.stop_propagation())
      .children(retained.snapshot.backdrop.map(item=>div().id(`pin-origin-${item.key}`).absolute().left(LIST_INSET).right(LIST_INSET).top(item.top).h(item.height)
        .when(Boolean(swap&&item.key===retained.snapshot.originKey),el=>el.invisible())
        .child(item.row?this.pullRow(t,item.row,true,rowContext):item.header?sidebarSectionHeader(t,{id:`pin-origin-header-${item.repo}`,label:this.repositoryDisplayName(item.repo),open:!item.folded,trailingSize:U.insetControl,gutter:LIST_INSET,children:[
          div().flex_1().min_w(0).truncate().child(this.repositoryDisplayName(item.repo)),sidebarNumericSlot(t,`pin-origin-count-${item.repo}`,String(item.count??0),{centered:true}),
        ]}):div().px(8).py(4).text_size(U.meta).text_color(t.ansi1).child(item.error??''))))
      .when(Boolean(swap),el=>el.child(this.swapOverlay(t,swap)));
    return v_flex().id('pulls-body').relative().flex_1().min_h(0).overflow_hidden()
      .on_size_change((size, cx) => {
        this.paintedLayout.accept(painted);
        const before = this.pinMotion?.bodySize?.width;
        this.pinMotion?.measureBody(size,settings().zoom);
        if (this.pinMotion?.bodySize?.width !== before) cx.notify();
      })
      .on_mouse_move(event => this.pinMotion?.bodyPointer(event))
      .when(Boolean(pinned), el => el
        .child(v_flex().id('active-pull').relative().flex_none().py(4).px(LIST_INSET)
          .child(div().id('active-pull-rail').absolute().left(0).top(0).bottom(0).w(2).bg(t.accent))
          .child(v_flex().id(`active-pull-content-${pinned.number}-${this.pinRevealSequence}`).w_full()
            .opacity(this.pinRevealed ? 1 : 0.75).transition('opacity', {duration:120,easing:'ease-out'})
            .on_size_change((_size, cx) => {
              if (this.pinKey === pinKey && !this.pinRevealed) { this.pinRevealed = true; cx.notify(); }
            })
            .child(this.pullRow(t,pinned,false,rowContext).when(Boolean(swap), el => el.invisible()))))
        .child(div().id('active-pull-divider').h(1).flex_none().bg(t.border)))
      .child(v_flex().id('pulls-scroll-frame').relative().flex_1().min_h(0).overflow_hidden()
        .on_size_change((size,cx)=>this.measureOrdinaryViewport(size,cx))
        .on_scroll_wheel((event, cx) => {this.scrollMotionAt(event, 'wheel', state, cx);metrics.viewportMotion(event,'wheel',cx);this.ordinaryMotion(metrics,cx);})
        .on_mouse_move((event, cx) => {this.scrollMotionAt(event, 'move', state, cx);metrics.viewportMotion(event,'move',cx);this.ordinaryMotion(metrics,cx);})
        .child(v_flex().id(`pulls-list-${state}`).flex_1().min_h(0).overflow_y_scrollbar()
          .when(Boolean(metrics.handle),el=>el.track_scroll(metrics.handle))
          .child(v_flex().id(`pulls-content-${metrics.measurement}-${zoom}-${receipt}`).w_full().flex_none().gap(U.rowGap).py(4).px(LIST_INSET)
            .on_size_change((size,cx)=>{
              this.paintedLayout.accept(painted);
              if(this.ordinaryScroll?.get(this.view)!==metrics || metrics.measurement!==measurement || (settings().zoom>0?settings().zoom:1)!==zoom)return;
              metrics.awaitZoom=false;this.ordinaryHandle(metrics,cx);metrics.measure('content',size,cx);
            })
            .on_scroll_wheel(event => {this.contentMotion(event, 'wheel', state);metrics.contentMotion(event,'wheel');})
            .on_mouse_move(event => {this.contentMotion(event, 'move', state);metrics.contentMotion(event,'move');})
            .when(Boolean(!cold&&sectionRepo&&rows.length>(pinned?1:0)),el=>el.child(this.repositoryHeader(t,sectionRepo,context,rows.length-(pinned?1:0),Boolean(countLoading))))
            .children(remaining.map(pr => this.pullRow(t,pr,false,rowContext)
              .when(Boolean(swap?.cards.some(card => card.pr.number === pr.number)), el => el.invisible())))
            .when(!rows.length && empty!=null && !this.ordinaryReadNotices(f,entry).some(n=>n.error&&n.text), el => el.child(cold
              ? this.loadingMessage(t,'git-empty')
              : this.bodyMessage(t,'git-empty',empty,{error:Boolean(error)&&!isRepositoryEmptyState(error)})))
            .when(!folded && Boolean(pages[state]?.hasMore), el => el.child(div().id('pulls-more').p(8).text_size(11).text_color(t.dim)
              .role('button').accessibility_label('Load 10 more pull requests').disabled(this.pullLoading)
              .when(!this.pullLoading, el => el.cursor_pointer().hover(s => s.bg(t.hover)))
              .on_click((_event, cx) => { if (!this.pullLoading) this.morePulls(state, cx); })
              .child(this.pullLoading && this.loadingState === state ? 'Loading…' : this.pageError?.state === state ? 'Retry loading more' : 'Load 10 more')))))
        .when(metrics.moreAbove,el=>el.child(topFade(metrics,'pulls-list',t.background,{left:LIST_INSET,right:LIST_INSET})))
        .when(metrics.moreBelow,el=>el.child(bottomFade(metrics,'pulls-list',t.background,{left:LIST_INSET,right:LIST_INSET}))))
      .when(Boolean(swap), el => el.child(this.swapOverlay(t,swap)));
  }

  syncMotionPreference(cx, f) {
    const explicit=settingsOf(f).reduced_motion??settingsOf(f).reducedMotion;
    if(typeof explicit==='boolean'){this.motionReduced=explicit;return;}
    if(!this.shown()){this.motionObserved=false;return;}
    if(this.motionObserved)return;
    this.motionObserved=true;
    let platform;try{platform=window()?.platform;}catch{}
    if(!platform){this.motionReduced=false;return;}
    // The SDK has no OS accessibility-preference API. Read locally on show,
    // outside render; unknown/unavailable preferences fail calm (static).
    this.motionReduced=true;
    cx.spawn(async view=>{
      await Promise.resolve();if(this.renderClosed||!this.shown())return;
      const command=platform==='windows'?'powershell.exe':platform==='macos'?'defaults':'gsettings';
      const args=platform==='windows'?['-NoProfile','-NonInteractive','-Command',
        `Add-Type '[System.Runtime.InteropServices.DllImport("user32.dll")]public static extern bool SystemParametersInfo(uint a,uint b,out int c,uint d);' -Name GitMotion -Namespace Native;$enabled=0;if(![Native.GitMotion]::SystemParametersInfo(0x1042,0,[ref]$enabled,0)){exit 1};if($enabled -eq 0){'true'}else{'false'}`]
        :platform==='macos'?['read','com.apple.universalaccess','reduceMotion']:['get','org.gnome.desktop.interface','enable-animations'];
      try {
        const result=await exec(command,args,{timeout:5000,read:true,current:()=>!this.renderClosed});
        if(this.renderClosed||!this.shown()||!this.motionObserved)return;
        const value=result?.stdout?.trim();
        if(result?.code===0&&['true','false','0','1'].includes(value))this.motionReduced=platform==='linux'?value==='false':['true','1'].includes(value);
      }catch{}finally{if(!this.renderClosed&&this.shown())view.notify();}
    });
  }

  loadingMessage(t,id,animated=true) {
    return panelKit.panelMessage(t,id,{loading:true,lineHeight:REPOSITORY_LINE_HEIGHT,animated:animated&&!this.motionReduced,
      ...(animated&&this.motionReduced?{indicator:div().size(U.statusSize).flex_none().rounded_full().bg(t.working).opacity(0.35)}:{})});
  }

  syncLoadingLine(active,cx,cold=false) {
    const scope=JSON.stringify([this.context,this.view,this.readEpoch(),this.aggregate?.presentationGeneration]);
    if(cold || !this.shown() || this.loadingLineScope!==scope || this.motionReduced) {
      this.loadingLineState=null;this.loadingLineScope=scope;
    }
    if(cold || !this.shown())return false;
    if(this.motionReduced)return active;
    let line=this.loadingLineState;
    const current=()=>!this.renderClosed && this.shown() && this.loadingLineState===line
      && JSON.stringify([this.context,this.view,this.readEpoch(),this.aggregate?.presentationGeneration])===scope;
    if(active) {
      if(!line) {
        line=this.loadingLineState={phase:'hidden',exit:null,scope};
        // Like StatusReveal: first hide WITHOUT a transition (native defaults
        // otherwise paint a full-opacity frame), then arm at zero, then reveal.
        cx.timer?.after(16,arm=>{
          if(!current())return;line.phase='armed';arm.notify();
        });
      } else line.exit=null; // Native transition reverses from its current opacity.
      return true;
    }
    if(!line)return false;
    if(line.phase!=='visible'){this.loadingLineState=null;return false;}
    if(!line.exit) {
      const exit=line.exit={};
      cx.timer?.after(LINE_FADE_MS,next=>{
        if(!current() || line.exit!==exit)return;
        this.loadingLineState=null;next.notify();
      });
    }
    return true;
  }

  loadingLine(t,cx) {
    const line=this.loadingLineState,reduced=this.motionReduced;
    this.loadingLineShape??=PathBuilder.fill().move_to(0,0).line_to('100%',0)
      .line_to('100%','100%').line_to(0,'100%').close().build();
    if(!this.loadingLineBackgrounds || this.loadingLineColor!==t.accent) {
      const transparent=/^#[0-9a-f]{6}$/i.test(t.accent??'')?`${t.accent}00`:'#00000000';
      // Native gradients have two stops: mirrored halves meet at full accent.
      this.loadingLineBackgrounds=[Background.linear_gradient(90,transparent,t.accent).color_space('srgb'),
        Background.linear_gradient(90,t.accent,transparent).color_space('srgb')];
      this.loadingLineColor=t.accent;
    }
    const element=div().id('git-loading-track').absolute().left(0).right(0).top(0).h(1).overflow_hidden()
      .opacity(reduced?0.35:line?.phase==='visible'&&!line.exit?1:0)
      .when(!reduced && line?.phase!=='hidden',el=>el.transition('opacity',{duration:LINE_FADE_MS,easing:'ease-in-out'}))
      .when(!line?.exit,el=>el.role('status').accessibility_label('Loading Git'))
      .child(h_flex().id('git-ci-line').size_full().opacity(reduced?1:0)
        // Native loops begin at the `to` endpoint, not the static opacity.
        .when(!reduced,el=>el.loop('opacity',{from:0.65,to:0,period:BREATHE_MS,easing:'ease-in-out'}))
        .children(this.loadingLineBackgrounds.map(background=>globalThis.window.paint_path(this.loadingLineShape,background).w(0).flex_1().min_w(0).h_full())));
    // An elapsed timer cannot prove an armed tree was built. Queue reveal only
    // after constructing that zero-opacity tree, even when redraws coalesce.
    if(!reduced && line?.phase==='armed' && !line.revealQueued && cx?.timer) {
      line.revealQueued=true;
      cx.timer.after(16,reveal=>{
        if(this.renderClosed || !this.shown() || this.loadingLineState!==line
          || JSON.stringify([this.context,this.view,this.readEpoch(),this.aggregate?.presentationGeneration])!==line.scope)return;
        line.phase='visible';reveal.notify();
      });
    }
    return element;
  }

  enrollmentPresentation(snapshot) {
    const aggregate=this.aggregate,context=aggregate?.frameContext(snapshot,true);
    if(!this.shown() || !context || context.stale || context.scope!==aggregate.context?.scope)return null;
    const notice=this.notices?.presentation(aggregate.repositories(snapshot));
    if(!notice)return null;
    return {choices:notice.choices,key:JSON.stringify([context.scope,location(snapshot),this.view,notice.key])};
  }

  repositoryScopeCurrent(repo,scope) {
    return this.shown() && (scope===this.context && !scope.startsWith('tasks:')
      ? this.repo?.name?.toLowerCase()===repo.toLowerCase()
      : this.aggregate?.currentContext({presentation:true})?.scope===scope && this.aggregate.repositories().includes(repo));
  }

  repositoryDisplayNames() {
    const frame=this.agentPresentation;
    if(frame?.repositoryDisplayNames)return frame.repositoryDisplayNames;
    const names=new Map(),put=(key,value,canonical=false)=>{
      if(typeof key!=='string'||repositoryLabel(value)?.toLowerCase()!==key.toLowerCase())return;
      const display=repositoryLabel(key,value),id=key.toLowerCase();
      if(canonical||!names.has(id))names.set(id,display);
    };
    const entries=[...(this.aggregate?.sectionEntries?.()?.values?.()??[]),...(this.aggregate?.entries?.values?.()??[])];
    for(const entry of entries){put(entry.link.repo,entry.link.url);put(entry.link.repo,entry.pr?.url);}
    for(const repo of [frame?.entryProjection?.repository?.repo,this.repo,this.repositoryOwner().published?.repo])if(repo)put(repo.name,repo.name);
    for(const entry of entries)if(entry.pr?.repositoryName)put(entry.link.repo,entry.pr.repositoryName,true);
    for(const row of [...(this.pulls.open??[]),...(this.pulls.closed??[]),this.relatedPull,...(frame?.entryProjection?.rows??[])].filter(Boolean))if(row.repositoryName)put(repositoryLabel(row.url),row.repositoryName,true);
    for(const repo of [this.repositoryOwner().published?.repo,this.repo,frame?.entryProjection?.repository?.repo])if(repo?.displayName)put(repo.name,repo.displayName,true);
    for(const [repo,page]of this.aggregate?.pages??[])if(page.repositoryName)put(repo,page.repositoryName,true);
    if(frame)frame.repositoryDisplayNames=names;
    return names;
  }

  repositoryDisplayName(repo) {return this.repositoryDisplayNames().get(repo?.toLowerCase())??repo;}
  repositoryDisplayText(text) {return text?.replace(/[\w.-]+\/[\w.-]+/g,repo=>this.repositoryDisplayName(repo));}

  repositoryHeader(t,repo,scope,count,loading=false) {
    const folded=this.foldedRepositories.has(repo);
    return sidebarSectionHeader(t,{id:`task-repo-header-${repo}`,label:this.repositoryDisplayName(repo),open:!folded,trailingSize:U.insetControl,gutter:LIST_INSET,children:[
      this.repositoryNameLabel(repo,scope),
      sidebarNumericSlot(t,`task-repo-count-${repo}`,String(count),{centered:true})
        .accessibility_label(`${count} ${this.view} pull requests${loading?' (loading)':''}`)
        .when(loading,el=>el.tooltip(`Count loading; showing ${count}`)),
    ]}).cursor_pointer().hover(s=>s.bg(t.selected)).on_click((_e,cx)=>{
      cx.stop_propagation();if(!this.repositoryScopeCurrent(repo,scope))return;
      this.syncDisclosure();this.disclosureToken(repo);
      this.foldedRepositories.has(repo)?this.foldedRepositories.delete(repo):this.foldedRepositories.add(repo);
      this.foldedRepositories.save?.();
      this.invalidateDisclosure(cx);cx.notify();
    });
  }

  repositoryNameLabel(repo,scope) {
    this.repositoryNameSizes ??= new Map();
    const id=`task-repo-name-${scope}-${repo}`;
    const display=this.repositoryDisplayName(repo);
    let sizes=this.repositoryNameSizes.get(id);
    if(!sizes||sizes.display!==display) {
      sizes={display,measurement:this.repositoryNameMeasureSequence=(this.repositoryNameMeasureSequence??0)+1};
      this.repositoryNameSizes.set(id,sizes);
    }
    const zoom=this.renderZoom();
    const overflowing=()=>Number.isFinite(sizes.available)&&Number.isFinite(sizes.intrinsic)&&sizes.intrinsic>sizes.available+0.5;
    const measure=(kind,size,cx)=>{
      if(!this.shown() || (settings().zoom>0?settings().zoom:1)!==zoom || this.repositoryNameSizes.get(id)!==sizes || !this.repositoryScopeCurrent(repo,scope) || !Number.isFinite(size.width))return;
      const before=overflowing();sizes[kind]=size.width;this.repositoryNameSizes.set(id,sizes);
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

  repositoryPageMore(t,repo,scope) {
    const aggregate=this.aggregate;
    return div().id(`git-page-more-${repo}`).h(28).px(8).flex().items_center().text_size(U.meta).text_color(t.dim)
      .role('button').accessibility_label('Load 10 more pull requests').tab_index(0).cursor_pointer().hover(s=>s.bg(t.hover))
      .on_mouse_down('left',(_event,cx)=>cx.stop_propagation())
      .on_click((_event,cx)=>{cx.stop_propagation();if(this.aggregate===aggregate&&this.repositoryScopeCurrent(repo,scope))aggregate.append(repo,cx);})
      .on_key_down((event,cx)=>{if(['enter','space',' '].includes(event.key)){cx.stop_propagation();if(this.aggregate===aggregate&&this.repositoryScopeCurrent(repo,scope))aggregate.append(repo,cx);}})
      .child('Load 10 more');
  }

  repositorySection(t, {repo, items}, scope, window) {
    const folded = !this.aggregateCold() && window.repositoryCounts.get(repo).value>0 && this.foldedRepositories.has(repo);
    const header=items.find(item=>item.header), body=items.filter(item=>!item.header);
    return v_flex().id(`task-repo-${repo}`).w_full().flex_none()
      .when(Boolean(header),section=>section.child(div().flex_none().h(header.height+header.gap)
        .child(this.repositoryHeader(t,repo,scope,window.repositoryCounts.get(repo).value,window.repositoryCounts.get(repo).loading))))
      .when(!folded && body.length>0, el => el.child(v_flex().id(`task-repo-body-${repo}`).flex_none()
        .children(body.map(item=>div().id(`task-item-${item.key}`).flex_none().h(item.height+item.gap)
          .child(item.row ? this.pullRow(t,item.row) : item.more ? this.repositoryPageMore(t,repo,scope) : item.loading ? this.loadingMessage(t,`task-loading-${repo}`,false) : this.renderPart(`repository-notice:${repo}`,()=>div().id(`task-error-${repo}`).flex_none().w_full()
            .child(this.bodyMessage(t,`task-notice-measure-${window.measurement}-${encodeURIComponent(item.measureKey)}`,item.error,{error:true})
            .on_size_change((size,cx)=>{
              if(!this.taskWindowCurrent(window,scope) || !window.items.some(current=>current.measureKey===item.measureKey) || !Number.isFinite(size.height))return;
              const height=size.height/window.zoom;
              if(window.noticeHeights.get(item.measureKey)===height)return;
              window.noticeHeights.set(item.measureKey,height);cx.notify();
            }))))))));
  }

  taskSections(sections, scope) {
    // Read notices live in the pinned footer, not mounted/revealed row slots.
    sections=sections.filter(section=>section.rows.length||section.foldedOnly).map(section=>({...section,error:null}));
    const key=`${scope}\0${this.view}`;
    this.taskPresentations ??= new Map();
    const compatibleEpoch=this.taskPresentationEpoch===this.aggregate.presentationGeneration;
    if(!compatibleEpoch){this.taskPresentations.clear();this.taskPresentationEpoch=this.aggregate.presentationGeneration;}
    if(this.taskWindowScope!==scope || !compatibleEpoch) {
      for(const [id,window]of compatibleEpoch?(this.taskWindows??[]):[]) {
        const saved={};for(const field of ['start','limit','chunk','items','starts','offset','headerHeight','gap','viewport'])saved[field]=window[field];
        this.taskPresentations.delete(id);this.taskPresentations.set(id,saved);
      }
      while(this.taskPresentations.size>8 || [...this.taskPresentations.values()].reduce((sum,s)=>sum+s.items.filter(item=>item.row).length,0)>4096)this.taskPresentations.delete(this.taskPresentations.keys().next().value);
      this.retiredTaskHandles=[...(this.retiredTaskHandles??[]),...[...(this.taskWindows?.values()??[])].flatMap(window=>window.handle?[window.handle]:[])];
      this.taskWindows=new Map();this.taskWindowScope=scope;
    }
    let window=this.taskWindows.get(key);
    if(!window) {
      window=new TaskReveal();
      if(this.aggregate.entries?.size)Object.assign(window,this.taskPresentations.get(key)??{});
      if(window.offset>0)window.restoreOffset=window.offset;
      window.key=key;window.metrics=new SidebarScrollState();
      window.measurement=this.taskMeasureSequence=(this.taskMeasureSequence??0)+1;
      this.taskWindows.set(key,window);
    }
    if(this.selectedTaskWindow!==window) {
      this.selectedTaskWindow=window;this.taskSelectionEpoch=(this.taskSelectionEpoch??0)+1;
      window.correction=null;window.anchorMarker=null;window.scheduledCorrection=null;
    }
    if(window.restoreOffset){window.correction={from:0,to:window.restoreOffset};delete window.restoreOffset;}
    const zoom=this.renderZoom();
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
    if(this.sampleNativeScroll(window.metrics,window.handle,zoom))window.observe(window.metrics.offset/zoom,window.metrics.viewport/zoom,true);
    window.repositoryCounts=new Map(sections.map(section=>[section.repo,{value:this.aggregate.sectionCount?.(section.repo,this.view)??section.rows.length,loading:Boolean(this.aggregate.loading?.(section.repo) || this.aggregate.mode!=='all' && !this.foldedRepositories?.has(section.repo) && [...(this.aggregate.entries?.values()??[])].some(e=>e.link?.repo===section.repo && !e.pr && !e.missing))}]));
    window.project(sections,this.foldedRepositories,U.control,U.rowGap,`${zoom}:${window.width??0}`,this.aggregateCold());
    const range=window.range(),visible=[];
    for(const item of range.items) {
      let section=visible.at(-1);
      if(section?.repo!==item.repo) {section={repo:item.repo,items:[],rows:[]};visible.push(section);}
      section.items.push(item);if(item.row)section.rows.push(item.row);
    }
    return {...range,sections:visible,window,key};
  }

  taskWindowCurrent(window,scope) {
    return this.shown() && this.aggregate?.currentContext({presentation:true})?.scope===scope
      && this.taskWindows?.get(`${scope}\0${this.view}`)===window;
  }

  taskMeasure(window,scope,which,size,cx,zoom=window.zoom) {
    if(!this.taskWindowCurrent(window,scope) || (which==='content' && window.zoom!==zoom))return;
    // Handles are created after layout, never in render; they retain the same
    // native list's position across appends and same-home refreshes.
    if(!window.handle && base.ScrollHandle) {window.handle=base.ScrollHandle.new();cx.notify();}
    if(which==='viewport')this.pinMotion?.measureBody(size,zoom);
    if(which==='viewport' && window.width!==size.width) {window.width=size.width;cx.notify();}
    if(which==='content')window.metrics.awaitZoom=false;
    window.metrics.measure(which,size,cx);
    this.sampleNativeScroll(window.metrics,window.handle,window.zoom);
    window.observe(window.metrics.offset/window.zoom,window.metrics.viewport/window.zoom,true);
    this.tryTaskReveal(window,cx);
  }

  tryTaskReveal(window,cx,ahead=0,onlyFit=false) {
    const metrics=window.metrics,serial=window.renderSerial??0,expected=window.contentHeight*window.zoom;
    if(window.revealedSerial===serial || !window.more || window.atCap || metrics.viewport<=0 || metrics.content<=0)return false;
    // Do not append repeatedly against the previous batch's native layout.
    if(Math.abs(metrics.content-expected)>2 && !(metrics.content<=metrics.viewport+1&&expected<=metrics.viewport+1))return false;
    if(onlyFit?metrics.content>metrics.viewport+1:metrics.max-metrics.offset>120+ahead)return false;
    if(!window.revealMore())return false;
    window.revealedSerial=serial;cx.notify();return true;
  }

  scheduleTaskLayout(window,scope,cx) {
    const epoch=this.taskSelectionEpoch,key=[window.measurement,window.generation,window.limit,window.metrics.viewport,epoch].join(':');
    if(window.layoutCheck===key)return;window.layoutCheck=key;
    cx.spawn(async cx=>{
      await Promise.resolve();
      if(!this.taskWindowCurrent(window,scope)||this.taskSelectionEpoch!==epoch||window.layoutCheck!==key)return;
      cx.timer?.after(16,view=>{
        if(!this.taskWindowCurrent(window,scope)||this.taskSelectionEpoch!==epoch||window.layoutCheck!==key)return;
        this.sampleNativeScroll(window.metrics,window.handle,window.zoom);
        window.observe(window.metrics.offset/window.zoom,window.metrics.viewport/window.zoom,true);
        window.metrics.update(view);this.tryTaskReveal(window,view,0,true);
      });
    });
  }

  taskViewportMotion(window,scope,event,kind,cx) {
    if(!this.taskWindowCurrent(window,scope))return;
    if(kind==='move')this.pinMotion?.bodyPointer(event);
    const native=this.sampleNativeScroll(window.metrics,window.handle,window.zoom);
    if(!native)window.metrics.viewportMotion(event,kind,cx);else window.metrics.update(cx);
    window.anchorMarker=null;
    window.observe(window.metrics.offset/window.zoom,window.metrics.viewport/window.zoom);
    const ahead=native&&kind==='wheel'?Math.max(0,-(event.delta?.y??0)):0;
    this.tryTaskReveal(window,cx,ahead);
    if(window.metrics.max-window.metrics.offset<=120+ahead)for(const item of window.range().items)if(item.more)this.aggregate.autoAppend?.(item.repo,cx);
  }

  nextTaskChunk(window,scope,cx) {
    if(!this.taskWindowCurrent(window,scope) || !window.canTurn)return;
    window.handle?.release();window.handle=null;window.anchorMarker=null;window.nextChunk();
    window.measurement=this.taskMeasureSequence=(this.taskMeasureSequence??0)+1;
    window.metrics.setMetrics({offset:0,content:window.contentHeight*window.zoom});
    cx.notify();
  }

  applyTaskAnchor(window,scope,cx) {
    if(this.retiredTaskHandles?.length) {
      const retired=this.retiredTaskHandles;this.retiredTaskHandles=[];
      cx.spawn(async()=>{await Promise.resolve();for(const handle of retired)handle.release();});
    }
    const correction=window.correction;
    if(!correction || !window.handle || window.scheduledCorrection===correction)return;
    window.scheduledCorrection=correction;const epoch=this.taskSelectionEpoch;
    cx.spawn(async cx=>{
      await Promise.resolve();
      if(!this.taskWindowCurrent(window,scope) || this.taskSelectionEpoch!==epoch || window.correction!==correction)return;
      window.handle.scroll_to_item(1);
      window.anchorMarker=correction;window.correction=null;
      window.metrics.setMetrics({offset:correction.to*window.zoom,content:window.contentHeight*window.zoom});
      window.metrics.update(cx,true); // scroll_to_item queues layout, never a repaint.
    });
  }

  renderAggregate(cx,t,catchingUp=false) {
    // Dedupe only within this snapshot; unacknowledged probes retry next frame.
    this.pullTextPending = new Set();
    if (this.pullTextScope!==this.context) {this.pullTextRequests=new Map();this.pullTextScope=this.context;}
    const aggregate=this.aggregate,scope=aggregate.context.scope;
    const hasInventory=[...aggregate.entries.values()].some(e=>e.pr),warm=aggregate.hasPresentation??hasInventory;
    const verificationHint='Fleet status is unverified; actions are paused until fresh verification' + (aggregate.context.verification
      ? `\n${aggregate.context.verification.reason} at ${new Date(aggregate.context.verification.at).toISOString()} (generation ${aggregate.context.verification.generation})` : '');
    // Membership is cross-tab: enrollment and updates must retain hidden sections.
    const repositories=aggregate.repositories(this.agentPresentation);
    const sections=this.repositorySections(this.agentPresentation);
    const waiting=Boolean(aggregate.context.stale || aggregate.waiting);
    if(this.repositoryNameSizes){
      const ids=new Set(repositories.map(repo=>`task-repo-name-${scope}-${repo}`));
      for(const id of this.repositoryNameSizes.keys())if(!ids.has(id))this.repositoryNameSizes.delete(id);
    }
    const cold=this.aggregateCold();
    const readNotices=sections.filter(section=>!section.rows.length || !this.foldedRepositories.has(section.repo))
      .map(section=>({id:`task-error-${section.repo}`,text:section.error,repository:section.repo,error:true}));
    if(aggregate.loadingNotice&&!readNotices.some(notice=>notice.text))readNotices.push({id:'git-task-read-error',text:aggregate.loadingNotice,error:true});
    const footer=this.readNoticeFooter(t,readNotices);
    const paging=this.taskSections(sections,scope), taskWindow=paging.window, taskZoom=taskWindow.zoom, taskZoomSequence=taskWindow.zoomSequence??0;
    taskWindow.renderSerial=(taskWindow.renderSerial??0)+1;
    this.applyTaskAnchor(taskWindow,scope,cx);
    this.scheduleTaskLayout(taskWindow,scope,cx);
    const anchor=taskWindow.correction??taskWindow.anchorMarker;
    this.notices ??= new GitNotices();
    const notices=new Map(repositories.map(repo=>[repo,this.notices.sync(cx,{enabled:this.shown() && !aggregate.context.stale,repository:repo})]));
    const setup=repositories.length ? [...notices.values()].includes('setup') : this.notices.sync(cx,{enabled:this.shown() && !aggregate.context.stale,repository:null})==='setup';
    this.enrollmentPicker ??= new EnrollmentPicker({focus:this.enrollmentFocus,current:()=>this.enrollmentPresentation(),displayName:repo=>this.repositoryDisplayName(repo),
      onChoose:repository=>openSettings({section:'plugins',plugin:'git',pluginSection:'repository',pluginSearch:repository})});
    const enrollment=this.enrollmentPicker.render(t,setup?null:this.enrollmentPresentation(this.agentPresentation));
    this.syncChecksFallback(cx,this.agentPresentation);
    const loading=this.panelLoading();
    return v_flex().id('changes').relative().size_full().min_h(0).on_size_change((size,view)=>this.measureNoticePanel(size,view)).rounded(8).overflow_hidden().bg(t.background).border_1().border_color(t.input).text_color(t.foreground).text_size(U.font)
      .child(h_flex().id('changes-header').relative().bg(t.surface).h(U.section).flex_none().pl(4).pr(U.gutter).gap(U.gap).items_center().border_b(1).border_color(t.border)
        .on_hover((hovered,view)=>{this.headerHovered=hovered;view.notify();})
        .child(sidebarTitle(t,'changes','git-title',this))
        .child(headerTools(h_flex()).id('git-actions').bg(t.surface)
          .child(this.refreshTool(t,{id:'git-refresh',icon:'mods/custom-changes/refresh.svg',label:'Refresh',busy:catchingUp,spinning:false,keyboard:true,pointerEnabled:this.headerHovered,
            owner:this,scope:this.context,enabled:true,size:U.insetControl,iconSize:U.tinyIcon,radius:U.insetRadius,color:t.dim,hover:subtleActionFill(t),
            onClick:(_e,view)=>{if(aggregate.context?.scope===scope)this.requestRefresh(view);}}))
          .child(reveal(panelPin(t,{id:'git-pin',enabled:this.headerHovered}),this.headerHovered))
          .child(reveal(headerTool(t,{id:'git-close',icon:'mods/custom-pane/close.svg',label:'Close Git panel',enabled:this.headerHovered,onClick:()=>changePanel({open:false})}),this.headerHovered))))
      .child(h_flex().id('git-views').h(GIT_VIEWS_HEIGHT).flex_none().pl(4).pr(trailingInset()).gap(2).items_center().border_b(1).border_color(t.border)
        .child(this.segment(t,'git-view-open','Open',this.view==='open',view=>this.setView('open',view)))
        .child(this.segment(t,'git-view-closed','Closed',this.view==='closed',view=>this.setView('closed',view)))
        .child(div().flex_1()).child(this.disclosureButton(t,this.agentPresentation)))
      .when(cold,el=>el.child(div().id('git-task-waiting').flex_none().pt(4).px(LIST_INSET)
        .child(this.loadingMessage(t,sections.length?'git-task-loading':'git-task-empty')
          .when(aggregate.context.stale,message=>message.tooltip(verificationHint)))))
      .child(v_flex().id('task-pulls-scroll').relative().flex_1().min_h(0).overflow_hidden()
        .child(v_flex().id(`task-pulls-frame-${scope}-${this.view}-${taskWindow.measurement}`).relative().flex_1().min_h(0).overflow_hidden()
          .on_size_change((size,cx)=>this.taskMeasure(taskWindow,scope,'viewport',size,cx))
          .on_scroll_wheel((event,cx)=>this.taskViewportMotion(taskWindow,scope,event,'wheel',cx))
          .on_mouse_move((event,cx)=>this.taskViewportMotion(taskWindow,scope,event,'move',cx))
          .child(v_flex().id(`task-pulls-list-${scope}-${this.view}${taskWindow.chunk?`-${taskWindow.chunk}`:''}`).flex_1().min_h(0).overflow_y_scrollbar()
            .when(Boolean(taskWindow.handle),el=>el.track_scroll(taskWindow.handle))
            .child(v_flex().id(`task-pulls-content-${taskWindow.measurement}-${taskWindow.zoom}-${taskZoomSequence}`).w_full().flex_none().py(4).px(LIST_INSET)
              .on_size_change((size,cx)=>{if((taskWindow.zoomSequence??0)===taskZoomSequence)this.taskMeasure(taskWindow,scope,'content',size,cx,taskZoom);})
              .on_scroll_wheel(event=>taskWindow.metrics.contentMotion(event,'wheel'))
              .on_mouse_move(event=>taskWindow.metrics.contentMotion(event,'move'))
              .children(paging.sections.map(section => this.renderPart(`repository-section:${section.repo}`,()=>this.repositorySection(t, section, scope,taskWindow))))
              .when(taskWindow.canTurn,el=>el.child(div().id('task-pulls-more').h(28).flex_none().px(8).text_size(U.meta).text_color(t.dim).cursor_pointer().role('button')
                .accessibility_label(taskWindow.more?'Show more task pull requests':'Show first task pull requests again')
                .tooltip(taskWindow.more?'Show the next mounted batch':'Return to the first mounted batch')
                .on_click((_event,cx)=>this.nextTaskChunk(taskWindow,scope,cx)).child('Show more')))
              .when(!sections.length && !aggregate.loadingNotice && !aggregate.deferredUnknown && (!waiting || warm),el=>el.child(this.bodyMessage(t,'git-task-empty',`No ${this.view} pull requests`))))
            .when(Boolean(anchor),el=>el.child(div().id('task-pulls-anchor').absolute().left(0).w(1).h(1)
              .top(anchor.to+(anchor.to>anchor.from?taskWindow.viewport-1:0)))))
          .when(taskWindow.metrics.moreAbove,el=>el.child(topFade(taskWindow.metrics,'task-pulls-list',t.background,{left:LIST_INSET,right:LIST_INSET})))
          .when(taskWindow.metrics.moreBelow,el=>el.child(bottomFade(taskWindow.metrics,'task-pulls-list',t.background,{left:LIST_INSET,right:LIST_INSET})))))
      .when(setup,el=>el.child(this.liveCIInfo(t)))
      .when(Boolean(enrollment),el=>el.child(enrollment))
      .when(Boolean(footer),el=>el.child(footer))
      .when(this.syncLoadingLine(loading && !cold,cx,cold),el=>el.child(this.loadingLine(t,cx).top(U.section)));
  }

  liveCIInfo(t,kind='setup',capturedRepository=null) {
    const text=kind==='repository'?'Add this repo in':'Set up Git in';
    const repository=kind==='repository' ? capturedRepository ?? this.repo?.name ?? null : null;
    const id=capturedRepository ? `git-live-ci-${capturedRepository}` : 'git-live-ci';
    return noticeFooter(t,`${id}-footer`,[noticeCard(t,id,
      h_flex().id(`${id}-title`).flex_1().min_w(0).flex_wrap().items_center().gap_x(3).text_size(U.meta).font_normal().text_color(t.dim)
            .child(div().min_w(0).max_w_full().whitespace_normal().child(text))
            .child(div().id(`${id}-settings`).text_color(t.accent).underline().cursor_pointer().role('button')
              .accessibility_label('Open Git plugin settings').hover(s => s.text_color(t.foreground))
              .on_click((_event, cx) => {
                cx.stop_propagation();
                if (!sidebarPanelEnabled('changes')) return;
                openSettings({section:'plugins',plugin:'git',
                  ...(repository?{pluginSection:'repository',pluginSearch:repository}:{})});
              }).child('Settings'))).accessibility_label(`${text} Settings`)]);
  }

  render(cx) {
    this.pullTextPending = new Set();
    return recoverFrame(this,cx,()=>{
      try {
        // Explicit presentation capture is never asynchronous read authority.
        this.agentPresentation=this.pullMenu?null:this.captureInput();
        const tree=this.renderPart('panel',()=>this.renderPanel(cx,this.agentPresentation));
        if(this.shown()){const probe=this.stageBoxProbe();if(probe)tree.child(probe);}
        return tree;
      } finally {this.agentPresentation=null;}
    });
  }

  // Coalesce background discovery behind current-context lifecycle turns.
  scheduleDiscovery(cx) {
    const turn=this.discoveryTurn={};
    cx.spawn?.(async view=>{
      await Promise.resolve();
      if(this.discoveryTurn!==turn || this.renderClosed)return;
      this.discoveryTurn=null;
      if(!sidebarPanelEnabled('changes') || this.context?.startsWith('tasks:'))return;
      if (this.repo && this.shown() && !this.agentRequest) this.agentLinks?.refresh(view);
    });
  }

  renderPanel(cx,frame) {
    if(this.pullMenu)return this.renderPullMenu(theme());
    const f=frame??this.captureInput();
    const mismatch=this.entryAdapter.observe(f.entryIdentity,this.publishedEntryIdentity,cx);
    if(!sidebarPanelEnabled('changes'))return div();
    if (this.renderPart('coordinator-context',()=>this.syncAggregate(cx,f))) {
      const scope=this.aggregate?.context?.scope;
      if(this.shown()) {
        const context=this.aggregate?.frameContext?this.aggregate.frameContext(this.agentPresentation):this.aggregate?.currentContext?.();
        const members=new Set(context?.scope===scope?(context.tasks??context.links??[]).filter(task=>!task.historical).map(task=>task.terminal):[]);
        this.agentLinks?.refresh?.(cx,address=>{
          const current=this.aggregate?.currentContext?.();
          return Boolean(current && current.scope===scope && (current.tasks??current.links).some(task=>!task.historical && task.terminal===address));
        },{snapshot:this.agentPresentation,select:address=>members.has(address)});
      }
      this.resumeDisclosure(cx);
      return this.renderPart('coordinator',()=>this.renderAggregate(cx,theme(),mismatch));
    }
    const entry=this.entryPresentation(f,mismatch);
    const notice=this.panelNotice==='setup'?'setup':(!entry||entry.context===this.context&&entry.repository?.repo?.name===this.repo?.name)&&f.noticeScope===this.notices?.scope?this.panelNotice:null;
    const t=theme(),busy=entry.busy;
    const cold=entry?entry.cold:this.pullFeedback(undefined,f).cold,loading=(entry?entry.lineActive:this.panelLoading())&&!cold;
    const rootError=entry.rootError;
    const rootRetryable=Boolean(this.rootDeferred||rootError&&rootError!=='Not a git repository');
    return v_flex().id('changes').size_full().min_h(0).on_size_change((size,view)=>this.measureNoticePanel(size,view)).rounded(8).overflow_hidden().bg(t.background).border_1().border_color(t.input).text_color(t.foreground).text_size(U.font)
      .child(h_flex().id('changes-header').relative().bg(t.surface).h(U.section).flex_none().pl(4).pr(U.gutter).gap(U.gap).items_center().border_b(1).border_color(t.border)
        .on_hover((hovered, cx) => { this.headerHovered = hovered; cx.notify(); })
        .child(sidebarTitle(t, 'changes', 'git-title',this))
        .child(div().flex_1())
        .child(headerTools(h_flex()).id('git-actions').bg(t.surface)
          .when(entry?entry.refresh.visible:Boolean(this.root||this.repo?.name||rootRetryable),el=>el.child(this.refreshTool(t,{id:'git-refresh',icon:'mods/custom-changes/refresh.svg',label:'Refresh',busy:entry.catchingUp,spinning:false,keyboard:true,pointerEnabled:this.headerHovered,owner:this,scope:entry?.context??this.context,
            enabled: Boolean(this.root || rootRetryable), size: U.insetControl, iconSize: U.tinyIcon, radius: U.insetRadius, color: t.dim, hover: subtleActionFill(t),
            onClick: (_e, cx) => {
              if (!this.root && !rootRetryable) return;
              this.requestRefresh(cx);
            } })))
          .child(reveal(panelPin(t,{id:'git-pin',enabled:this.headerHovered}),this.headerHovered))
          .child(reveal(headerTool(t, { id: 'git-close', icon: 'mods/custom-pane/close.svg', label: 'Close Git panel', enabled: this.headerHovered, onClick: () => changePanel({open:false}) }),this.headerHovered))))
      .child(v_flex().id('git-panel-body').relative().flex_1().min_h(0)
      .child(h_flex().id('git-views').h(GIT_VIEWS_HEIGHT).flex_none().pl(4).pr(trailingInset()).gap(2).items_center().border_b(1).border_color(t.border)
        .child(this.segment(t, 'git-view-open', 'Open', this.view === 'open', cx => this.setView('open', cx)))
        .child(this.segment(t, 'git-view-closed', 'Closed', this.view === 'closed', cx => this.setView('closed', cx)))
        .child(div().flex_1()).child(this.disclosureButton(t,f)))
      .child(this.renderPulls(t,f,entry,notice))
      .when(this.syncLoadingLine(loading,cx,cold), el => el.child(this.loadingLine(t,cx))));
  }
}

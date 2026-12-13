// Custom: GitHub pull requests for the repository under the focused folder.
import { View, div, svg, PathBuilder } from 'gpui-kit';
import {syncMotionPreference,syncLoadingLine,loadingLine} from './loading-line.js';
import { v_flex, h_flex } from 'gpui-base';
import * as base from 'gpui-base';
import { TaskReveal } from './task-reveal.js';
import { RepositoryDisclosure } from './repository-disclosure.js';
import { RowPresentations } from './row-presentation.js';
import { SidebarScrollState } from './sidebar-scroll.js';
import { topFade, bottomFade } from './scroll-fade.js';
import { U, TRAILING, menuFootprint, trailingInset, panelHeaderTools, PANEL_STRIP, panelStrip, panelOptionsSlot, reveal, subtleActionFill, refreshButton, refreshFeedbackActive, sidebarSectionHeader, sidebarNumericSlot, iconButton } from './ui.js';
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
import { labelColors, stageColor } from './label-colors.js';
import { PinSwap, PIN_SWAP_MS } from './pin-swap.js';
import { panelPin } from './panel-pin.js';
import { openSettings } from './settings-dialog.js';
import { headerTool, contextMenu } from './panel-kit.js';
import * as panelKit from './panel-kit.js';
import { changePanel } from './panel-state.js';
import { sidebarPanelEnabled } from './plugins.js';
import * as pluginRuntime from './plugins.js';
import { sidebarTitle } from './sidebar-title.js';
import { repositoryLabel, MANAGED_STAGES, stageLabels, countArgs, parseCounts, pullError, pullFailure, PR_PAGE_SIZE, gitReads, repositoryRead, repositoryFailure, quietRead, retryRead, readOutage, GITHUB_RETRYING, readPullPage, readTargetPulls, rememberPull, pullLabelSnapshot, projectPullLabels, pendingChecksArgs, parsePendingChecks, refreshPullFacts, pullStateArgs, parsePullStates, pullPayload, pullRetryAfter, ChecksFallback, CHECKS_BATCH_SIZE, stateBatches, needsChecks } from './pulls.js';
import { VIEWS, VIEW_KEY, LOCAL_CONTEXT_TTL, NOTICE_FOOTER_MAX, LIST_INSET, REPOSITORY_LINE_HEIGHT, STAGE_TRAILING_PADDING, TEXT_CACHE_LIMIT, STAGE_CONTROL_OFFSET, find, machinesOf, settingsOf, folderKey, key, ROOT_INTERRUPTED, CONTROLLER_CONTEXT, BASE_CONTEXT } from './view-shared.js';
import * as PullRow from './pull-row-view.js';
import * as StageControls from './stage-controls.js';
import * as PullSelection from './pull-selection.js';
import * as OrdinaryScroll from './ordinary-scroll.js';
import * as OrdinaryList from './ordinary-list-view.js';
import * as RepositoryHeader from './repository-header-view.js';
import * as CoordinatorViewport from './coordinator-viewport.js';
import * as CoordinatorView from './coordinator-view.js';
import * as PanelView from './panel-view.js';
import * as Disclosure from './disclosure-controller.js';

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
    frame.labelFacts=pullLabelSnapshot(exec,frame.providerEpoch);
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
    EnrollmentPicker.bindKeys?.(cx);
    this.enrollmentFocus = cx.focus_handle();
    this.enrollmentTriggerFocus = cx.focus_handle();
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
    this.aggregate ??= new Controller({shown:()=>this.shown(),view:()=>this.view,seed,labelEpoch:()=>this.readEpoch(false),readToken:(repo,sync)=>this.groupReadToken(repo,sync),presentationEpoch:()=>mode==='all'?`${host.shared('custom.git.presentation-generation')??0}:all`:host.shared('custom.git.presentation-generation')??0,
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

  pinNumber(...a){return PullSelection.pinNumber(this,...a);}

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
        const result = (await readTargetPulls(exec,[number],repo.name,{cwd:root,on,labelEpoch:this.readEpoch(false),timeout:30000,current,skipList:this.groupReadToken(repo.name)===null,manual,fresh:Boolean(manual?.fresh)})).get(number);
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
        const value=(await readTargetPulls(exec,[pin],repo.name,{cwd:root,on,labelEpoch:this.readEpoch(false),timeout:30000,current,skipList:true,fresh:repo.fresh})).get(pin);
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
        if(published.accepted)rememberPull(exec,repo.name,published.value,{on,labelEpoch:this.readEpoch(false)});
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
            page=await readPullPage(exec,state,repo.name,after,{cwd:root,on,labelEpoch:this.readEpoch(false),timeout:30000,current,manual:this.manualRead,fresh:Boolean(this.manualRead?.fresh)});
            rows.push(...page.rows);
            if(!page.hasMore || page.cursor===after)break;
            after=page.cursor;
          }
          const seen=new Set();rows=rows.filter(pr=>!seen.has(pr.number) && seen.add(pr.number));
          updates[state]={rows,page};
        }
        const missing=previousRows.filter(pr=>['open','draft'].includes(pr.state) && updates.open && !updates.open.rows.some(row=>row.number===pr.number));
        const transitions=missing.length?await readTargetPulls(exec,missing.map(pr=>pr.number),repo.name,{cwd:root,on,labelEpoch:this.readEpoch(false),timeout:30000,current,manual:this.manualRead,fresh:Boolean(this.manualRead?.fresh)}):new Map();
        for(const value of transitions.values())if(value.error)throw Object.assign(new Error(),value.error);
        const number=this.agentPull ?? location().pullNumber;
        let related=number?transitions.get(number)?.row:null;
        related??=number ? Object.values(updates).flatMap(u=>u.rows).find(pr=>pr.number===number) : null;
        if(number && !related) {
          const value=(await readTargetPulls(exec,[number],repo.name,{cwd:root,on,labelEpoch:this.readEpoch(false),timeout:30000,current,manual:this.manualRead,fresh:Boolean(this.manualRead?.fresh)})).get(number);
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

  contentMotion(...a){return OrdinaryScroll.contentMotion(this,...a);}

  scrollMotionAt(...a){return OrdinaryScroll.scrollMotionAt(this,...a);}

  openUrl(...a){return PanelView.openUrl(this,...a);}
  openPull(...a){return PanelView.openPull(this,...a);}

  showPullMenu(...a){return PanelView.showPullMenu(this,...a);}

  renderPullMenu(...a){return PanelView.renderPullMenu(this,...a);}

  segment(...a){return PanelView.segment(this,...a);}

  groupReadToken(...a){return Disclosure.groupReadToken(this,...a);}

  disclosureToken(...a){return Disclosure.disclosureToken(this,...a);}

  invalidateDisclosure(...a){return Disclosure.invalidateDisclosure(this,...a);}

  resumeDisclosure(...a){return Disclosure.resumeDisclosure(this,...a);}

  syncDisclosure(...a){return Disclosure.syncDisclosure(this,...a);}

  refreshTool(...a){return PanelView.refreshTool(this,...a);}

  optionsKey(...a){return Disclosure.optionsKey(this,...a);}
  disclosureCold(...a){return Disclosure.disclosureCold(this,...a);}

  disclosureButton(...a){return Disclosure.disclosureButton(this,...a);}

  pullIcon(...a){return PullRow.pullIcon(this,...a);}

  beginAgentMotion(...a){return StageControls.beginAgentMotion(this,...a);}

  stageDescriptor(...a){return StageControls.stageDescriptor(this,...a);}

  stageInteraction(...a){return StageControls.stageInteraction(this,...a);}

  renderZoom(...a){return PullRow.renderZoom(this,...a);}

  stageBoxStyle(...a){return StageControls.stageBoxStyle(this,...a);}

  stageBoxWidth(...a){return StageControls.stageBoxWidth(this,...a);}

  stageBoxProbe(...a){return StageControls.stageBoxProbe(this,...a);}

  stageChip(...a){return StageControls.stageChip(this,...a);}

  verdictChip(...a){return StageControls.verdictChip(this,...a);}

  relatedAgentAction(...a){return StageControls.relatedAgentAction(this,...a);}

  taskRing(...a){return PullRow.taskRing(this,...a);}

  taskIcon(...a){return PullRow.taskIcon(this,...a);}

  metaSeparator(...a){return PullRow.metaSeparator(this,...a);}

  labelPill(...a){return PullRow.labelPill(this,...a);}

  pullLine(...a){return PullRow.pullLine(this,...a);}

  // Keep the innermost component if the native VM aborts before JS can catch.
  renderPart(component, build) { return framePart(this,component,build); }

  pullRow(...a){return PullRow.pullRow(this,...a);}

  renderPullRow(...a){return PullRow.renderPullRow(this,...a);}

  swapOverlay(...a){return PullRow.swapOverlay(this,...a);}

  repositoryPresentation(...a){return PullSelection.repositoryPresentation(this,...a);}

  pullSelection(...a){return PullSelection.pullSelection(this,...a);}

  ordinaryScrollState(...a){return OrdinaryScroll.ordinaryScrollState(this,...a);}

  sampleNativeScroll(...a){return OrdinaryScroll.sampleNativeScroll(this,...a);}

  ordinaryHandle(...a){return OrdinaryScroll.ordinaryHandle(this,...a);}

  ordinaryMotion(...a){return OrdinaryScroll.ordinaryMotion(this,...a);}

  measureOrdinaryViewport(...a){return OrdinaryScroll.measureOrdinaryViewport(this,...a);}

  associationError(...a){return PullSelection.associationError(this,...a);}

  associationPending(...a){return PullSelection.associationPending(this,...a);}

  retainsAssociation(...a){return PullSelection.retainsAssociation(this,...a);}

  associationMasked(...a){return PullSelection.associationMasked(this,...a);}

  pullFeedback(...a){return PullSelection.pullFeedback(this,...a);}

  outageNotice(...a){return PullSelection.outageNotice(this,...a);}

  bodyMessage(...a){return OrdinaryList.bodyMessage(this,...a);}

  noticeFooterLimit(...a){return OrdinaryList.noticeFooterLimit(this,...a);}
  measureNoticePanel(...a){return OrdinaryList.measureNoticePanel(this,...a);}
  readNoticeFooter(...a){return OrdinaryList.readNoticeFooter(this,...a);}
  ordinaryReadNotices(...a){return PullSelection.ordinaryReadNotices(this,...a);}
  renderPulls(...a){return OrdinaryList.renderPulls(this,...a);}
  renderPullList(...a){return OrdinaryList.renderPullList(this,...a);}

  syncMotionPreference(cx, f) {
    let platform;try{platform=window()?.platform;}catch{}
    syncMotionPreference(this,cx,{explicit:settingsOf(f).reduced_motion??settingsOf(f).reducedMotion,shown:()=>this.shown(),closed:()=>this.renderClosed,platform,exec});
  }

  loadingMessage(...a){return OrdinaryList.loadingMessage(this,...a);}

  lineContext() {return {scope:()=>JSON.stringify([this.context,this.view,this.readEpoch(),this.aggregate?.presentationGeneration]),shown:()=>this.shown(),closed:()=>this.renderClosed};}
  syncLoadingLine(active,cx,cold=false) {return syncLoadingLine(this,active,cx,{...this.lineContext(),cold});}
  loadingLine(t,cx) {return loadingLine(this,t,cx,{...this.lineContext(),id:'git-loading-track',pulseId:'git-ci-line',label:'Loading Git'});}

  enrollmentPresentation(...a){return CoordinatorView.enrollmentPresentation(this,...a);}

  repositoryScopeCurrent(...a){return RepositoryHeader.repositoryScopeCurrent(this,...a);}

  repositoryDisplayNames(...a){return RepositoryHeader.repositoryDisplayNames(this,...a);}

  repositoryDisplayName(...a){return RepositoryHeader.repositoryDisplayName(this,...a);}
  repositoryDisplayText(...a){return RepositoryHeader.repositoryDisplayText(this,...a);}

  repositoryHeader(...a){return RepositoryHeader.repositoryHeader(this,...a);}

  repositoryNameLabel(...a){return RepositoryHeader.repositoryNameLabel(this,...a);}

  repositoryPageMore(...a){return RepositoryHeader.repositoryPageMore(this,...a);}

  repositorySection(...a){return RepositoryHeader.repositorySection(this,...a);}

  taskSections(...a){return CoordinatorViewport.taskSections(this,...a);}

  taskWindowCurrent(...a){return CoordinatorViewport.taskWindowCurrent(this,...a);}

  taskMeasure(...a){return CoordinatorViewport.taskMeasure(this,...a);}

  tryTaskReveal(...a){return CoordinatorViewport.tryTaskReveal(this,...a);}

  scheduleTaskLayout(...a){return CoordinatorViewport.scheduleTaskLayout(this,...a);}

  taskViewportMotion(...a){return CoordinatorViewport.taskViewportMotion(this,...a);}

  nextTaskChunk(...a){return CoordinatorViewport.nextTaskChunk(this,...a);}

  applyTaskAnchor(...a){return CoordinatorViewport.applyTaskAnchor(this,...a);}

  renderAggregate(...a){return CoordinatorView.renderAggregate(this,...a);}

  ordinaryEnrollmentKey(...a){return CoordinatorView.ordinaryEnrollmentKey(this,...a);}

  liveCIInfo(...a){return CoordinatorView.liveCIInfo(this,...a);}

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

  renderPanel(...a){return PanelView.renderPanel(this,...a);}
}

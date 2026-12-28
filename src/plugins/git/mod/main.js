// Custom: GitHub pull requests for the repository under the focused folder.
import { View, div } from 'gpui-kit';
import { syncMotionPreference, syncLoadingLine, loadingLine, clearLoadingLine } from './loading-line.js';
import * as base from 'gpui-base';
import { RepositoryDisclosure } from './repository-disclosure.js';
import { exec, layout, props, notify, window } from './host.js';
import { location } from './location.js';
import { AgentLinks } from './agent-links.js';
import { PullScope } from './pull-scope.js';
import { RepositoryController } from './repository-controller.js';
import { SelectionController, selectionTarget as qualifySelection } from './selection-controller.js';
import { EntryAdapter } from './entry-adapter.js';
import { PaintedLayout } from './painted-layout.js';
import { framePart, identifyFrame, recoverFrame, retryFrame } from './frame-recovery.js';
import { TaskTurns, servicePanelTasks } from './task-turns.js';
import { GitNotices } from './notices.js';
import * as host from './host.js';
import { EnrollmentPicker } from './enrollment-picker.js';
import { PinSwap } from './pin-swap.js';
import { sidebarPanelEnabled } from './plugins.js';
import * as pluginRuntime from './plugins.js';
import { pullError, gitReads, clearReadWake } from './pulls.js';
import { VIEWS, VIEW_KEY, LOCAL_CONTEXT_TTL, find, settingsOf, key, ROOT_INTERRUPTED, CONTROLLER_CONTEXT, BASE_CONTEXT } from './view-shared.js';
import * as PullRow from './pull-row-view.js';
import * as RelatedAgent from './related-agent.js';
import * as LinkedHover from './linked-hover.js';
import * as PullSelection from './pull-selection.js';
import * as OrdinaryScroll from './ordinary-scroll.js';
import * as OrdinaryList from './ordinary-list-view.js';
import * as RepositoryHeader from './repository-header-view.js';
import * as CoordinatorViewport from './coordinator-viewport.js';
import * as CoordinatorView from './coordinator-view.js';
import * as PanelView from './panel-view.js';
import * as Disclosure from './disclosure-controller.js';
import * as TargetedReads from './targeted-reads.js';
import * as WebhookReads from './webhook-reads.js';
import * as CoordinatorSync from './coordinator-sync.js';
import * as PanelInput from './panel-input.js';
import * as PullDetails from './pull-details-view.js';

export default class Changes extends View {
  constructor(...args){super(...args);this.taskTurns=new TaskTurns();this.entryAdapter=new EntryAdapter(cx=>this.controllerTurn(cx));this.repositoryOwner();this.selectionOwner();this.paintedLayout=new PaintedLayout();}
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
  selectionInput(...a){return PanelInput.selectionInput(this,...a);}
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
      notify:()=>{if(!admission&&this.entryAdapter.started)this.entryAdapter.request(this.controllerContext(base,true));return base.notify?.();},
      spawn:typeof base.spawn==='function'?(handler,...options)=>this.taskTurns.start(base,'spawn',[wrap(handler),...options]):undefined,
      sleep:typeof base.sleep==='function'?ms=>base.sleep(ms):undefined,
      timer:base.timer?{
        after:(ms,handler,...options)=>this.taskTurns.start(base,'after',[ms,timerHandler(handler),...options]),
        every:typeof base.timer.every==='function'?(ms,handler,...options)=>base.timer.every(ms,timerHandler(handler),...options):undefined,
      }:undefined,
    };
  }

  controllerTurn(cx) {
    if(this.renderClosed)return;
    this.repositoryOwner().expireReads(this.controllerContext(cx,true));this.recoverReadTasks();
    const frame=this.captureInput({live:true}),next=this.controllerContext(cx,true);
    this.resumeRefresh(next,false);this.syncMotionPreference(next,frame);this.syncDisclosure(next);
    if(!sidebarPanelEnabled('changes')) {
      this.aggregate?.stop();this.webhooks?.stop();this.notices?.stop();this.enrollmentPicker?.stop();this.selectionOwner().stop();
      this.repositoryOwner().pause();this.resetRepository();this.context=null;
      this.clearRowLink();
    } else if(!this.syncAggregate(next,frame))this.prepareOrdinary(next,frame);
    // Reconcile on every paint; request provider proof only on entry or the
    // existing context pulse. A stable render cannot renew shared fleet demand.
    const entry=frame.entryIdentity,hint=frame.panelShown?JSON.stringify([entry.space,entry.on,frame.providerEpoch,frame.providerRevisions]):null;
    if(hint!==null&&hint!==this.fleetHintSource)this.aggregate?.hintProvider?.(next,entry.space??undefined);
    this.fleetHintSource=hint;
    this.repositoryOwner().commit();this.publishedEntryIdentity=frame.entryIdentity;
    next.notify?.();
    return this.rootRequest?.task;
  }

  prepareOrdinary(...a){return PanelInput.prepareOrdinary(this,...a);}

  captureInput(...a){return PanelInput.captureInput(this,...a);}

  entryPresentation(...a){return PanelInput.entryPresentation(this,...a);}
  get presentation(){return this.entryPresentation();}

  init(_props, cx) {
    const details = props()?.pullDetails;
    if (details) { PullDetails.initDetails(this, details, cx); return; }
    const menu = props()?.pullMenu;
    if (menu) {
      this.pullMenu = menu;
      this.menuHandle = cx.focus_handle();
      this.menuHandle.focus();
      return;
    }
    this.entryAdapter.start();this.enableReadDiagnostics();this.startLinkHover();
    this.taskPulse=cx.timer.every(100,view=>{retryFrame(this,view);servicePanelTasks(this,view);});
    // Focus outlives render; the host forbids allocating handles in renderAggregate.
    EnrollmentPicker.bindKeys?.(cx);
    this.enrollmentFocus = cx.focus_handle();
    this.enrollmentTriggerFocus = cx.focus_handle();
    this.optionsFocus = cx.focus_handle();
    this.optionsTriggerFocus = cx.focus_handle();
    this.headerHovered = false;
    // A stale coordinator paint has no membership authority to prune cached
    // worker associations. PR refresh alone also does not change their routing.
    this.agentLinks = new AgentLinks(frame=>this.shown(frame)&&!(frame&&this.aggregate?.context?.stale),frame=>frame?.providerEpoch??this.readEpoch(false),()=>this.readEpoch());
    let view = null;
    try { view = localStorage.getItem(VIEW_KEY); } catch {}
    this.view = VIEWS.includes(view) ? view : 'open';
    this.foldedRepositories = new RepositoryDisclosure();
    // Old installations may have remembered the retired Changes tab.
    if (view !== this.view) try { localStorage.setItem(VIEW_KEY, this.view); } catch {}
    this.resetRepository();
    this.refresh(cx);this.syncMotionPreference(this.controllerContext(cx));
    this.notices??=new GitNotices();this.panelNotice=this.notices.sync(this.controllerContext(cx),{enabled:this.shown(),repository:null,pending:true});
    this.contextPulse=cx.timer.every(LOCAL_CONTEXT_TTL, cx => {
      if(this.shown()){this.refresh(cx);this.aggregate?.hintProvider?.(cx);}
    });
  }

  enableReadDiagnostics() {gitReads(exec).shareDiagnostics(host.shared,host.setShared);}

  close() {
    clearLoadingLine(this);this.motionTask?.cancel?.();this.paintedLayout.close();
    this.clearRowLink();
    this.renderClosed=true;this.taskPulse?.cancel?.();this.contextPulse?.cancel?.();this.taskTurns.clear();this.agentLinks?.stop?.();this.entryAdapter.close();this.renderAttempt=null;this.failedFrame=null;this.agentPresentation=null;this.selectionOwner().stop();
    this.checksFallback?.stop();this.factOrder?.reset();
    this.enrollmentPicker?.stop();this.aggregate?.stop();this.webhooks?.stop();this.notices?.stop();
    this.repositoryOwner().pause();
    for(const metrics of this.ordinaryScroll?.values()??[])metrics.handle?.release();
    for(const handle of this.retiredOrdinaryHandles??[])handle.release();
    for(const window of this.taskWindows?.values()??[])window.handle?.release();
    for(const handle of this.retiredTaskHandles??[])handle.release();
  }

  readEpoch(includeManual=true, providerEpoch) {let epoch=providerEpoch;if(epoch===undefined)try{epoch=host.shared('custom.git.presentation-generation')??0;}catch{epoch=0;}return includeManual&&this.manualEpoch?`${epoch}:${this.manualEpoch}`:epoch;}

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
    this.rootRetryAuthorized=true;this.manualRead=manual;clearReadWake(this);clearReadWake(this.rootReadWake);this.rootReadWake=null;this.agentLinks?.invalidate?.();
    this.relatedKey=null;clearReadWake(this.relatedRetry);this.relatedRetry=null;this.relatedAbsent=null;this.agentRetry=null;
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

  syncAggregate(...a){return CoordinatorSync.syncAggregate(this,...a);}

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
  shown(frame) {
    if (frame?.panelShown!==undefined) return frame.panelShown;
    if (!(frame?.panelEnabled??sidebarPanelEnabled('changes'))) return false;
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

  loadRelatedPull(...a){return TargetedReads.loadRelatedPull(this,...a);}

  aggregateCold(...a){return CoordinatorSync.aggregateCold(this,...a);}

  repositorySections(...a){return CoordinatorSync.repositorySections(this,...a);}

  fallbackSnapshot(...a){return TargetedReads.fallbackSnapshot(this,...a);}

  syncChecksFallback(...a){return TargetedReads.syncChecksFallback(this,...a);}

  readPendingChecks(...a){return TargetedReads.readPendingChecks(this,...a);}

  syncTaskWebhooks(...a){return WebhookReads.syncTaskWebhooks(this,...a);}

  syncWebhooks(...a){return WebhookReads.syncWebhooks(this,...a);}

  queueWebhook(...a){return WebhookReads.queueWebhook(this,...a);}

  flushWebhook(...a){return WebhookReads.flushWebhook(this,...a);}

  // CI auto-fix delivery is owned by each Core-side monitor, never this panel.

  panelLoading(...a){return CoordinatorSync.panelLoading(this,...a);}

  morePulls(state, cx) { this.loadPulls(state, cx, true, true, true); }

  contentMotion(...a){return OrdinaryScroll.contentMotion(this,...a);}

  scrollMotionAt(...a){return OrdinaryScroll.scrollMotionAt(this,...a);}

  openUrl(...a){return PanelView.openUrl(this,...a);}
  openPull(...a){return PanelView.openPull(this,...a);}
  detailsAuthority(...a){return PanelView.detailsAuthority(this,...a);}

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
  agentScoped(...a){return Disclosure.agentScoped(this,...a);}

  disclosureButton(...a){return Disclosure.disclosureButton(this,...a);}

  pullIcon(...a){return PullRow.pullIcon(this,...a);}

  beginAgentMotion(...a){return RelatedAgent.beginAgentMotion(this,...a);}



  renderZoom(...a){return PullRow.renderZoom(this,...a);}






  relatedAgentAction(...a){return RelatedAgent.relatedAgentAction(this,...a);}

  reviewerAction(...a){return RelatedAgent.reviewerAction(this,...a);}

  linkedAddresses(...a){return LinkedHover.linkedAddresses(this,...a);}

  startLinkHover(...a){return LinkedHover.startLinkHover(this,...a);}

  clearRowLink(...a){return LinkedHover.clearRowLink(this,...a);}

  beginLinkFrame(...a){return LinkedHover.beginLinkFrame(this,...a);}

  endLinkFrame(...a){return LinkedHover.endLinkFrame(this,...a);}

  rowLinkHover(...a){return LinkedHover.rowLinkHover(this,...a);}

  rowLinked(...a){return LinkedHover.rowLinked(this,...a);}

  markLinkRow(...a){return LinkedHover.markLinkRow(this,...a);}

  repositoryLinked(...a){return LinkedHover.repositoryLinked(this,...a);}

  taskRing(...a){return PullRow.taskRing(this,...a);}

  taskIcon(...a){return PullRow.taskIcon(this,...a);}

  metaSeparator(...a){return PullRow.metaSeparator(this,...a);}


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

  lineScope(frame) {return JSON.stringify([this.context,this.view,frame?.epoch??this.readEpoch(),this.aggregate?.presentationGeneration]);}
  lineContext() {return {scope:()=>this.lineScope(),shown:()=>this.shown(),closed:()=>this.renderClosed};}
  syncLoadingLine(active,cx,cold=false,frame) {
    const initial=frame?{scope:this.lineScope(frame),shown:this.shown(frame)}:undefined;
    return syncLoadingLine(this,active,cx,{...this.lineContext(),cold,initial});
  }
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

  frameRecoveryScope(...a){return PanelInput.frameRecoveryScope(this,...a);}

  render(cx) {
    if (this.pd) return PullDetails.renderDetails(this, host.theme());
    return recoverFrame(this,()=>{
      this.pullTextPending = new Set();
      const renderTasks=this.controllerContext(this.taskTurns.context(),true);
      const paint=(topology,pullToken)=>{
        try {
          this.agentPresentation=this.pullMenu?null:this.captureInput({topology,pullToken});
          if(!this.pullMenu){identifyFrame(this,this.frameRecoveryScope(this.agentPresentation));this.beginLinkFrame();PullDetails.publishDetails(this);}
          const tree=this.renderPart('panel',()=>this.renderPanel(renderTasks,this.agentPresentation));
          if(!this.pullMenu)this.endLinkFrame(renderTasks);
          return tree.when(this.taskTurns.waiting.size>0,el=>el.child(div().id(`git-work-${this.taskTurns.revision}`).absolute().w(1).h(1)
            .on_size_change((_size,view)=>this.taskTurns.flush(view))));
        } finally {this.agentPresentation=null;}
      };
      return !this.pullMenu&&pluginRuntime.withPullTopology?pluginRuntime.withPullTopology(paint):paint();
    });
  }

  // Coalesce background discovery behind current-context lifecycle turns.
  scheduleDiscovery(cx) {
    if(this.discoveryTurn)return;
    const turn=this.discoveryTurn={};
    turn.task=cx.spawn?.(async view=>{
      await Promise.resolve();
      if(this.discoveryTurn!==turn || this.renderClosed)return;
      this.discoveryTurn=null;
      if(!sidebarPanelEnabled('changes') || this.context?.startsWith('tasks:'))return;
      if (this.repo && this.shown() && !this.agentRequest) this.agentLinks?.refresh(view);
    });
  }

  renderPanel(...a){return PanelView.renderPanel(this,...a);}
}

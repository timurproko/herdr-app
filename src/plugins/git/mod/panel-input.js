// Frame input capture: one native identity snapshot per render and the
// ordinary entry projection built from it.
import { settings } from './host.js';
import * as host from './host.js';
import { location } from './location.js';
import * as placeModel from './location.js';
import * as agentModel from './agent-links.js';
import { selectionKey as agentKey } from './selection-controller.js';
import { PresentationMemory } from './presentations.js';
import { entryIdentity } from './entry-adapter.js';
import { projectRepositoryEntry } from './entry-projection.js';
import { GitNotices } from './notices.js';
import { sidebarPanelEnabled } from './plugins.js';
import * as pluginRuntime from './plugins.js';
import { VIEWS, LOCAL_CONTEXT_TTL, folderKey, key } from './view-shared.js';

export function selectionInput(self,frame,hints=true) {
  const owner=self.repositoryOwner(),target=self.selectedTarget(frame),repository=owner.repo?.name;
  return {target,context:owner.context,repository,generation:frame?.providerEpoch??self.readEpoch(false),epoch:frame?.epoch??self.readEpoch(),root:owner.root,
    loading:owner.loading,error:owner.error,rootPending:owner.rootPending(),branch:owner.branch,
    labelled:hints&&repository?self.agentLinks?.pullNumber?.(target.terminal,repository,frame):null,
    cached:hints&&repository?self.agentLinks?.cachedAssociation?.(target,repository,frame):null};
}

export function prepareOrdinary(self,cx,frame) {
  self.enrollmentPicker?.stop();
  const mappedRepository=self.agentLinks?.cachedRepository?.(location(frame),frame);
  if(self.repositoryGeneration!==undefined&&self.repositoryGeneration!==self.aggregate?.presentationGeneration
    ||(self.entrySeed||Object.values(self.seedTabs??{}).some(Boolean))&&!self.sourceCurrent(self.entrySource)
    ||key(frame)===self.context&&self.repo&&mappedRepository&&self.repo.name.toLowerCase()!==mappedRepository.toLowerCase()) {
    self.resetRepository();self.context=null;
  }
  if(key(frame)!==self.context||self.entryRefreshing&&!self.entryAttempted&&!self.entryRootReady&&!self.error&&!self.loading&&self.shown())self.refresh(cx,false,frame);
  self.repositoryOwner().retime();
  self.syncAgent(cx,false,frame);self.resumeDisclosure(cx);
  if(self.shown()&&self.pullsDue(self.view))self.loadPulls(self.view,cx,false,false,false,frame);
  self.loadRelatedPull(cx,false,frame);self.settleManualRefresh();self.syncWebhooks(cx);self.scheduleDiscovery(cx);
  if(!self.shown())self.pinMotion?.cancel();
  const noticeContext=self.context;
  self.notices??=new GitNotices();self.panelNotice=self.notices.sync(cx,{enabled:self.shown(),repository:self.repo?.name,pending:Boolean(self.loading||(self.root&&!self.repo&&!self.pullError)),
    isRelevant:repo=>self.shown()&&self.context===noticeContext&&key()===noticeContext&&self.repo?.name?.toLowerCase()===repo});
  self.syncChecksFallback(cx,frame);
}

export function frameRecoveryScope(self,frame) {
  const place=location(frame);
  const context=place.git?.mode==='folder'?null:frame
    ? frame.pullPresentations?.[place.space]
    : place.space?pluginRuntime.pluginPullContext?.(place.space,{presentation:true}):null;
  const taskScope=place.git?.identity?.scope??(context?.kind==='tasks'?[context.provider,context.scope,context.presentationGeneration]:null);
  return {key:JSON.stringify([place.on,place.space,place.tab,place.terminal,taskScope,self.view,frame?.scopeChoice??self.scopeChoice(),frame?.providerEpoch??self.readEpoch(false)]),folder:place.cwd};
}

export function captureInput(self,{live=false,topology,pullToken}={}) {
  const frame=topology?{...topology,pullToken,liveAgents:host.agents?.()??[]}:{...(self.agentLinks?.presentationSnapshot?.()??{})};
  frame.settings=settings();frame.providerEpoch=self.readEpoch(false);frame.epoch=self.readEpoch(true,frame.providerEpoch);
  frame.panelEnabled=sidebarPanelEnabled('changes');frame.panelShown=self.shown?.(frame);frame.scopeChoice=self.scopeChoice?.();
  frame.noticeConfiguration=self.notices?.configuration?.();frame.noticeScope=frame.noticeConfiguration?.scope;
  frame.providerRevisions=pluginRuntime.pluginPullRevisions?.()??null;
  const hint=placeModel.entryLocation?.(frame)??location(frame);
  const parents=new Set([hint.space,self.repositoryOwner().published?.source?.parent,self.aggregate?.context?.parent]);
  for(const saved of self.aggregate?.presentations?.values?.()??[]){parents.add(saved.parent);parents.add(saved.snapshot?.source?.parent);}
  frame.pullPresentations=pluginRuntime.pluginPullPresentations?.([...parents].filter(parent=>typeof parent==='string'),{snapshot:frame});
  const context=frame.pullPresentations?.[hint.space]??self.aggregate?.context;
  const coordinator=frame.pullPresentations?frame.pullPresentations[hint.space]?.kind==='tasks':self.context?.startsWith('tasks:')&&(context?.parent??null)===(hint.space??null);
  const target=live||!coordinator?location(frame):hint;frame.place=target;
  if(frame.all&&frame.list&&frame.groups) {
    const members=coordinator?new Set((context?.liveTasks??context?.tasks??context?.links??[]).filter(task=>!task.historical).map(task=>task.terminal)):null;
    frame.targets??=agentModel.agentTargets?.(frame,members?address=>members.has(address):undefined);
    if(frame.targets)frame.targetMap??=new Map(frame.targets.map(target=>[target.address,target]));
  }
  // Native Task completion can skip JS finally. Observe only its terminal
  // lease state here; the coalesced post-yield turn performs bounded recovery.
  const endedReads=[Boolean(self.loading&&self.rootRequest?.task?.is_done?.()),Boolean(self.pullLoading&&self.pullRequest?.task?.is_done?.())];
  frame.entryIdentity=entryIdentity({...target,cwd:coordinator?null:target.cwd,revision:JSON.stringify([frame.panelShown,frame.panelEnabled,frame.providerEpoch,frame.providerRevisions,Object.entries(frame.pullPresentations??{}).map(([space,context])=>[space,context?.scope,context?.presentationGeneration,context?.stale,context?.loading,context?.verification,context?.linkRevision??context?.links?.map(link=>[link.url,link.terminal,link.task,link.historical,link.space])]),frame.noticeScope,endedReads,target.app,target.pullNumber,target.git,self.selectedTarget(frame).incarnation,
    frame.hosts?.map(m=>[m.name,m.layout]),frame.targets?.map(t=>t.key),
    frame.list?.find(t=>t.address===target.terminal)?.labels?.['crew.pr']])});
  return frame;
}

export function entryPresentation(self,frame=self.captureInput(),catchingUp=true) {
  if(frame.entryProjection?.catchingUp===catchingUp)return frame.entryProjection;
  const owner=self.repositoryOwner(),aggregate=self.aggregate,target=location(frame),scope=folderKey(target);
  const validGeneration=aggregate?.presentationGeneration===undefined||aggregate.presentationGeneration===JSON.stringify([aggregate?.mode==='all'?`${frame.providerEpoch}:all`:frame.providerEpoch,aggregate.providerGeneration??0]);
  const validSource=source=>{
    const context=frame.pullPresentations?.[source?.parent];
    return Boolean(context?.kind==='tasks'&&context.scope===source?.scope&&(context.machine??null)===(source.machine??null)&&(context.presentationGeneration??0)===(source.providerGeneration??0));
  };
  const state=owner.published,sourceValid=validSource(state?.source);
  const seeded=tab=>state?.seedTabs?.[tab]??state?.seed;
  // A fresh page does not depend on an unselected tab's old task seed.
  // Incompatible seed rows must still be excluded from branch/pin fallback.
  const current=validGeneration&&(!seeded(self.view)||sourceValid)?{...state,
    pulls:Object.fromEntries(VIEWS.map(tab=>[tab,!seeded(tab)||sourceValid?state.pulls[tab]:null])),
    committed:Boolean(owner.repositoryPublication.value)}:null;
  const swap=self.pinMotion?.current;
  const carry=Boolean(validGeneration&&current&&swap&&swap.folder===scope&&swap.target===target.terminal&&swap.repo===current.repo?.name);
  const motion=carry&&(swap.snapshot.arrival||current.pulls?.[self.view]===null||current.pulls?.[self.view]?.some(pr=>pr.number===swap.number));
  const handoff=carry?{motion,rows:swap.snapshot.rows,pinned:swap.snapshot.pinned}:null;
  // Same-folder paints already have their repository. Project the
  // remember-before-restore order only when the destination needs a seed.
  let saved=null;
  if(validGeneration&&target.cwd&&current?.context!==scope&&!carry) {
    const name=self.agentLinks?.cachedRepository?.(target,frame)??aggregate?.presentations?.name?.(target.cwd,target.on);
    if(name) {
      const memory=new PresentationMemory();
      for(const [id,value]of aggregate?.presentations??[])memory.set(id,value);
      if(aggregate?.context&&aggregate.published)memory.set(aggregate.context.scope,{scope:aggregate.context.scope,parent:aggregate.context.parent,machine:aggregate.context.machine,
        providerGeneration:aggregate.context.presentationGeneration??0,entries:[...aggregate.entries],published:[...aggregate.published],
        ...(aggregate.mode==='all'?{allScope:true,totals:[...aggregate.pages].map(([repo,p])=>[repo,{open:p.open.count,closed:p.closed.count}])}:{})});
      const published=owner.repositoryPublication.value;
      if(published?.root&&published.repo?.name&&!published.context?.startsWith('tasks:')&&published.generation===aggregate?.presentationGeneration)
        memory.set(JSON.stringify(['repository',published.on??null,published.repo.name.toLowerCase()]),published);
      saved=memory.repository(target.on,name,validSource);
    }
  }
  const repo=(current?.context===scope||carry?current:saved)?.repo?.name;
  const labelled=repo?self.agentLinks?.pullNumber?.(target.terminal,repo,frame):null;
  const cached=repo?self.agentLinks?.cachedAssociation?.(target,repo,frame):null;
  const selected=self.selectedTarget(frame),footer=self.agentAssociations?.get(JSON.stringify([agentKey(selected),repo?.toLowerCase()]));
  const footerFresh=footer&&Date.now()-footer.at<LOCAL_CONTEXT_TTL;
  const selection=self.selectionOwner().published;
  const resolved=selection?.key===agentKey(selected)&&selection.resolved===selection.key&&selection.context===scope
    &&(selection.repository??null)===(repo??null)&&selection.generation===frame.providerEpoch;
  const known=labelled!=null||Boolean(cached)||Boolean(footerFresh)||resolved||!['a1','claude-code'].includes(target.app)&&current?.context===scope&&Boolean(current.root)&&!current.work?.root&&(!current.entryVerify||current.entryRootReady);
  // The qualified owner has already reconciled live evidence. Its accepted
  // null/branch decision is authoritative too; discovery/history are hints
  // only until that selection has a resolved publication.
  const association=resolved?{known:true,number:selection.number,branch:selection.branch,error:self.associationError(frame)}
    :{known,number:labelled??cached?.number??(footerFresh?footer.number:null),branch:cached?.branch??(current?.context===scope?current.branch:null),
      error:self.associationError(frame)};
  return frame.entryProjection=projectRepositoryEntry({target,view:self.view,current,context:validGeneration&&current?current.context:null,saved,association,previous:self.pullPresentation,related:current?.target?.pull,handoff,absentScope:current?.target?.absent,catchingUp,online:!target.on||Boolean(frame.hosts?.some(machine=>machine.name===target.on&&machine.layout==='ready')),
    folded:Boolean(repo&&self.foldedRepositories?.has(repo))});
}

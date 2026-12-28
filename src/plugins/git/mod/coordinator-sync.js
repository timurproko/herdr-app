// Coordinator owner reconciliation and loading/cold projections.
import * as tasks from './aggregate.js';
import { CoordinatorPages } from './coordinator-pages.js';
import * as host from './host.js';

export function syncAggregate(self,cx,snapshot) {
  const mode=self.scopeChoice();let seed;
  if(self.aggregate && (self.aggregate.mode??'tasks')!==mode) {
    const previous=self.aggregate;
    // Repository-wide totals outlive a round trip through task scope, so a
    // folded repository keeps its header without being bootstrapped again.
    if(previous.mode==='all'&&previous.context)self.allTotals={context:previous.context,totals:[...previous.pages].map(([repo,p])=>[repo,{open:p.open.count,closed:p.closed.count}])};
    const totals=self.allTotals&&self.allTotals.context.scope===previous.context?.scope&&(self.allTotals.context.machine??null)===(previous.context?.machine??null)
      &&(self.allTotals.context.presentationGeneration??0)===(previous.context?.presentationGeneration??0)?self.allTotals.totals:[];
    if(mode==='all' && previous.context && !previous.context.stale && previous.hasPresentation)seed={context:previous.context,totals,
      initialized:[...new Set([...previous.entries.values()].filter(entry=>entry.pr||entry.missing).map(entry=>entry.link.repo))],
      entries:[...(previous.presentationEntries?.()??[])].filter(([,entry])=>entry.pr&&previous.eligible(entry))};
    previous.stop();self.aggregate=null;self.gitOptions=null;
  }
  const Controller=mode==='all'?CoordinatorPages:tasks.AggregatePulls;
  self.aggregate ??= new Controller({shown:frame=>self.shown(frame),view:()=>self.view,seed,readToken:(repo,sync)=>self.groupReadToken(repo,sync),presentationEpoch:frame=>{
    const epoch=frame?.providerEpoch??host.shared('custom.git.presentation-generation')??0;return mode==='all'?`${epoch}:all`:epoch;
  },
    presentationAlive:saved=>!saved.parent || Boolean(saved.machine && host.machines().some(machine=>machine.name===saved.machine && machine.layout!=='ready'))
      || host.spaces().some(space=>space.id===saved.parent && (space.machine??null)===(saved.machine??null))});
  if(!self.aggregate.sync(cx,snapshot)) return false;
  self.aggregate.syncLoading?.(cx,snapshot);
  const scope=`tasks:${self.aggregate.context.scope}`;
  if(self.context!==scope || self.aggregateGeneration!==self.aggregate.presentationGeneration) {
    self.rememberRepository();
    self.resetRepository();self.context=scope;self.aggregateGeneration=self.aggregate.presentationGeneration;self.commitRepository();
  }
  self.syncTaskWebhooks(cx,snapshot);
  const aggregate=self.aggregate,context=aggregate.context;
  if(self.shown(snapshot) && !context.stale) {
    const members=new Set((context.tasks??context.links).filter(task=>!task.historical).map(task=>task.terminal));
    const admit=address=>{
      const current=self.aggregate===aggregate && aggregate.currentContext();
      return current?.scope===context.scope && (current.tasks??current.links).some(task=>!task.historical&&task.terminal===address);
    };
    self.agentLinks?.refresh?.(cx,admit,{snapshot,select:address=>members.has(address)});
  }
  self.resumeDisclosure(cx);
  return true;
}

// A paint never calls sync. Match its passive identity to already published
// data, or display the exact saved scope while a fresh controller turn runs.
export function coordinatorFrame(self,frame) {
  const owner=self.aggregate,context=tasks.displayPullContext?.(frame,owner?.context,true);
  if(!context)return null;
  const mode=frame.mode, generation=JSON.stringify([mode==='all'?`${frame.providerEpoch}:all`:frame.providerEpoch,context.presentationGeneration??0]);
  const compatible=owner?.presentationGeneration===generation;
  if(compatible && owner.context?.scope===context.scope)return {context,aggregate:owner};
  const saved=compatible?owner.presentations.get(context.scope):null;
  const view=self.view,entries=new Map(saved?.published??[]);
  const totals=new Map(saved?.totals??[]);
  const stateMatches=pr=>pr && (view==='open'?['open','draft']:['closed','merged']).includes(pr.state);
  const rows=[...entries.values()].flatMap(entry=>stateMatches(entry.pr)?[entry.pr]:[]);
  const foldedHeaders=new Set();let ready=Boolean(saved?.published);
  if(saved?.allScope) {
    // Another tab's publication cannot establish absence here. Keep positive
    // count-only folds without treating them as rows or reopening their read.
    for(const [repo,record]of saved.pages) {
      const page=record[view];
      if(record.initialized && page.keys===null && page.count>0 && self.foldedRepositories.has(repo))foldedHeaders.add(repo);
    }
    ready=rows.length>0 || foldedHeaders.size>0 || (ready && saved.pages.every(([,record])=>record[view].count===0));
  }
  const aggregate={mode,context,presentationGeneration:generation,entries,hasPresentation:ready,waiting:true,
    repositories:()=>tasks.repositorySpaceOrder([...new Set([...rows.map(pr=>pr.repo),...foldedHeaders])].sort(),context,entries.values(),frame.groups??[]),
    presentationRows:()=>rows,foldedHeader:repo=>foldedHeaders.has(repo),readNotice:()=>null,
    sectionCount:(repo,state)=>totals.get(repo)?.[state]??rows.filter(pr=>pr.repo===repo).length};
  return {context,aggregate,transition:true};
}

export function aggregateCold(self,aggregate=self.agentPresentation?.coordinator?.aggregate??self.aggregate) {
  const warm=aggregate.hasPresentation??[...(aggregate.entries?.values()??[])].some(e=>e.pr);
  return !aggregate.loadingNotice && !warm && Boolean((self.agentPresentation?.coordinator?.context??aggregate.context).stale || aggregate.waiting);
}

export function repositorySections(self,snapshot) {
  const aggregate=snapshot?.coordinator?.aggregate??self.aggregate,groups=new Map((snapshot?.repositoryOrder??aggregate.repositories(snapshot)).map(repo=>[repo,{repo,rows:[],error:aggregate.readNotice(repo,self.view),more:Boolean(aggregate.pageTail?.(repo,self.view)),foldedOnly:Boolean(aggregate.foldedHeader?.(repo,self.view))}]));
  for(const row of (aggregate.presentationRows?.(self.view)??aggregate.rows(self.view)))groups.get(row.repo)?.rows.push(row);
  return [...groups.values()].filter(section=>section.rows.length || section.error || section.foldedOnly);
}

// Pure projection of work, not pending CI, totals or retry history. Native
// motion owns every frame; removing the track stops the animation.
export function panelLoading(self,snapshot) {
  if (!self.shown(snapshot)) return false;
  if (self.context?.startsWith('tasks:')) {
    const aggregate=self.aggregate;
    return Boolean(aggregate?.busy || aggregate?.context?.loading
      || !aggregate?.context?.stale && aggregate?.updating);
  }
  return Boolean(self.loading || self.pullLoading || self.relatedRequest || self.fallbackRequest);
}

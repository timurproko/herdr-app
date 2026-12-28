// Coordinator owner reconciliation and loading/cold projections.
import { AggregatePulls } from './aggregate.js';
import { CoordinatorPages } from './coordinator-pages.js';
import * as host from './host.js';

export function syncAggregate(self,cx,snapshot) {
  const mode=snapshot?.scopeChoice??self.scopeChoice();let seed;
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
  const Controller=mode==='all'?CoordinatorPages:AggregatePulls;
  self.aggregate ??= new Controller({shown:frame=>self.shown(frame),view:()=>self.view,seed,readToken:(repo,sync)=>self.groupReadToken(repo,sync),presentationEpoch:frame=>{
    const epoch=frame?.providerEpoch??host.shared('custom.git.presentation-generation')??0;return mode==='all'?`${epoch}:all`:epoch;
  },
    presentationAlive:(saved,frame)=>!saved.parent || Boolean(saved.machine && (frame?.hosts??host.machines()).some(machine=>machine.name===saved.machine && machine.layout!=='ready'))
      || (frame?.groups??host.spaces()).some(space=>space.id===saved.parent && (space.machine??null)===(saved.machine??null))});
  if(!self.aggregate.sync(cx,snapshot)) return false;
  self.aggregate.syncLoading?.(cx,snapshot);
  const scope=`tasks:${self.aggregate.context.scope}`;
  if(self.context!==scope || self.aggregateGeneration!==self.aggregate.presentationGeneration) {
    self.rememberRepository();
    self.resetRepository();self.context=scope;self.aggregateGeneration=self.aggregate.presentationGeneration;self.commitRepository();
  }
  self.syncTaskWebhooks(cx,snapshot);
  return true;
}

export function aggregateCold(self) {
  const aggregate=self.aggregate;
  const warm=aggregate.hasPresentation??[...(aggregate.entries?.values()??[])].some(e=>e.pr);
  return !aggregate.loadingNotice && !warm && Boolean(aggregate.context.stale || aggregate.waiting);
}

export function repositorySections(self,snapshot) {
  const aggregate=self.aggregate,groups=new Map(),view=self.view;
  for(const row of (aggregate.presentationRows?.(view)??aggregate.rows(view))) {
    const rows=groups.get(row.repo)??[];rows.push(row);groups.set(row.repo,rows);
  }
  const candidates=aggregate.noticeCandidates?.(view);
  const failures=candidates&&new Set(aggregate.noticeRepositories(view,candidates));
  const sections=[];
  for(const repo of snapshot?.repositoryOrder??aggregate.repositories(snapshot)) {
    const rows=groups.get(repo),foldedOnly=Boolean(aggregate.foldedHeader?.(repo,view));
    const error=rows?.length||foldedOnly||!failures||failures.has(repo)?aggregate.readNotice(repo,view,candidates):null;
    if(rows?.length||error||foldedOnly)sections.push({repo,rows:rows??[],error,more:Boolean(aggregate.pageTail?.(repo,view)),foldedOnly});
  }
  return sections;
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

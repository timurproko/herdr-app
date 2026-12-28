// Git side of the linked hover (shared record in link-hover.js). Hovering a
// pull request row publishes the live agents AgentLinks ties to it; an agent
// hovered in the Agents panel tints the rows, or the folded repository header,
// tied to it. Matching uses only AgentLinks and the verified coordinator
// context: no reads start, nothing scrolls or expands.
import { readLinkHover, writeLinkHover, clearLinkHover, linkHoverToken, LINK_HOVER_REFRESH } from './link-hover.js';

const rowKey = pr => pr.key ?? `#${pr.number}`;

// The live agents tied to one row. Coordinator rows admit only this home's
// current task members; their task terminal counts when it is live.
export function linkedAddresses(self,pr,rowContext,snapshot) {
  const links=self.agentLinks;if(!links || !pr)return [];
  if(pr.key) {
    const aggregate=self.aggregate,context=aggregate?.frameContext?.(snapshot);
    if(!context || context.scope!==aggregate.context?.scope)return [];
    const members=new Set((context.liveTasks??context.tasks??context.links??[]).filter(t=>!t.historical && typeof t.terminal==='string' && t.terminal).map(t=>t.terminal));
    const found=new Set(links.linkedAgents(pr,pr.repo,snapshot,address=>members.has(address)));
    const target=aggregate.target(pr,snapshot);
    if(target?.terminal && members.has(target.terminal) && (snapshot&&links.targetsAt
      ? links.targetsAt(target.terminal,snapshot).length : links.liveTarget?.(target.terminal)))found.add(target.terminal);
    return [...found].sort();
  }
  const repo=rowContext?.repository?.repo?.name??self.repo?.name;
  return links.linkedAgents(pr,repo,snapshot);
}

const token = self => self.linkHoverToken ??= linkHoverToken('git');

function publish(self,addresses,cx) {
  const key=JSON.stringify(addresses),now=Date.now();
  if(self.linkWritten?.key===key && now-self.linkWritten.at<LINK_HOVER_REFRESH)return;
  self.linkWritten={key,at:now};
  // Never write shared state while building the tree.
  const write=()=>{if(self.hoveredLink)writeLinkHover(token(self),{source:'git',addresses});};
  if(self.agentPresentation && cx?.timer?.after)cx.timer.after(0,write);else write();
}

export function clearRowLink(self) {
  const had=Boolean(self.hoveredLink||self.linkWritten);
  self.hoveredLink=null;self.linkWritten=null;
  if(had)clearLinkHover({token:token(self)});
}

// Pointer enter and leave on a pull request row; moves write nothing.
export function rowLinkHover(self,pr,rowContext,hovered,cx) {
  const id=rowKey(pr);
  if(!hovered) {if(self.hoveredLink?.id===id)clearRowLink(self);return;}
  if(!self.shown())return;
  self.hoveredLink={id,pr,rowContext};
  publish(self,linkedAddresses(self,pr,rowContext,self.agentLinks?.presentationSnapshot?.()),cx);
}

// Once per frame, before the panel is built: the agent hovered in Agents.
export function beginLinkFrame(self) {
  self.linkAgent=self.shown(self.agentPresentation)?readLinkHover('git')?.address??null:null;
  self.linkRows=new Map();self.linkSeen=false;
}

// After the panel is built: a hovered row that is no longer shown, or a hidden
// panel, clears the record; a still-hovered row republishes a changed set.
export function endLinkFrame(self,cx) {
  const hovered=self.hoveredLink;
  if(!hovered)return;
  if(!self.shown(self.agentPresentation) || !self.linkSeen) {clearRowLink(self);return;}
  publish(self,linkedAddresses(self,hovered.pr,hovered.rowContext,self.agentPresentation),cx);
}

// Whether a rendered row is tied to the agent hovered in Agents.
export function rowLinked(self,pr,rowContext) {
  const address=self.linkAgent;if(!address)return false;
  const id=rowKey(pr);self.linkRows??=new Map();
  if(!self.linkRows.has(id))self.linkRows.set(id,linkedAddresses(self,pr,rowContext,self.agentPresentation).includes(address));
  return self.linkRows.get(id);
}

// A hovered row that this frame still renders keeps its record.
export function markLinkRow(self,pr) {if(self.hoveredLink?.id===rowKey(pr))self.linkSeen=true;}

// Whether a folded repository holds a row tied to the hovered agent.
// Ordinary sections pass their rows; coordinator sections use the aggregate's.
export function repositoryLinked(self,repo,rows) {
  if(!self.linkAgent || !self.foldedRepositories?.has(repo))return false;
  const name=repo.toLowerCase();
  const scoped=Array.isArray(rows)?rows:self.aggregate?.presentationRows?.(self.view)?.filter(row=>row.repo?.toLowerCase()===name)??[];
  return scoped.some(row=>rowLinked(self,row,row.key?null:{repository:{repo:{name:repo}}}));
}

// A fresh mod copy cannot be hovering; a closed one must not leave a record.
export function startLinkHover(self) {clearLinkHover({source:'git'});self.hoveredLink=null;self.linkWritten=null;}

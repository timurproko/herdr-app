// Guarded actions that focus an agent tied to a pull request row: the row
// menu's related agent (build owner) and reviewer. Targets re-resolve live.
import { run } from './host.js';
import { location } from './location.js';
import { folderKey, key } from './view-shared.js';

export function beginAgentMotion(self,pr,press,agent,cx,controlOffset=6) {
  if(!agent?.address || press?.number!==pr.number || Date.now()-press.at>=2000)return false;
  let clicked=pr,snapshot=self.pullPresentation;
  if(pr.key) {
    const window=self.selectedTaskWindow;if(!window || !agent.cwd)return false;
    const items=window.range().items;if(!items.some(item=>item.key===pr.key))return false;
    let top=4-window.offset;
    const backdrop=items.map(item=>{
      const value={...item,top,count:window.repositoryCounts?.get(item.repo)?.value};top+=item.height+item.gap;return value;
    });
    clicked={...pr,key:undefined,repo:undefined};
    snapshot={context:self.context,state:self.view,rows:[clicked],pinned:null,arrival:true,originKey:pr.key,backdrop};
  }
  const repo=pr.repo??self.repo?.name;
  if(!self.pinMotion?.start(snapshot,clicked,press,{source:location().terminal,target:agent.address,folder:folderKey(agent),repo,controlOffset,pinTop:4},cx))return false;
  if(pr.key) {
    // Only presentation is carried from the verified task PR. The destination
    // still reads its own repository inventory/counts and resolves selection.
    self.repo={name:repo,owner:repo.split('/')[0],url:`https://github.com/${repo}`};
    self.relatedPull=clicked;self.commitRepository();
  }
  cx.notify();return true;
}

export function relatedAgentAction(self,pr,rowContext,press=null) {
  if(!['open','draft'].includes(pr.state))return null;
  const context=rowContext?.context??self.context,view=self.view;
  if(pr.key) {
    const target=self.aggregate?.target(pr,self.agentPresentation),scope=self.aggregate?.context?.scope;
    return target?cx=>{
      if(self.context!==context || self.view!==view)return;
      const latest=self.aggregate?.entries?.get(pr.key)?.pr;
      if(latest && !['open','draft'].includes(latest.state))return;
      self.aggregate.focus(pr,target,scope,undefined,current=>self.beginAgentMotion(pr,press,self.agentLinks?.liveTarget?.(current.terminal),cx,0));
    }:null;
  }
  const frame=rowContext?.frame??self.agentPresentation,repo=rowContext?.repository?.repo?.name??self.repo?.name;
  const agent=self.agentLinks?.related(pr,repo,location(frame).terminal,null,undefined,frame);
  if(!agent)return null;
  return cx=>{
    if(self.context!==context || key()!==context || self.repo?.name!==repo || self.view!==view)return;
    const latest=[...(self.pulls.open??[]),...(self.pulls.closed??[]),self.relatedPull].find(row=>row?.number===pr.number);
    if(latest && !['open','draft'].includes(latest.state))return;
    const current=self.agentLinks.related(pr,repo,location().terminal);
    if(current?.key!==agent.key)return;
    self.beginAgentMotion(pr,press,current,cx,0);
    run('agent.focus',{terminal:current.address});
  };
}

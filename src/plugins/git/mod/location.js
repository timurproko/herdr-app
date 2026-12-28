// Resolve Git against the selected tab's live directory, never its launch folder.
import { focused, panes, spaces, terminals } from './host.js';
import { paneDirectory } from './directory.js';

import { panelSource } from './panel-state.js';
import { registerPanelSource, registerPanelPullContext, namedPullNumber } from './panel-context.js';
import { pluginPullContext } from './plugins.js';
registerPanelPullContext(space => pluginPullContext(space,{presentation:true}));
export { namedPullNumber } from './panel-context.js';

// A frame may reuse pure selection/directory facts, never read or action
// authority. A held source takes precedence over an unheld frame projection;
// pin events and non-render callers omit the snapshot and resolve live state.
export function location(snapshot,{spaceOnly=false}={}) {
  const held = frameSource(snapshot);
  if(held)return held;
  if(snapshot?.place)return snapshot.place;
  // The yielded provider hint needs only the newly selected space, not the
  // selected pane/terminal/branch or an agent's working-directory report.
  return spaceOnly?{space:(snapshot?.groups??spaces()).find(s=>s.active)?.id}:liveLocation(snapshot);
}
registerPanelSource('changes', liveLocation);
// Coordinator entry needs selected native identity, not the directories of its
// owner/unrelated panes. This projection never grants read or action authority.
export function entryLocation(snapshot) {return frameSource(snapshot)??liveLocation(snapshot,false,false);}
function frameSource(snapshot) {
  if(snapshot&&Object.hasOwn(snapshot,'heldSource'))return snapshot.heldSource;
  const held=panelSource();if(snapshot)snapshot.heldSource=held;
  return held;
}
function liveLocation(snapshot,directory=true,cache=true) {
  if(cache&&snapshot?.place)return snapshot.place;
  const f=snapshot&&Object.hasOwn(snapshot,'focus')?snapshot.focus:focused();
  if(snapshot)snapshot.focus=f;
  const space = (snapshot?.groups??spaces()).find(s => s.active), all = snapshot?.all??panes();
  const selectedTab = space?.tabs?.find(t => t.active), tab = selectedTab?.id;
  const mine = all.filter(p => p.tab === tab);
  const matchingFocus = f && (!f.space || f.space === space?.id) && (!f.tab || f.tab === tab);
  let pane;
  if (matchingFocus) {
    const terminal = f.shown ?? f.terminal;
    pane = terminal ? all.find(p => p.terminal === terminal) ?? {terminal, cwd:f.cwd}
      : mine.find(p => p.pane === f.pane);
  }
  pane ??= mine.find(p => p.focused) ?? mine[0];
  const terminal = pane?.mod ? null : pane?.terminal ?? null;
  const on = terminal ? (terminal.includes('/') ? terminal.split('/')[0] : null) : space?.machine ?? null;
  const list = snapshot?.list??terminals();
  const cwd=directory?paneDirectory(pane,list,matchingFocus?f:null,{name:false}).cwd:null;
  const app = pane?.app ?? list.find(t => t.address === terminal)?.report?.app ?? null;
  // Agents can switch worktrees internally while their parent shell stays on develop.
  // An explicitly PR-named tab is a stronger link than that shell's branch.
  // Never interpret Herdr's automatic positional tab names as PR numbers, or
  // inherit the underlying tab's link when showing a different/peek terminal.
  const pullNumber = terminal && pane?.tab === tab ? namedPullNumber(selectedTab) : null;
  const place={cwd, on, terminal, space:space?.id, tab, pullNumber, app};
  if(snapshot&&cache)snapshot.place=place;
  return place;
}

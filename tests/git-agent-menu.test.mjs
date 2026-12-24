import assert from 'node:assert/strict';
import {rowHarness,find,nodes,t} from './support/git-row.mjs';
const tick=async()=>{for(let i=0;i<30;i++)await Promise.resolve();};
let receive,overlay,menu,live=true;
const h=await rowHarness({host:{
 nextCommand:()=>new Promise(resolve=>{receive=resolve;}),openOverlay:value=>{overlay=value;},
},modules:{'panel-kit.js':{headerTool(){},contextMenu:(_theme,options)=>{menu=options;return options;}}}}),p=h.panel;
const agent={key:'worker',address:'worker',cwd:'/repo',on:null};
p.agentLinks={related:()=>live?agent:null};
const pr=h.facts.pullRow({number:128,state:'OPEN',title:'Unlabelled worker PR',url:'https://github.com/owner/repo/pull/128',labels:[]});
p.pulls.open=[pr];
const row=p.pullRow(t,pr);
assert.equal(find(row,'pr-stage-128'),undefined);assert.equal(find(row,'pr-agent-128'),undefined);assert.equal(find(row,'pr-agent-slot-128'),undefined);
assert.equal(nodes(row).some(node=>node.attrs.asset?.[0]==='icons/agent.svg'),false);
row.mouse.right({},h.cx);await tick();
assert.equal(overlay.props.pullMenu.agent,true);
p.pullMenu=overlay.props.pullMenu;p.renderPullMenu(t);
assert.deepEqual(Array.from(menu.items,item=>item.label),['Open...','Open related agent','Copy path']);
assert.equal(menu.items[1].icon,undefined,'The related-agent menu item is text-only');
menu.onChoose(menu.items[1],h.cx);assert.equal(h.focus.at(-1)[0],'custom-changes.open-related-agent');
receive('open-related-agent');await tick();assert.equal(h.focus.at(-1)[0],'agent.focus');assert.equal(h.focus.at(-1)[1].terminal,'worker');
const count=h.focus.length;
p.showPullMenu(pr,h.cx);live=false;receive('open-related-agent');await tick();assert.equal(h.focus.length,count,'A captured menu cannot substitute or focus an ended target');
p.showPullMenu(pr,h.cx);assert.equal(overlay.props.pullMenu.agent,false);p.pullMenu=overlay.props.pullMenu;p.renderPullMenu(t);assert.equal(menu.items.length,2);
live=true;p.showPullMenu({...pr,state:'closed'},h.cx);assert.equal(overlay.props.pullMenu.agent,false,'Closed PR menu has no live-agent action');
let opened;p.openPull=value=>{opened=value;};row.attrs.on_click[0]();assert.equal(opened,pr,'Ordinary row click still opens GitHub');
assert.equal(p.pullRow(t,pr,true).mouse?.right,undefined,'Motion ghosts have no menu handler');
// Builder and reviewer on one PR: each menu item reaches its own agent, a
// reviewer is never offered as the related (build) agent, and an ended reviewer
// drops the item and refuses its captured action.
{
  const builder={key:'builder',address:'builder',availability:'live'},reviewer={key:'reviewer',address:'reviewer',availability:'live'};
  let reviewerLive=true;
  p.agentLinks={
    related:(_pr,_repo,_preferred,role)=>role==='review'?(reviewerLive?reviewer:{...reviewer,availability:'ended'}):reviewer,
    roleMatches:(_pr,_repo,_preferred,role)=>role==='build'?[builder]:[reviewerLive?reviewer:{...reviewer,availability:'ended'}],
  };
  p.showPullMenu(pr,h.cx,{position:{x:1,y:1},bounds:{x:0,y:0,width:10,height:10}});
  assert.equal(overlay.props.pullMenu.agent,true);assert.equal(overlay.props.pullMenu.reviewer,true);
  p.pullMenu=overlay.props.pullMenu;p.renderPullMenu(t);
  assert.deepEqual(Array.from(menu.items,item=>item.label),['Open...','Open related agent','Open reviewer','Copy path']);
  assert.equal(menu.items[2].icon,undefined,'The reviewer menu item is text-only');
  menu.onChoose(menu.items[2],h.cx);assert.equal(h.focus.at(-1)[0],'custom-changes.open-reviewer');
  receive('open-reviewer');await tick();assert.equal(h.focus.at(-1)[0],'agent.focus');assert.equal(h.focus.at(-1)[1].terminal,'reviewer');
  p.showPullMenu(pr,h.cx);receive('open-related-agent');await tick();assert.equal(h.focus.at(-1)[1].terminal,'builder','Open related agent reaches the builder, not the reviewer');
  const focused=h.focus.length;
  p.showPullMenu(pr,h.cx);reviewerLive=false;receive('open-reviewer');await tick();assert.equal(h.focus.length,focused,'An ended reviewer cannot be focused from a captured menu');
  p.showPullMenu(pr,h.cx);assert.equal(overlay.props.pullMenu.reviewer,false,'No reviewer item without a live reviewer');
  p.agentLinks={related:(_pr,_repo,_preferred,role)=>role==='review'?null:reviewer,roleMatches:(_pr,_repo,_preferred,role)=>role==='review'?[reviewer]:[]};
  p.showPullMenu(pr,h.cx);assert.equal(overlay.props.pullMenu.agent,false,'A reviewer alone is not offered as the related agent');
  reviewerLive=true;p.showPullMenu({...pr,state:'closed'},h.cx);assert.equal(overlay.props.pullMenu.reviewer,false,'Closed PR menu has no reviewer action');
}
console.log('PASS real PR menu dispatch, Open reviewer,, text-only agent action, no-label/no-icon row, immediate focus, stale target refusal and unchanged PR opening');

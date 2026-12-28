// Real Agents renderer + shared status/slot helpers; no native host or sessions.
import assert from 'node:assert/strict';
import {loadMod} from '../tools/plugin-harness.mjs';
import {GroupDisclosure} from '../src/shared/group-disclosure.js';
import {Popover} from './support/choice-menu.mjs';
import {element,svg,nodes,find,t as fixtureTheme,rowGeometry} from './support/git-row.mjs';
const t={...fixtureTheme,done:'#44bb66',working:'#5599ff'};
let list=[],terminals=[],sort='grouped',sidebarWidth=268,appZoom=1,font='Geist';
const fail=()=>{throw Error('Geometry rendering must not perform host actions');};
const {Main}=await loadMod({mod:'custom-agents',
  host:{agents:()=>list,terminals:()=>terminals,panes:()=>[],focused:()=>null,
    spaces:()=>[],theme:()=>t,settings:()=>({zoom:appZoom,ui_font_family:font}),shared:key=>key==='agents.sort'?sort:null,
    setShared:fail,setAgentOrder(){},run:fail,openOverlay:fail,closeOverlay:fail,
    props:()=>({}),window:()=>({platform:'windows'}),layout:()=>({id:'sidebar',size:{px:sidebarWidth}})},
  modules:{'main.js':'src/features/agents/main.js','ui.js':'src/ui/ui.js',
    'gpui-kit':{View:class{},div:element,image:element,svg},
    'gpui-base':{h_flex:()=>element().flex(),v_flex:()=>element().flex().flex_col(),Popover,Input:{}},
    'program-icon.js':{programIcon:()=>element().size(16).flex_none()},
    'directory.js':{paneDirectory:()=>({})},'plugins.js':{pluginWorkspaceLinks:()=>[],pluginMenuItems:()=>[]},
    'sidebar-scroll.js':'src/ui/sidebar-scroll.js'},
  entry:'export {default as Main} from "./main.js";'});
const panel=new Main(),cx={notify:fail};panel.changed={};panel.pendingPins=[];panel.migratingPins=new Set();
panel.folded=new Set();panel.groupFolds=new GroupDisclosure(undefined,{key:'fixture'});
panel.track=()=>{}; // Changes are controller-owned; no storage/timing IO in geometry.
const setGroups=(counts,statuses)=>{
  list=counts.flatMap((count,g)=>Array.from({length:count},(_,i)=>({address:`t${g}-${i}`,space:`s${g}`,
    space_name:`Group ${g}`,title:'Copy toast not showing',status:Array.isArray(statuses[g])?statuses[g][i%statuses[g].length]:statuses[g],seq:g*1000+i})));
};
const render=(width,zoom,nowLabel=false)=>{
  sidebarWidth=width;appZoom=zoom;const tree=panel.render(cx);
  // Resolve the margin shorthand used by Done/Idle. The shared box model handles
  // physical margins; forgetting these would miss the original mixed-state bug.
  for(const node of nodes(tree))if(node.attrs.mx){node.attrs.ml??=node.attrs.mx;node.attrs.mr??=node.attrs.mx;}
  // Resolve the very first paint, not a second render after a corrective notify.
  if(nowLabel)for(const node of nodes(tree))if(node.kids[0]==='<1m')node.kids[0]='now';
  const boxes=rowGeometry(tree,width,zoom,600);
  const measured=nodes(tree).filter(n=>n.attrs.id?.[0]?.startsWith('agent-age-')&&n.attrs.on_size_change);
  assert.ok(measured.length<=1,'Only one time slot records the shared intrinsic width');
  for(const slot of measured)slot.attrs.on_size_change[0](boxes.get(slot),cx);
  return {tree,boxes,measured:measured.length};
};
const near=(a,b,message)=>assert.ok(Math.abs(a-b)<1e-7,`${message}: ${a} versus ${b}`);
const center=(boxes,node)=>{const b=boxes.get(node);return b.x+b.width/2;};
let comparisons=0;
for(const width of [220,268,300,390])for(const zoom of [.75,1,1.25,1.3,1.5,2]) {
  // Count length AND status vary independently: the screenshot mixes green Done
  // (with margins) and blue Working (without), not merely different counts.
  for(const statuses of [['done','working','done'],['working','done','working'],['done','done','done'],['idle','done','working'],['idle','idle','idle']]) {
    setGroups([1,10,100],statuses);panel.groupFolds.setAll(true);
    const {tree,boxes}=render(width,zoom);let dotX,countRight,chevronX;
    for(let g=0;g<3;g++) {
      const header=find(tree,`sp-Group ${g}`),meta=find(tree,`agent-group-meta-sp-Group ${g}`);
      const bulb=nodes(header).find(n=>n.attrs.size?.[0]===7),count=find(tree,`agent-count-sp-Group ${g}`);
      const disclosure=find(tree,`agent-group-fold-sp-Group ${g}`),target=boxes.get(disclosure);
      near(target.width,24*zoom,'Passive indicator retains disclosure width');near(target.height,24*zoom,'Passive indicator retains disclosure height');
      near(center(boxes,disclosure),(width-20)*zoom,'Disclosure centre includes the 8px scroller gutter');
      near(boxes.get(header).height,28*zoom,'Group row height remains unchanged');
      const hover=element();header.attrs.hover[0](hover);assert.equal(hover.attrs.bg[0],t.hover,'Only the existing whole-row hover remains');
      for(const node of nodes(disclosure))for(const attr of ['hover','focus','active','pressed','on_click','on_key_down','tab_index','cursor_pointer','role'])assert.equal(node.attrs[attr],undefined,`Indicator has no independent ${attr}`);
      assert.ok(bulb);const x=center(boxes,bulb),box=boxes.get(count),right=box.x+box.width;
      if(g===0){dotX=x;countRight=right;chevronX=center(boxes,meta.kids.at(-1));}
      near(x,dotX,'Mixed-state 1/2/3-digit group dots occupy one column');
      near(right,countRight,'Count slots have one fixed right edge');
      near(box.width,24*zoom,'Shared count slot stays fixed and fits three digits');
      assert.ok(count.kids[0].attrs.text_center,'Header counts centre on the adjacent plus/confirm column');
      assert.ok(count.attrs.flex_none,'Count width cannot shrink');
      near(center(boxes,meta.kids.at(-1)),chevronX,'Chevron rail stays fixed');comparisons++;
    }
    panel.groupFolds.setAll(false);const expanded=render(width,zoom);
    for(let g=0;g<3;g++) {
      assert.equal(find(expanded.tree,`agent-group-status-sp-Group ${g}`),undefined,'Expanded headers omit the dot');
      const count=find(expanded.tree,`agent-count-sp-Group ${g}`),box=expanded.boxes.get(count);
      near(box.x+box.width,countRight,'Expanded and collapsed count slots align');
      const age=find(expanded.tree,`agent-age-t${g}-0`),ageBox=expanded.boxes.get(age);
      near(ageBox.x+ageBox.width,countRight-5*zoom,'Non-header time text retains its original 32px rail independently of centred header counts');
      const row=find(expanded.tree,`ag-t${g}-0`),bulb=nodes(row).find(n=>n.attrs.size?.[0]===7);
      near(center(expanded.boxes,bulb),chevronX,'Agent-row dots remain on the chevron rail by design');
    }
  }
  for(const counts of [[9,10,100],[10,10,100],[99,10,100],[100,10,100]]) {
    setGroups(counts,['working','done','working']);panel.groupFolds.setAll(true);
    const {tree,boxes}=render(width,zoom),bulbs=[0,1,2].map(g=>nodes(find(tree,`sp-Group ${g}`)).find(n=>n.attrs.size?.[0]===7));
    near(center(boxes,bulbs[0]),center(boxes,bulbs[1]),'9/10 and 99/100 transitions cannot move the dot');
  }
}
// Every mixture keeps exactly the original ONE status slot and name width.
for(const width of [180,220,268,390])for(const zoom of [1,1.3]) {
 sort='grouped';setGroups([10,100,1,1,1],[['done','working','blocked','idle'],'working','done','idle','unknown']);
 const long='A very long group name that must truncate before its single status slot';
 for(const a of list.filter(a=>a.space==='s0'))a.space_name=long;
 panel.groupFolds.setAll(true);
 const {tree,boxes}=render(width,zoom),group=find(tree,`sp-${long}`),status=find(tree,`agent-group-status-sp-${long}`);
 const meta=find(tree,`agent-group-meta-sp-${long}`);assert.equal(meta.kids.length,3,'Only status, count and chevron');assert.equal(meta.attrs.gap[0],4);
 near(boxes.get(status).width,16*zoom,'Original single 16px status slot');near(boxes.get(status).height,20*zoom,'Original status height');
 assert.equal(status.kids.length,1,'Never two indicators');
 const tile=status.kids[0];assert.equal(tile.attrs.size[0],14);assert.deepEqual(tile.kids,['!']);assert.equal(tile.attrs.bg[0],t.blocked+'26');
 assert.equal(tile.attrs.rounded[0],4);assert.equal(tile.attrs.text_size[0],10.5);assert.ok(tile.attrs.font_bold);
 const working=find(tree,'agent-group-status-sp-Group 1').kids[0];assert.equal(working.attrs.size[0],7);
 assert.deepEqual(structuredClone(working.attrs.loop),['opacity',{from:0.25,to:1,period:1100,easing:'ease-in-out'}],'Shared native pulse cadence unchanged');
 near(center(boxes,status),center(boxes,find(tree,'agent-group-status-sp-Group 1')),'Every state occupies the original column');
 const count=boxes.get(find(tree,`agent-count-sp-${long}`)),fold=boxes.get(find(tree,`agent-group-fold-sp-${long}`));
 for(const id of ['Group 1','Group 2','Group 3','Group 4']) {
  near(center(boxes,find(tree,`agent-count-sp-${id}`)),count.x+count.width/2,'Zero/one indicators keep count column');
  near(center(boxes,find(tree,`agent-group-fold-sp-${id}`)),fold.x+fold.width/2,'Zero/one indicators keep chevron column');
 }
 const idleSlot=find(tree,'agent-group-status-sp-Group 3'),idle=idleSlot.kids[0];
 assert.equal(idleSlot.kids.length,1,'Idle contributes exactly one dot');
 assert.equal(find(tree,'agent-group-meta-sp-Group 3').kids.length,3,'Idle uses status, count and chevron only');
 near(boxes.get(idleSlot).width,16*zoom,'Idle uses the original 16px slot');
 near(boxes.get(idleSlot).height,20*zoom,'Idle keeps the original status height');
 near(center(boxes,idleSlot),center(boxes,status),'Idle shares the single status column');
 near(center(boxes,idle),center(boxes,idleSlot),'Idle dot is centred in its slot');
 near(boxes.get(idle).width,7*zoom,'Idle keeps the shared 7px dot size');
 assert.equal(idle.attrs.bg[0],t.dim,'Idle uses the neutral row token, never Done green');
 assert.equal(idle.attrs.loop,undefined,'Idle remains static, unlike Working');
 assert.equal(find(tree,'agent-group-status-sp-Group 4'),undefined,'Unknown-only groups remain silent');
 assert.ok(group.kids[0].attrs.truncate);assert.equal(group.kids[0].attrs.min_w[0],0);
 const label=boxes.get(group.kids[0]);assert.ok(label.x+label.width<=boxes.get(meta).x,'Long single-line name cannot overlap cluster');
 list.filter(a=>a.space==='s0'&&a.status==='blocked').forEach(a=>a.status='working');
 const mixed=render(width,zoom),mixedStatus=find(mixed.tree,`agent-group-status-sp-${long}`);
 assert.equal(mixedStatus.kids.length,1);assert.deepEqual(mixedStatus.kids[0].attrs.loop,working.attrs.loop,'Working beats Done in one shared pulsing bulb');
 near(mixed.boxes.get(find(mixed.tree,`sp-${long}`).kids[0]).width,label.width,'Mixture changes never take extra name width');
 list.filter(a=>a.space==='s0'&&a.status==='working').forEach(a=>a.status='idle');
 const doneIdle=render(width,zoom),doneStatus=find(doneIdle.tree,`agent-group-status-sp-${long}`);
 assert.equal(doneStatus.kids.length,1);assert.equal(doneStatus.kids[0].attrs.bg[0],t.done,'Done+Idle keeps the green dot');
 near(doneIdle.boxes.get(find(doneIdle.tree,`sp-${long}`).kids[0]).width,label.width,'Done+Idle retains original name width');
 panel.groupFolds.setAll(false);const expanded=render(width,zoom);
 assert.equal(find(expanded.tree,`agent-group-status-sp-${long}`),undefined);
 assert.equal(find(expanded.tree,'agent-group-status-sp-Group 3'),undefined,'Expanded Idle header stays dot-free');
 const idleRow=find(expanded.tree,'ag-t3-0'),rowDot=nodes(idleRow).find(n=>n.attrs.size?.[0]===7);
 assert.deepEqual(idle.attrs,rowDot.attrs,'Header Idle exactly reuses row dot size, margins, rounding, colour and static styling');
 near(center(expanded.boxes,rowDot),center(expanded.boxes,find(expanded.tree,'agent-group-fold-sp-Group 3')),'Idle row retains its ordinary status/chevron axis');
}
// Real depth-first rows: continue the outer stem through a subtree only if
// another sibling follows. The last subtree still reserves the same indent.
setGroups([1],['idle']);
const parent=list[0];parent.focused=true;
const child=(address,owner=parent.address)=>({address,parent:owner,state:'live',status:'idle',name:'Long child name that must truncate before the status dot'});
for(const zoom of [.75,1,1.3,2])for(const input of ['#565656','#b6bac1'])for(const single of [true,false]) {
  t.input=input;
  terminals=single?[child('only')]:[child('first'),child('nested','first'),child('last'),child('leaf','last')];
  const {tree,boxes}=render(220,zoom),root=find(tree,`ag-${parent.address}`),icon=find(tree,`agent-fold-${parent.address}`);
  const dot=row=>nodes(row).find(n=>n.attrs.size?.[0]===7);
  const hover=element();root.attrs.hover[0](hover);assert.ok(hover.attrs.bg);assert.equal(root.attrs.bg[0],t.selected);
  const age=boxes.get(find(tree,`agent-age-${parent.address}`));
  let end;
  for(const k of terminals) {
    const row=find(tree,`sub-${k.address}`),nested=k.parent!==parent.address;
    const owner=nested?find(tree,`sub-${k.parent}`):root;
    const parentIcon=nested?owner.kids.at(-3):icon,parentLabel=owner.kids.find(n=>n.attrs.truncate);
    const [pic,name,status]=row.kids.slice(-3),arm=row.kids.find(n=>n.attrs.border_b),b=boxes.get(arm);
    const last=k.address!=='first';
    near(boxes.get(row).height,26*zoom,'Subrow height');near(boxes.get(pic).width,16*zoom,'Icon size');
    near(b.x,center(boxes,parentIcon),'Stem below parent icon');
    near(boxes.get(pic).x,boxes.get(parentLabel).x,'Child icon aligned with parent label');
    near(boxes.get(pic).x-b.x-b.width,4*zoom,'Gap before each child icon');
    near(b.y+b.height,boxes.get(pic).y+8*zoom,'Branch at icon midline');
    assert.equal(arm.attrs.rounded_bl[0],last?6:0);assert.equal(arm.attrs.border_b[0],1.5);
    const stems=row.kids.filter(n=>n.attrs.border_l);
    for(const n of stems){assert.equal(n.attrs.border_color[0],input);assert.equal(n.attrs.border_l[0],1.5);}
    if(k.address!=='last')near(b.y,boxes.get(parentIcon).y+16*zoom,'First branch starts under its parent');
    if(!single) {
      const outer=stems.filter(n=>boxes.get(n).x===24*zoom);
      assert.equal(outer.length,({first:2,nested:1,last:1,leaf:0})[k.address]);
      for(const n of outer){const segment=boxes.get(n);if(end!=null)assert.ok(segment.y<=end,'No gaps through descendants');end=segment.y+segment.height;}
    }
    assert.ok(name.attrs.truncate);assert.ok(boxes.naturalWidths.get(name)>boxes.get(name).width);
    near(boxes.get(name).x+boxes.get(name).width,boxes.get(status).x,'Label ends before status');
    near(center(boxes,dot(row)),center(boxes,dot(root)),'Status rail stays fixed');
  }
  panel.folded.add(parent.address);const closed=render(220,zoom);
  assert.equal(find(closed.tree,`sub-${terminals[0].address}`),undefined);
  assert.equal(find(closed.tree,`fold-${parent.address}`).kids.at(-1),String(terminals.length));
  near(closed.boxes.get(find(closed.tree,`agent-age-${parent.address}`)).x,age.x,'Time stays fixed across disclosure');
  panel.folded.clear();
}
// Exhaust both status footprints at every node: a six-level chain, then
// the same chain with siblings at two levels. -1 denotes the listed parent.
const chain=[-1,0,1,2,3,4];
let treeCases=0;
for(const owners of [chain,[...chain,0,0,-1]])for(let mask=0;mask<2**owners.length;mask++) {
  terminals=owners.map((owner,i)=>{
    const wide=mask & (1<<i);
    // Include all-idle, all-blocked and each single blocked level verbatim.
    const mixed=mask!==2**owners.length-1 && (mask & (mask-1))!==0;
    const status=wide ? (mixed && i%2?'error':'blocked') : (mixed?['idle','working','done','unknown'][i%4]:'idle');
    return {...child(`deep${i}`,owner<0?parent.address:`deep${owner}`),status};
  });
  for(const mode of ['grouped','priority'])for(const width of [160,180,220,268])for(const zoom of [1,1.3]) {
    sort=mode;
    const {tree,boxes}=render(width,zoom),root=find(tree,`ag-${parent.address}`);
    const rootDot=nodes(root).find(n=>n.attrs.size?.[0]===7);
    assert.equal(find(root,`fold-${parent.address}`).kids.at(-1),String(terminals.length),'Expanded count includes all nested descendants');
    near(center(boxes,rootDot),(width-20)*zoom,'Parent status axis');
    const icons=new Map([[parent.address,root.kids[0]]]);
    const wideMask=mode==='grouped'?mask:0; // Priority uses the compact ! tile.
    const railLeft=(width-12-(wideMask?64:16))*zoom;
    for(const [i,k] of terminals.entries()) {
      const row=find(tree,`sub-${k.address}`),[icon,label,slot]=row.kids.slice(-3);
      const rail=boxes.get(slot),pic=boxes.get(icon),text=boxes.get(label),owner=icons.get(k.parent);
      const context=`${mode}, ${width}px, ${zoom}x, mask ${mask}, child ${i}`;
      icons.set(k.address,icon);
      near(rail.x+rail.width,(width-12)*zoom,`Status right edge: ${context}`);
      near(rail.width,(wideMask & (1<<i)?64:16)*zoom,`Status width: ${context}`);
      if(!(mask & (1<<i)))near(center(boxes,slot.kids[0]),center(boxes,rootDot),'All dots share the parent axis');
      assert.ok(pic.x+pic.width<=rail.x && text.x+text.width<=rail.x+1e-7,`No status overlap: ${context}`);
      const arm=row.kids.find(n=>n.attrs.border_b),next=boxes.get(owner).x+24*zoom;
      if(next+24*zoom<=railLeft+1e-7) {
        near(pic.x,next,`Keep the full step: ${context}`);
        assert.ok(arm,`Each fitting level has a branch: ${context}`);
        const b=boxes.get(arm);
        near(b.x,center(boxes,owner),`Stem under displayed parent icon: ${context}`);
        near(b.x+b.width+4*zoom,pic.x,`Branch retains the icon gap: ${context}`);
      } else {
        near(pic.x,boxes.get(owner).x,`Indent stops at the last fitting level: ${context}`);
        assert.equal(arm,undefined,`No detached elbow: ${context}`);
      }
      // A continuing line belongs to an ancestor with a later sibling, and
      // must stay at the same displayed axis even through capped descendants.
      const axes=[];
      for(let j=owners[i];j>=0;j=owners[j]) {
        const ancestor=terminals[j],ancestorIcon=icons.get(ancestor.address),above=icons.get(ancestor.parent);
        if(owners.lastIndexOf(owners[j])>j && boxes.get(ancestorIcon).x>boxes.get(above).x)axes.unshift(center(boxes,above));
      }
      const through=row.kids.filter(n=>n.attrs.border_l && !n.attrs.border_b && boxes.get(n).y<boxes.get(row).y);
      assert.equal(through.length,axes.length,`Continuing stems: ${context}`);
      through.forEach((n,j)=>near(boxes.get(n).x,axes[j],`Ancestor axis: ${context}`));
    }
    panel.folded.add(parent.address);
    const closed=render(width,zoom),fold=find(closed.tree,`fold-${parent.address}`);
    assert.equal(fold.kids.at(-1),String(terminals.length));
    assert.ok(!nodes(closed.tree).some(n=>n.attrs.id?.[0]?.startsWith('sub-')));
    near(center(closed.boxes,find(closed.tree,`agent-meta-${parent.address}`).kids.at(-1)),(width-20)*zoom,'Folded status axis');
    panel.folded.clear();treeCases++;
  }
}
console.log(`PASS: ${treeCases} expanded and folded status layouts, depths 1–6, 160–268px, 100/130%`);
terminals=[];
// Compare the count and dot ink gaps at the full time column's boundaries.
const right=b=>b.x+b.width;
const hover=node=>{const style=element();node.attrs.hover[0](style);return style.attrs;};
for(const mode of ['grouped','priority'])for(const width of [160,180,220,268])for(const zoom of [1,1.3]) {
  sort=mode;Object.assign(t,{blocked:'#db932e',idle:'#717574',foreground:zoom===1?'#fafafa':'#111111'});
  setGroups([4,4],['idle','done']);list[4].status='blocked';list[0].pinned=true;
  const counts=[1,2,10,12,123,1,0,1],minutes=[0,6,59,720,4320,6,59,6];
  panel.folded=new Set(list.slice(0,5).map(a=>a.address));
  terminals=list.flatMap((a,i)=>Array.from({length:counts[i]},(_,j)=>({...child(`k${i}-${j}`,a.address),status:i===0?'error':'idle'})));
  terminals.push(child('nested','k5-0'),child('deep','nested'));
  list.forEach((a,i)=>panel.changed[a.address]={at:Date.now()-minutes[i]*60000});
  const {tree,boxes}=render(width,zoom,mode==='priority');
  const line=node=>boxes.visibleTextLines.find(l=>l.ancestors.includes(node));
  const folds=list.map(a=>find(tree,`fold-${a.address}`)),target=boxes.get(folds[0]);
  const times=list.map(a=>line(find(tree,`agent-age-${a.address}`)));
  assert.deepEqual(times.map(l=>l.text),[mode==='priority'?'now':'<1m','6m','59m','12h','3d','6m','59m','6m']);
  const dot=boxes.get(find(tree,`agent-meta-${list[0].address}`).kids.at(-1).kids[0]);
  const countRight=line(folds[0]).x+line(folds[0]).naturalWidth;
  const timeRight=(width-41)*zoom;
  const timeLeft=boxes.get(find(tree,'agent-age-t0-0')).x;
  near(timeLeft-countRight,dot.x-timeRight,'Equal count/time and time/dot gaps at the reserved width');
  near(Math.min(...times.map(l=>l.x)),timeLeft,'The widest ordinary fixture time fits the rail exactly');
  for(const [i,a] of list.entries()) {
    const fold=folds[i],name=boxes.get(find(tree,`agent-name-${a.address}`));
    near(times[i].x+times[i].naturalWidth,timeRight,'Common time right edge');
    near(center(boxes,find(tree,`agent-meta-${a.address}`).kids.at(-1)),(width-20)*zoom,'Status axis including attention rows');
    if(!counts[i]){assert.equal(fold,undefined);assert.ok(right(name)>right(target));continue;}
    const b=boxes.get(fold);
    near(b.x,target.x,'Aligned hover boxes');near(b.width,target.width,'Shared target width');near(b.height,24*zoom,'Full hover height');
    near(center(boxes,fold.kids[0]),center(boxes,folds[0].kids[0]),'Arrow axis, open or closed');
    assert.ok(right(name)<b.x && right(b)<times[i].x,'Hover clears the name and time');
    assert.equal(hover(find(tree,`ag-${a.address}`)).text_color,undefined);
    assert.equal(hover(fold).text_color[0],fold.attrs.text_color[0]);
    assert.equal(fold.kids[0].attrs.text_color[0],t.dim);
    if(i===0)assert.equal(fold.attrs.text_color[0],t.blocked,'Child attention survives hover');
    const total=counts[i]+(i===5?2:0); // Two more descendants below k5-0.
    assert.equal(fold.attrs.font_family[0],'Geist Mono');assert.equal(line(fold).text,String(total));
    near(line(fold).x+line(fold).naturalWidth,countRight,'Right-aligned counts');
    near(boxes.get(fold.kids[0]).x-b.x,right(b)-countRight,'Even target padding');
  }
  for(const id of ['k5-0','nested','deep'])near(center(boxes,find(tree,`sub-${id}`).kids.at(-1)),(width-20)*zoom,'Descendant status axis');
  // Toggle each parent in place, including the attention and nested cases.
  for(const [i,fold] of folds.entries())if(fold) {
    const {address}=list[i],wasFolded=panel.folded.has(address);
    fold.attrs.on_click[0]({}, {stop_propagation(){},notify(){}});
    const next=render(width,zoom,mode==='priority'),other=find(next.tree,`fold-${address}`);
    assert.equal(other.kids[0].attrs.asset[0],`mods/custom-workspace-chrome/chevron-${wasFolded?'down':'right'}.svg`);
    assert.deepEqual(hover(other),hover(fold));
    assert.deepEqual(other.attrs.text_color,fold.attrs.text_color);
    const count=next.boxes.visibleTextLines.find(l=>l.ancestors.includes(other));
    assert.equal(count.text,line(fold).text);assert.equal(count.fontSize,line(fold).fontSize);
    near(count.x,line(fold).x,'Count stays fixed across disclosure');
    const rowBoxes=(tree,boxes)=>nodes(find(tree,`ag-${address}`)).map(n=>boxes.get(n));
    assert.deepEqual(rowBoxes(next.tree,next.boxes),rowBoxes(tree,boxes),'Only the chevron direction changes in the parent row');
    wasFolded?panel.folded.add(address):panel.folded.delete(address);
  }
  const blocked=find(tree,`ag-${list[4].address}`);
  assert.ok(nodes(blocked).some(n=>n.kids.includes(mode==='grouped'&&width===268?'Needs you':'!')));
}
// Folding the only parent group must not change a childless blocked row's
// time axis or badge. Include a pinned blocked row in Priority (no status heading).
for(const mode of ['grouped','priority'])for(const width of [160,180,220,240,268])for(const zoom of [1,1.3]) {
  sort=mode;setGroups([1,3],['working',['blocked','idle','blocked']]);list[3].pinned=true;
  const group=mode==='grouped'?'sp-Group 0':'sec-2';
  panel.folded=new Set([list[0].address]);
  list.forEach((a,i)=>panel.changed[a.address]={at:Date.now()-(i?6:59)*60000});
  for(const count of [1,0,123]) {
    terminals=Array.from({length:count},(_,i)=>child(`other${i}`,list[0].address));
    for(const hidden of [false,true]) {
      hidden?panel.groupFolds.add(group):panel.groupFolds.delete(group);
      const {tree,boxes}=render(width,zoom);
      assert.equal(Boolean(find(tree,'fold-t0-0')),!!count&&!hidden);
      for(const a of list.slice(1)) {
        const age=find(tree,`agent-age-${a.address}`);
        const text=boxes.visibleTextLines.find(l=>l.ancestors.includes(age));
        near(text.x+text.naturalWidth,(width-41)*zoom,'Time stays aligned without visible parents');
        if(a.status!=='blocked')continue;
        const label=width>=220&&(mode==='grouped'||a.pinned)?'Needs you':'!';
        assert.ok(nodes(find(tree,`ag-${a.address}`)).some(n=>n.kids.includes(label)),
          `Stable ${label} at ${width}px, ${mode}, ${count} children, hidden=${hidden}`);
      }
    }
  }
  panel.groupFolds.delete(group);
}
// Keep one reference row in view. Independently fold both other groups and
// every parent, including the only two-digit parent. Compare across modes too.
setGroups([1,1,1],['idle','working','done']);
terminals=list.flatMap((a,i)=>Array.from({length:[1,10,1][i]},(_,j)=>child(`kid${i}-${j}`,a.address)));
const axes=({tree,boxes},a)=>{
  const fold=find(tree,`fold-${a.address}`),age=find(tree,`agent-age-${a.address}`);
  const count=boxes.visibleTextLines.find(l=>l.ancestors.includes(fold));
  const time=boxes.visibleTextLines.find(l=>l.ancestors.includes(age));
  assert.ok(time.x>=boxes.get(age).x-1e-7,`${time.text} fits its reserved column`);
  return {arrow:center(boxes,fold.kids[0]),target:boxes.get(fold).width,
    count:count.x+count.naturalWidth,time:time.x+time.naturalWidth,left:boxes.get(age).x,
    dot:center(boxes,find(tree,`agent-meta-${a.address}`).kids.at(-1).kids[0])};
};
let combinations=0;
for(const width of [160,180,220,268])for(const zoom of [1,1.3])for(const light of [false,true]) {
  Object.assign(t,light?{foreground:'#111111',dim:'#555555',chrome:'#ffffff'}:{foreground:'#fafafa',dim:'#aaaaaa',chrome:'#222222'});
  panel.ageWidths.clear();let reference;
  for(const mode of ['grouped','priority'])for(const pin of [false,true])for(const minutes of [9,10,59,60])for(let mask=0;mask<32;mask++) {
    sort=mode;list[1].pinned=pin;
    list.forEach((a,i)=>panel.changed[a.address]={at:Date.now()-[minutes,34,2][i]*60000});
    panel.groupFolds.setAll(false);
    if(mask&1)panel.groupFolds.add(pin?'pinned':mode==='grouped'?'sp-Group 1':'sec-2');
    if(mask&2)panel.groupFolds.add(mode==='grouped'?'sp-Group 2':'sec-3');
    panel.folded=new Set(list.filter((_,i)=>!(mask&(4<<i))).map(a=>a.address));
    const view=render(width,zoom),current=axes(view,list[0]);
    assert.equal(view.measured,reference?0:1,'First paint sizes intrinsically; later frames reuse the cache');
    reference??=current;
    for(const [key,x] of Object.entries(current))near(x,reference[key],`${key} at ${width}px ${zoom}x ${mode} pin=${pin} mask=${mask} ${minutes}m`);
    assert.equal(Boolean(find(view.tree,'fold-t1-0')),!(mask&1));
    assert.equal(Boolean(find(view.tree,'fold-t2-0')),!(mask&2));
    combinations++;
  }
}
// Only real digit boundaries change the disclosure width, even when the
// widest parent is open and its group is folded. Long days also size globally.
sort='grouped';list[1].pinned=false;panel.groupFolds.setAll(false);panel.groupFolds.add('sp-Group 1');
panel.folded=new Set([list[0].address]);let previous;
for(const count of [1,9,10,12,99,100,123,1]) {
  terminals=[child('reference'),...Array.from({length:count},(_,i)=>child(`hidden${i}`,list[1].address))];
  const current=axes(render(268,1),list[0]);
  if(previous)assert.equal(Math.sign(current.target-previous.target),Math.sign(String(count).length-previous.digits));
  previous={...current,digits:String(count).length};
}
// Neither scroll fades nor ordinary time boundaries can move a row,
// even after the whole list folds.
terminals.push(...Array.from({length:8},(_,i)=>child(`more${i}`,list[1].address)));
panel.groupFolds.setAll(true);assert.equal(find(render(268,1).tree,'fold-t0-0'),undefined);
panel.groupFolds.setAll(false);
for(const [minutes,label,offset] of [[0,'<1m',0],[59,'59m',60],[23*60,'23h',120],[99*1440,'99d',0]]) {
  panel.sidebarScroll.setMetrics({content:480,viewport:360,offset});
  panel.changed[list[0].address]={at:Date.now()-minutes*60000};
  const view=render(268,1),age=find(view.tree,'agent-age-t0-0');
  assert.ok(view.boxes.visibleTextLines.some(l=>l.ancestors.includes(age)&&l.text===label));
  const current=axes(view,list[0]);
  for(const [key,x] of Object.entries(current))near(x,previous[key],`${key} at ${label}, offset ${offset}`);
}
panel.groupFolds.add('sp-Group 1');
for(const [family,zoom,expected] of [['Another font',1,1],['Another font',1.3,1],['Another font',1,0]]) {
  font=family;assert.equal(render(268,zoom).measured,expected,'Cache uses both font and zoom');
}
panel.changed[list[1].address]={at:Date.now()-888*86400000};
const long=axes(render(268,1),list[0]);assert.ok(long.left<previous.left);
panel.groupFolds.setAll(false);
const shown=render(268,1);near(axes(shown,list[1]).left,long.left,'Long hidden time grows every row before expansion');
console.log(`PASS: ${combinations} stable fold/count/time/dot layouts, attention and hover at 160–268px, 100/130%, dark/light`);
terminals=[];panel.groupFolds.setAll(false);appZoom=1;
// Compact indices share the existing two-digit font, never the larger body font.
// Keep the original 8/12px number slots, 2px gap and 14px status rail unchanged.
for(const mode of ['grouped','priority'])for(const width of [44,76])for(const zoom of [1,1.3]) {
 sort=mode;setGroups([12],['working']);panel.folded.clear();
 list.forEach((agent,i)=>agent.status=['working','done','idle'][i%3]);
 const {tree}=render(width,zoom),rows=nodes(tree).filter(n=>/^ag-t/.test(n.attrs.id?.[0]??''));
 assert.equal(rows.length,12);const indices=[];
 for(const row of rows) {
  const number=row.kids[0],status=row.kids[1],index=Number(number.kids[0]);indices.push(index);
  assert.equal(number.attrs.text_size[0],10,`Compact index ${index} uses the two-digit size`);
  assert.equal(number.attrs.w[0],index>=10?12:8);assert.equal(status.attrs.w[0],14);
  assert.equal(row.attrs.gap[0],2);assert.equal(row.attrs.w[0],28);assert.equal(row.attrs.h[0],28);
  const boxes=rowGeometry(row,28,zoom);
  near(center(boxes,number),6*zoom,'Number-slot centre stays unchanged');
  near(center(boxes,status),(index>=10?21:19)*zoom,'Status rail keeps its original digit-specific position');
  const dot=nodes(status).find(n=>n.attrs.size?.[0]===7);assert.ok(dot);near(center(boxes,dot),center(boxes,status),'Status dots remain centred in their retained rail');
 }
 assert.deepEqual(indices,[1,2,3,4,5,6,7,8,9,10,11,12]);
}
console.log(`PASS: Agents dot/count columns; ${comparisons} mixed-state/count comparisons, zoom 75–200%, unchanged time/chevron rails; compact 1–12 use 10px at 100/130% with retained slots and dots`);

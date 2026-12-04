import assert from 'node:assert/strict';import fs from 'node:fs';
import {rowBudgetHarness} from './support/git-row-budget.mjs';
import {element,nodes,find} from './support/git-row.mjs';
import {MAX_MOUNTED_ROWS} from '../src/plugins/git/mod/task-reveal.js';
const baseline=JSON.parse(fs.readFileSync(new URL('./fixtures/git-row-budget-baseline.json',import.meta.url),'utf8'));
function budget(result,mode,count) {
  const before=baseline[mode][count];
  assert.equal(result.repositoryCountElements,mode==='coordinator'?4:0,'Only two nodes per intentional repository count; PR-row baseline remains unchanged');
  assert.equal(result.mounted,mode==='coordinator'?Math.min(count,MAX_MOUNTED_ROWS):count,'All revealed rows mount; coordinator retains main\'s safe row cap');
  // Exact fixed chrome: spacer, detached paint, slot, surface, Popover, target,
  // glyph. Only paint/surface are new; no per-row or blanket budget allowance.
  const strip=find(result.tree,'git-views'),chrome=strip?strip.kids.slice(2).flatMap(nodes):[];
  assert.equal(chrome.length,mode==='coordinator'?7:0,'Disclosure chrome is exactly spacer/paint/slot/surface/Popover/button/glyph, independent of mounted rows');
  if(strip){assert.equal(strip.kids.length,5);assert.equal(strip.kids[3].attrs.id[0],'git-disclosure-hover');assert.equal(strip.kids[4].attrs.id[0],'git-options-slot');assert.equal(strip.kids[4].attrs.size[0],28);assert.equal(strip.builderOperations,16,'Disclosure strip has exactly 16 builder operations, including paint attachment and coordinate ownership');}
  const chromeOperations=chrome.reduce((sum,node)=>sum+(node.builderOperations??0),0);
  assert.equal(chromeOperations,mode==='coordinator'?56:0,'Disclosure chrome has exactly 56 subtree builder operations, independent of mounted rows');
  const attachments=strip?5:0; // Original three plus paint attachment/relative owner.
  // One stable ordinary-panel shell keeps scrolling/motion separate from the
  // pinned footer. Account for this exact fixed chrome, never any row subtree.
  const footerShell=find(result.tree,'git-pulls-region'),shellElements=footerShell?1:0;
  assert.equal(shellElements,mode==='ordinary'?1:0);
  const shellOperations=footerShell?.builderOperations??0;
  if(footerShell){assert.equal(shellOperations,9,'Footer shell is exactly nine fixed builder operations');assert.equal(footerShell.kids.length,1);assert.equal(footerShell.kids[0].attrs.id[0],'pulls-body');}
  const refresh=find(result.tree,'git-refresh'),refreshRevealOperations=refresh?4:0;
  const refreshPaint=find(result.tree,'git-refresh-hover'),refreshPaintElements=refreshPaint?nodes(refreshPaint).length:0;
  if(refresh){assert.equal(refresh.builderOperations,27,'Refresh has exactly 27 target operations, including shared paint ownership and existing reveal');assert.equal(refreshPaintElements,1,'Refresh adds one fixed paint node');assert.equal(refreshPaint.builderOperations,12,'Refresh paint has exactly twelve builder operations');}
  const refreshHoverOperations=refresh?5+refreshPaint.builderOperations:0; // Five target operations and the one fixed paint, never charged per PR.
  assert.ok(result.operations-chromeOperations-attachments-shellOperations-refreshRevealOperations-refreshHoverOperations<=before.operations+result.mounted,`${mode}/${count}: tooltip policy adds bounded decoration minus the removed robot conditional, not measurement subtrees`);
  assert.equal(result.elements-chrome.length-shellElements-refreshPaintElements,before.elements-result.mounted-(mode==='coordinator'?6:0),'PR-row element budget is unchanged after removing obsolete placeholders/tab badges and separately accounting for fixed disclosure/footer/refresh chrome');
  assert.equal(result.probes,before.probes,'No intrinsic probe is added to main\'s fit computation');
}
const h=await rowBudgetHarness();let comparisons=0;
for(const mode of ['ordinary','coordinator'])for(const state of ['open','closed'])for(const count of [30,60,100,200])for(const zoom of [1,1.3]) {
  h.setEnvironment(zoom);budget(h.renderMounted(count,mode,state),mode,count);comparisons++;
}
const render=h.panel.renderPullRow;
h.panel.renderPullRow=function(...args){return render.apply(this,args).text_color('extra-row-decoration');};
assert.throws(()=>budget(h.renderMounted(60,'coordinator'),'coordinator',60),/bounded decoration/,'Even one extra builder operation per row still exceeds the unchanged row limit');
h.panel.renderPullRow=function(...args){return render.apply(this,args).child(element().absolute().invisible().w(0).h(0).child(element().id(`bad-probe-${args[1].number}`).on_size_change(()=>{})));};
assert.throws(()=>budget(h.renderMounted(60,'coordinator'),'coordinator',60),/decoration|element|probe/);
h.panel.renderPullRow=render;
const shellMutation=h.renderMounted(60,'ordinary');find(shellMutation.tree,'git-pulls-region').text_color('extra-shell-decoration');
assert.throws(()=>budget({...shellMutation,operations:shellMutation.operations+1},'ordinary',60),/Footer shell.*operations/,'Fixed footer chrome cannot hide arbitrary growth');
const result=h.renderMounted(60,'coordinator');assert.throws(()=>budget({...result,probes:result.probes+1},'coordinator',60),/probe/);
const extraOperation=h.renderMounted(60,'coordinator');find(extraOperation.tree,'git-disclosure').text_color('extra-chrome-decoration');
assert.throws(()=>budget({...extraOperation,operations:extraOperation.operations+1},'coordinator',60),/Disclosure chrome.*operations/,'Chrome operation growth cannot hide in the fixed-cost accounting');
const refreshMutation=h.renderMounted(60,'coordinator');find(refreshMutation.tree,'git-refresh-hover').text_color('extra-paint-decoration');
assert.throws(()=>budget({...refreshMutation,operations:refreshMutation.operations+1},'coordinator',60),/Refresh paint.*operations/,'The exact fixed paint accounting cannot hide extra decoration');
const extraAttachment=h.renderMounted(60,'coordinator');find(extraAttachment.tree,'git-views').text_color('extra-strip-decoration');
assert.throws(()=>budget({...extraAttachment,operations:extraAttachment.operations+1},'coordinator',60),/Disclosure strip.*operations/,'Extra parent-strip operations cannot be charged as fixed attachments');
find(result.tree,'git-disclosure').child(element());
assert.throws(()=>budget({...result,elements:result.elements+1},'coordinator',60),/Disclosure chrome/,'Extra chrome subtrees cannot hide in the fixed-cost accounting');
console.log(`PASS ${comparisons} cold mounted ordinary/coordinator Open/Closed tree budgets against main ${baseline.revision}, real #56 reveal/caps, no new PR elements or probes (four intentional header-count nodes and fixed options chrome: seven elements, 56 subtree operations and exact parent attachments; one fixed refresh paint), tightened <=1 decorator operation/row after removing the robot conditional and row/chrome/footer-shell/probe/operation mutations; native 30/60 timing gate: tools/measure-git-row-budget.mjs --run`);

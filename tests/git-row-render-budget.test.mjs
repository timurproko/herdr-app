import assert from 'node:assert/strict';import fs from 'node:fs';
import {rowBudgetHarness} from './support/git-row-budget.mjs';
import {element,nodes,find} from './support/git-row.mjs';
import {MAX_MOUNTED_ROWS} from '../src/plugins/git/mod/task-reveal.js';
const baseline=JSON.parse(fs.readFileSync(new URL('./fixtures/git-row-budget-baseline.json',import.meta.url),'utf8'));
function budget(result,mode,count) {
  const before=baseline[mode][count];
  assert.equal(result.repositoryCountElements,mode==='coordinator'?4:0,'Only two nodes per intentional repository count; PR-row baseline remains unchanged');
  assert.equal(result.mounted,mode==='coordinator'?Math.min(count,MAX_MOUNTED_ROWS):count,'All revealed rows mount; coordinator retains main\'s safe row cap');
  // The new global disclosure action is fixed panel chrome, not a per-row
  // addition. Account for exactly its spacer/slot/Popover/button/SVG; no blanket allowance.
  const strip=find(result.tree,'git-views'),chrome=strip?strip.kids.slice(2).flatMap(nodes):[];
  assert.equal(chrome.length,mode==='coordinator'?5:0,'Disclosure chrome is exactly one spacer, slot, Popover, button and glyph, independent of mounted rows');
  if(strip){assert.equal(strip.kids.length,4);assert.equal(strip.kids[3].attrs.id[0],'git-options-slot');assert.equal(strip.kids[3].attrs.size[0],28);assert.equal(strip.builderOperations,14,'Disclosure strip has exactly 14 builder operations (separate left and shared right padding), including the two chrome attachments');}
  const chromeOperations=chrome.reduce((sum,node)=>sum+(node.builderOperations??0),0);
  // 36 = the former 35 plus the shared dropdown's one open-fill guard on its trigger (ui.dropdown), fixed chrome.
  assert.equal(chromeOperations,mode==='coordinator'?36:0,'Disclosure chrome has exactly 36 subtree builder operations, independent of mounted rows');
  // The two strip.child calls attach the spacer and button; the button's own
  // child call attaching its SVG is already included in the 36-operation subtree sum.
  // Three added fixed trigger operations observe bounds twice and attach optional focus;
  // no PR row, probe, element or per-row operation allowance changes.
  const attachments=strip?3:0; // Two child attachments plus the intentional fixed strip padding operation.
  // One stable ordinary-panel shell keeps scrolling/motion separate from the
  // pinned footer. Account for this exact fixed chrome, never any row subtree.
  const footerShell=find(result.tree,'git-pulls-region'),shellElements=footerShell?1:0;
  assert.equal(shellElements,mode==='ordinary'?1:0);
  const shellOperations=footerShell?.builderOperations??0;
  if(footerShell){assert.equal(shellOperations,9,'Footer shell is exactly nine fixed builder operations');assert.equal(footerShell.kids.length,1);assert.equal(footerShell.kids[0].attrs.id[0],'pulls-body');}
  const refresh=find(result.tree,'git-refresh'),refreshRevealOperations=refresh?4:0;
  if(refresh)assert.equal(refresh.builderOperations,22,'Refresh adds exactly opacity, transition, dim gate and focus reveal operations');
  // This unchanged workload assigns two unmanaged labels to every row. Their
  // strip/right-slot/pills and intrinsic copies are now absent: ordinary rows
  // each lose 12 elements and one probe; coordinator rows lose six elements
  // each plus one six-element shared intrinsic copy and its single probe.
  // Measured builder savings also tighten the old operation ceiling; retaining
  // the old ceiling would let unrelated per-row additions hide in that saving.
  // Every workload row is also approved: the removed verdict chip took four
  // elements and one probe per ordinary row; coordinator rows share keyed
  // probes, so they lose two elements each plus two in one shared probe.
  const ordinary=mode==='ordinary',removedProbes=ordinary?2*result.mounted:2;
  const removedElements=ordinary?16*result.mounted:8*result.mounted+8;
  // Measured verdict-chip saving: 44 operations per ordinary row plus one, and
  // 25 per coordinator row plus 23 shared; Open rows keep no slack left over.
  // The linked hover adds two builder operations per row (its tint gate and the
  // pointer enter/leave handler) and one tint gate per repository header.
  // Each lower-line item now takes one sizing call (width when clipped, else
  // flex_none) instead of flex_none plus a width gate: five fewer per row.
  const removedOperations=ordinary?167*result.mounted+1:87*result.mounted+136;
  assert.ok(result.operations-chromeOperations-attachments-shellOperations-refreshRevealOperations<=before.operations+result.mounted-removedOperations,`${mode}/${count}: bounded decoration after removing unmanaged strips and probes`);
  assert.equal(result.elements-chrome.length-shellElements,before.elements-result.mounted-(ordinary?0:6)-removedElements,'Exact PR-row element reduction for hidden labels and the removed verdict chip, with fixed disclosure/footer chrome separate');
  assert.equal(result.probes,before.probes-removedProbes,'Hidden unmanaged labels need no intrinsic probe');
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
const extraAttachment=h.renderMounted(60,'coordinator');find(extraAttachment.tree,'git-views').text_color('extra-strip-decoration');
assert.throws(()=>budget({...extraAttachment,operations:extraAttachment.operations+1},'coordinator',60),/Disclosure strip.*operations/,'Extra parent-strip operations cannot be charged as fixed attachments');
find(result.tree,'git-disclosure').child(element());
assert.throws(()=>budget({...result,elements:result.elements+1},'coordinator',60),/Disclosure chrome/,'Extra chrome subtrees cannot hide in the fixed-cost accounting');
console.log(`PASS ${comparisons} cold mounted ordinary/coordinator Open/Closed tree budgets against main ${baseline.revision}, real #56 reveal/caps, no new PR elements or probes (four intentional header-count nodes and fixed options chrome: five elements, 36 subtree operations plus two attachments), tightened operation ceiling after removing unmanaged strips/probes and row/chrome/footer-shell/probe/operation mutations; native 30/60 timing gate: tools/measure-git-row-budget.mjs --run`);

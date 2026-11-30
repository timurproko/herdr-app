import assert from 'node:assert/strict';
import {fixture} from './git-panel-progress.test.mjs';
import {find,nodes,words} from './support/git-row.mjs';
import {DISCLOSURE_KEY} from '../src/plugins/git/mod/repository-disclosure.js';

for(const coordinator of [false,true]) {
  const f=await fixture({coordinator}),{p,cx,folds,calls}=f;
  for(let i=0;i<4;i++){f.render();await f.drain();}
  const open=()=>{find(f.render(),'git-options-popup').attrs.on_open_change[0](true,cx);return f.render();};
  const before=calls.length,signature=folds.signature();let tree=open();
  assert.equal(calls.length,before);assert.equal(folds.signature(),signature,'Opening has no state effect');
  const menu=find(tree,'git-options-menu');assert.equal(menu.attrs.rounded[0],8);assert.equal(menu.attrs.p[0],4);
  assert.equal(find(tree,'git-disclosure').attrs.tooltip,undefined);
  assert.ok(nodes(find(tree,'git-disclosure')).some(n=>n.attrs.asset?.[0].endsWith('/more.svg')));
  assert.equal(words(find(tree,'git-options-disclosure')).join(''),'Collapse all');
  // Produce a real acknowledged expanded snapshot, then replay its older bytes
  // during actual panel reconciliation after the menu chooses Collapse all.
  folds.setAll(false);const storage=folds.storage,get=storage.getItem.bind(storage),old=get(DISCLOSURE_KEY);
  const choice=find(tree,'git-options-disclosure');choice.attrs.on_click[0]({},cx);
  assert.equal(folds.collapsed,true);choice.attrs.on_click[0]({},cx);assert.equal(folds.collapsed,true,'Retained duplicate activation cannot invert again');
  storage.getItem=key=>key===DISCLOSURE_KEY?old:get(key);
  f.render();assert.equal(folds.collapsed,true,'Actual panel synchronization rejects old-frame restore');
  storage.getItem=get;f.render();assert.equal(folds.collapsed,true);
  p.requestRefresh(cx);await f.drain();f.render();assert.equal(folds.collapsed,true,'Refresh does not reset the choice');
  tree=open();assert.equal(words(find(tree,'git-options-disclosure')).join(''),'Expand all');
  find(tree,'git-options-menu').attrs.on_key_down[0]({key:'enter'},cx);await f.drain();assert.equal(folds.collapsed,false);
  tree=open();const stale=find(tree,'git-options-disclosure');p.view='closed';f.render();stale.attrs.on_click[0]({},cx);
  assert.equal(folds.collapsed,false,'Obsolete captured menu cannot operate another tab');
  tree=open();find(tree,'git-options-menu').attrs.on_key_down[0]({key:'escape'},cx);assert.equal(p.gitOptions,null);assert.equal(folds.collapsed,false);
  tree=open();find(tree,'git-options-popup').attrs.on_open_change[0](false,cx);assert.equal(p.gitOptions,null);
}
console.log('PASS shared options appearance, zero-work opening, single-use pointer/keyboard bulk actions, old-frame reconciliation, refresh persistence, stale tab and dismissal');

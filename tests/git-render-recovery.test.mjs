import assert from 'node:assert/strict';
import vm from 'node:vm';
import {rowHarness,element,find,nodes,words,t} from './support/git-row.mjs';
import {retryFrame} from '../src/plugins/git/mod/frame-recovery.js';
let now=1000,notifications=0;
const h=await rowHarness({globals:{Date:class extends Date{static now(){return now;}}}}),p=h.panel,jobs=[],timers=[];
const cx={spawn(fn){jobs.push(Promise.resolve().then(()=>fn(cx)));},timer:{after(ms,fn){timers.push({ms,fn});return {cancel(){}};}},notify(){notifications++;}};
const flush=async()=>{while(jobs.length)await Promise.all(jobs.splice(0));};
const rows=[1,2,3].map(number=>h.facts.pullRow({number,title:`Row ${number}`,state:'OPEN'}));
const healthy=()=>element().children(rows.map(pr=>p.pullRow(t,pr)));
p.renderPanel=healthy;
let tree=p.render(cx);await flush();assert.equal(p.renderAttempt,null);assert.equal(timers.length,0,'Successful frames allocate no retry timer');assert.equal(notifications,0,'Successful frames need no extra render');
const hang=vm.runInNewContext('(function () { for (;;) {} })');
const script=new vm.Script('p.render(cx)');
const abort=()=>{p.renderPanel=hang;assert.throws(()=>script.runInNewContext({p,cx},{timeout:25}),{code:'ERR_SCRIPT_EXECUTION_TIMEOUT'});assert.ok(p.renderAttempt,'Timeout bypassed catch/finally');};
const pulse=(at,wakes)=>{now=at;retryFrame(p,cx,now);retryFrame(p,cx,now);assert.equal(notifications,wakes);};
abort();pulse(1600,0);abort();pulse(1999,0);pulse(2000,1); // No other native invalidation or layout.
abort();pulse(3999,1);pulse(4000,2);
abort();pulse(7999,2);pulse(8000,3);
abort();pulse(30000,3); // Repeated failure is quiet after the budget.
const capture=p.captureInput;
h.place.cwd='/different';p.captureInput=hang;abort(); // Abort before scope capture, after exhausting the old scope.
p.captureInput=capture;pulse(30999,3);pulse(31000,4);
p.renderPanel=healthy;tree=p.render(cx);pulse(40000,4); // Success cancels the next wake.
abort();h.place.cwd='/yet-another';pulse(41000,4); // An obsolete wake is discarded.
p.renderPanel=healthy;
assert.equal(timers.length,0,'Rendering never registers a retry timer');
let remove=true;const renderRow=p.renderPullRow;
p.renderPullRow=function(theme,pr,ghost){if(remove&&pr.number===1){remove=false;rows.splice(1,1);}return renderRow.call(this,theme,pr,ghost);};
tree=p.render(cx);await flush();assert.ok(find(tree,'pr-1'));assert.ok(find(tree,'pr-3'));assert.equal(find(tree,'pr-2'),undefined);assert.equal(p.renderAttempt,null);
p.renderPullRow=function(theme,pr,ghost){if(pr.number===1)throw Error('Fixture row failure');return renderRow.call(this,theme,pr,ghost);};
tree=p.render(cx);assert.ok(words(find(tree,'pr-1')).join(' ').includes('Row unavailable'));assert.ok(find(tree,'pr-3'));assert.equal(find(tree,'pr-1').attrs.h[0],74);
p.renderPullRow=renderRow;
// Removal while waiting/moving cancels obsolete pin geometry, never focus.
for(const phase of ['waiting','moving']) {
 const [a,b]=rows;p.pulls.open=[a,b];p.agentPull=null;h.place.terminal='source';p.agentResolved=JSON.stringify(h.place);
 p.pinMotion.measureBody({width:320,height:400});p.pinMotion.bodyPointer({bounds:{x:0,y:0,width:320,height:400}});
 for(const pr of rows)p.pinMotion.measureRow(pr.number,{width:300,height:74});
 assert.ok(p.pinMotion.start({context:p.context,state:'open',rows:[a,b],pinned:null},b,{position:{x:300,y:90},bounds:{x:290,y:80,width:24,height:24}},{source:'source',target:'target'},cx));
 p.pinMotion.current.phase=phase;p.pulls.open=[a];h.place.terminal='target';p.agentResolved=JSON.stringify(h.place);
 tree=p.renderPulls(t);assert.equal(p.pinMotion.current,null);assert.equal(find(tree,`pr-${b.number}`),undefined);assert.equal(nodes(tree).some(n=>String(n.attrs?.id?.[0]).startsWith('pin-swap-')),false);assert.equal(h.focus.length,0);
}
// A queued incomplete-frame check cannot notify a closed panel.
abort();p.aggregate=null;p.close();pulse(now+1000,4);
console.log('PASS real VM abort, three bounded retries, no wake after success, new scope, close, row fallback and coherent pin removal');

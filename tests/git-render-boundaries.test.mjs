// Named render boundaries: a failure in one Git panel part is reported under
// that part's component, and recovery is unchanged (same rethrow, no new
// retry, a clean frame afterwards). This improves diagnostics for the
// intermittent view error; it is not a reproduced root-cause fix.
import assert from 'node:assert/strict';
import {rowHarness,find,t} from './support/git-row.mjs';

const errors=[];
const h=await rowHarness({globals:{console:{...console,error:(...args)=>errors.push(args.join(' '))}}}),p=h.panel;
const jobs=[],timers=[];
const cx={...h.cx,spawn(fn){jobs.push(Promise.resolve().then(()=>fn(cx)));},timer:{after(ms,fn){timers.push({ms,fn});return {cancel(){}};},every(){}},notify(){}};
const flush=async()=>{while(jobs.length)await Promise.all(jobs.splice(0));};
p.agentLinks={...p.agentLinks,refresh(){}};
p.pulls.open=[1,2].map(number=>h.facts.pullRow({number,title:`Row ${number}`,state:'OPEN'}));
const failures=()=>errors.filter(line=>line.startsWith('[custom-changes] render failed')).map(line=>JSON.parse(line.slice(line.indexOf('{'))));

// A clean frame mounts every part.
let tree=p.render(cx);await flush();
for(const id of ['changes-header','git-views','git-pulls-region'])assert.ok(find(tree,id),`${id} renders`);
assert.equal(failures().length,0);

async function inject(part,arm,disarm) {
  errors.length=0;timers.length=0;const marker={};
  arm(marker);
  assert.throws(()=>p.render(cx),/Fixture part failure/,`${part}: the failure still reaches the host unchanged`);
  disarm();await flush();
  const logged=failures();
  assert.equal(logged.length,1,`${part}: one diagnostic, not one per enclosing part`);
  assert.equal(logged[0].component,part,`${part}: the innermost failing part is named`);
  assert.equal(logged[0].error,'Fixture part failure');
  assert.equal(marker.component,part,`${part}: an uncatchable abort here would leave this part as the surviving marker`);
  assert.equal(p.renderAttempt,null,`${part}: a caught failure leaves no incomplete-frame marker`);
  assert.equal(timers.length,0,`${part}: no extra retry is scheduled`);
  tree=p.render(cx);await flush();
  assert.ok(find(tree,'changes-header')&&find(tree,'git-views')&&find(tree,'git-pulls-region'),`${part}: the next frame renders cleanly`);
}

// Ordinary header: the hover state is read only while building the header.
await inject('panel-header',marker=>Object.defineProperty(p,'headerHovered',{configurable:true,get(){marker.component=p.renderComponent;throw Error('Fixture part failure');}}),
  ()=>{delete p.headerHovered;p.headerHovered=false;});
// Open/Closed strip.
const segment=p.segment;
await inject('panel-views',marker=>{p.segment=function(...args){marker.component=p.renderComponent;throw Error('Fixture part failure');};},()=>{p.segment=segment;});
// Ordinary list region.
const list=p.renderPullList;
await inject('pull-list',marker=>{p.renderPullList=function(){marker.component=p.renderComponent;throw Error('Fixture part failure');};},()=>{p.renderPullList=list;});

// Coordinator list, built from a minimal tasks fixture like the row budget's.
const rows=[1,2].map(number=>({key:`owner/a#${number}`,repo:'owner/a',number,title:`Task ${number}`,state:'open',when:'opened 1 hour ago',compactWhen:'1h ago'}));
p.context='tasks:fixture';p.view='open';
p.aggregate={context:{scope:'fixture'},entries:new Map(rows.map(pr=>[pr.key,{pr,link:{repo:'owner/a',key:pr.key,number:pr.number,targets:[]}}])),
  repositories:()=>['owner/a'],currentContext:()=>({scope:'fixture'}),frameContext:()=>({scope:'fixture'}),target:()=>null,sync:()=>false,recoverTasks(){},stop(){}};
p.repositorySections=()=>[{repo:'owner/a',rows}];
p.notices={sync(){},presentation(){}};p.enrollmentPicker={render(){}};p.syncChecksFallback=()=>{};
const coordinator=()=>h.render(()=>p.renderPart('coordinator',()=>p.renderAggregate(cx,t)));
tree=coordinator();assert.ok(find(tree,'task-pulls-scroll'),'The coordinator list renders');
errors.length=0;
const sections=p.taskSections,marker={};let armed=false;
const canTurn=Object.getOwnPropertyDescriptor(Object.getPrototypeOf(p.taskSections(p.repositorySections(),'fixture').window),'canTurn').get;
p.taskSections=function(...args){
  const paging=sections.apply(this,args);
  Object.defineProperty(paging.window,'canTurn',{configurable:true,get(){if(armed){marker.component=p.renderComponent;throw Error('Fixture part failure');}return canTurn.call(this);}});
  armed=true;return paging;
};
assert.throws(coordinator,/Fixture part failure/);
armed=false;p.taskSections=sections;
assert.deepEqual(failures().map(f=>f.component),['coordinator-list'],'The coordinator list failure names its part once');
assert.equal(marker.component,'coordinator-list');
assert.ok(find(coordinator(),'task-pulls-scroll'),'The coordinator list renders again');
console.log('PASS named Git render boundaries: panel-header, panel-views, pull-list and coordinator-list failures log their own component once, keep the abort marker on that part, rethrow unchanged and add no retry');

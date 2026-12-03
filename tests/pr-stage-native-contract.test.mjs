// Evaluate only the generated fixture render method: no app, build or host IO.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {rowHarness,element,find,rowGeometry,t} from './support/git-row.mjs';
const source=fs.readFileSync(new URL('./features/pr-stage-native.mjs',import.meta.url),'utf8');
const method=source.match(/^ render\(cx\).+$/m)?.[0];assert.ok(method,'Use the exact generated native fixture renderer');
const compile=(body,mode,zoom)=>new Function('div','theme','mode',`return ({${body.replaceAll('${zoom*100}',String(zoom*100))}}).render;`)(element,()=>t,mode);
const validChildren=node=>{for(const child of node?.kids??[]){assert.notEqual(child,null,'Native child(value) rejects null');assert.notEqual(child,undefined,'Native child(value) rejects undefined');validChildren(child);}};
for(const mode of ['ordinary','coordinator'])for(const zoom of [1,1.3]) {
 const {panel,cx,setZoom}=await rowHarness();setZoom(zoom);
 // Isolate the fixture shell and real production width-probe lifecycle. Other
 // panel content has its own renderer tests and must not start host work here.
 panel.rows=[];panel.renderPulls=()=>element().id('ordinary-content');
 panel.taskSections=()=>({sections:[{}]});panel.repositorySection=()=>element().id('coordinator-content');
 const render=compile(method,mode,zoom),first=render.call(panel,cx);validChildren(first);
 assert.ok(find(first,`${mode}-content`));
 const key=panel.stageBoxStyle();
 const probe=find(first,`pr-stage-box-probes-${key}`),measure=find(probe,`pr-stage-box-measure-${key}`);assert.ok(measure);
 measure.attrs.on_size_change[0](rowGeometry(probe,700,zoom).get(measure),cx);
 assert.ok(panel.stageBoxWidth()>0);assert.equal(panel.stageBoxProbe(),null,'Production measurement is cached');
 for(let i=0;i<3;i++){const warm=render.call(panel,cx);validChildren(warm);assert.equal(find(warm,`pr-stage-box-probes-${key}`),undefined,'Cached probe is omitted, not appended as null');}
 const baseline=Object.create(panel);baseline.stageBoxProbe=undefined;
 validChildren(render.call(baseline,cx));assert.equal(find(render.call(baseline,cx),`pr-stage-box-probes-${key}`),undefined,'Pre-change baseline without helper still renders');
 const unguarded=method.replace('if(probe)tree.child(probe);','tree.child(probe);');assert.notEqual(unguarded,method);
 const broken=compile(unguarded,mode,zoom);
 assert.throws(()=>validChildren(broken.call(panel,cx)),/rejects null/,'Regression catches the measured second-render failure');
 assert.throws(()=>validChildren(broken.call(baseline,cx)),/rejects undefined/,'Regression catches the absent-helper baseline failure');
}
const specsBody=source.match(/export const specs=([\s\S]*?);\nexport const terminals/)?.[1];assert.ok(specsBody);
const fixtureSpecs=(noLabel,colors)=>new Function(`return ${specsBody.replace('${noLabel}',String(noLabel)).replace('${colors}',String(colors)).replace("${process.argv.includes('--sizing')}",'false')}`)();
const specs=fixtureSpecs(false,true);
assert.deepEqual(specs.map(s=>s.labels[0]),['build','review','approved','ready']);
assert.deepEqual(specs.map(s=>s.color),['9a6700','840479','a3be00','1a7f37']);
assert.ok(source.includes("color:s.color??'840479'"),'Native fixture sends the actual per-label colour into production pullRow');
assert.ok(source.includes("color:'#0969da'"),'Same-name recolour phase changes label facts, not a stage constant');
assert.ok(source.includes('`${baseline}:src/plugins/git/mod/pulls.js`'),'Colour-mode before proof includes the old parser as well as renderer');
const noLabel=fixtureSpecs(true,false);
assert.deepEqual(noLabel.map(s=>s.labels),[['build'],['approved'],[],['review'],['ready'],['bug','enhancement'],[],['build']]);
assert.equal(noLabel.find(s=>s.n===166).kind,'ship','Screenshot regression has a live build owner without a managed label');
assert.equal(noLabel.find(s=>s.n===170).noAgent,true,'Plain repository/no-agent row remains represented');
assert.equal(noLabel.find(s=>s.n===171).color,'invalid','A real managed stage still covers neutral fallback');
assert.ok(source.includes("phase==='labelled'"),'Proof includes next label-bearing refresh restoring real Build');
assert.ok(source.includes('return {...pr,stage:facts.stage,labels:facts.labels}'),'Label assignment preserves existing tasks, checks, title and row identity');
const contextBody=source.match(/export const context=([^;]+);/)?.[1];assert.ok(contextBody);
const defaultSpecs=fixtureSpecs(false,false),fixtureTerminals=()=>defaultSpecs.map(s=>({address:(s.remote?'offline/':'')+'worker-'+s.n}));
const context=new Function('specs','terminals',`return ${contextBody}`)(defaultSpecs,fixtureTerminals);
assert.equal(context.links.find(link=>link.url.endsWith('/8')).terminal,'offline/worker-8','Disconnected fixture keeps its machine-qualified membership');
assert.equal(context.links.find(link=>link.url.endsWith('/8')).task,'offline/worker-8');
console.log('PASS exact native stage fixture cold/cached/baseline child contracts, both views at 100/130%, real width callback, no-label/ordinary-only/assigned-invalid-colour matrix and null/undefined mutation guards');

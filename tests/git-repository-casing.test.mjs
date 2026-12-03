// Existing read payloads carry display casing; identity keys/routes stay unchanged.
import assert from 'node:assert/strict';
import {rowHarness,find,nodes,words,t} from './support/git-row.mjs';
const h=await rowHarness({modules:{'aggregate.js':'src/plugins/git/mod/aggregate.js','plugins.js':{sidebarPanelEnabled:()=>true,pluginPullContext:()=>null,pluginEvent(){}}}}),p=h.panel,f=h.facts;
const repository='timurproko/myworkflows',canonical='timurproko/MyWorkflows';
const value={number:17,title:'Mixed-case repository',state:'OPEN',url:`https://github.com/${repository}/pull/17`,author:{login:'fixture'},statusCheckRollup:[]};
let calls=0;
const io=async(_cmd,args)=>{calls++;assert.ok(args.join(' ').includes('nameWithOwner'),'Casing shares the existing request');return {code:0,stdout:JSON.stringify({data:{repository:{nameWithOwner:canonical,pr17:value}}})};};
const read=await f.readTargetPulls(io,[17],repository,{skipList:true}),pr=read.get(17).row;
assert.equal(calls,1,'No display-specific request');assert.equal(pr.repositoryName,canonical);
assert.equal(f.cachedPull(io,repository.toUpperCase(),17),pr,'Case-only repository spelling shares the same fact cache');
assert.equal(f.repositoryLabel(repository,'other/Repo',canonical),canonical,'Wrong identities cannot provide a display name');
for(const state of ['open','closed']){
 const args=f.pullListArgs(state,repository);assert.ok(args.join(' ').includes('nameWithOwner'));
 const page=f.parsePullPage(JSON.stringify({data:{repository:{nameWithOwner:canonical,pullRequests:{nodes:[value],pageInfo:{hasNextPage:false,endCursor:null}}}}}));
 assert.equal(page.repositoryName,canonical);assert.equal(f.pullRow(page.pulls[0]).repositoryName,canonical);
}
const context={scope:'tasks:fixture',parent:'owner',stale:false,links:[
 {url:`https://github.com/timurproko/MyWorkflows/pull/17`,terminal:'one'},
 {url:`https://github.com/TIMURPROKO/myworkflows/pull/17`,terminal:'two'},
]};
const a=new h.AggregatePulls({shown:()=>false});a.currentContext=()=>context;a.sync(h.cx);p.aggregate=a;
assert.equal(a.entries.size,1,'Case-only task URLs deduplicate before display');
const entry=[...a.entries.values()][0];assert.equal(entry.link.repo,repository);assert.equal(entry.link.targets.length,2);
p.repo={name:repository};p.pulls={open:[],closed:[]};
assert.equal(p.repositoryDisplayName(repository),canonical,'URL casing is the fallback before GitHub facts');
entry.pr=pr;
for(const mode of ['ordinary','coordinator','held'])for(const state of ['open','closed']){
 p.view=state;p.context=mode==='ordinary'?'folder':'tasks:fixture';
 p.pulls={open:state==='open'?[pr]:[],closed:state==='closed'?[{...pr,state:'closed'}]:[]};
 p.agentPresentation={};
 const header=p.repositoryHeader(t,repository,p.context,2),label=p.repositoryNameLabel(repository,p.context);
 assert.ok(words(header).includes(canonical),`${mode} ${state}: canonical header`);
 assert.ok(find(header,`task-repo-count-${repository}`),'Count/control identity stays normalized');
 assert.equal(entry.link.repo,repository,'Render never changes identity');
 const sizes=p.repositoryNameSizes.get(label.attrs.id[0]);sizes.available=30;sizes.intrinsic=200;
 assert.equal(p.repositoryNameLabel(repository,p.context).attrs.tooltip[0],canonical,'Overflow tooltip follows display casing');
 assert.equal(p.repositoryDisplayText(`${repository}: read failed`),`${canonical}: read failed`);
 assert.ok(words(p.readNoticeFooter(t,[{id:'failure',repository,text:'Read failed',error:true}])).includes(`${canonical}: Read failed`),'Visible repository notices use the display name');
 assert.equal(calls,1,'Views, held presentation and tooltips never read');
}
// All-scope header-only pages can carry canonical names even without mounted PRs.
a.entries.clear();a.pages=new Map([[repository,{repositoryName:canonical}]]);p.repo=null;p.pulls={open:[],closed:[]};p.agentPresentation={};
assert.equal(p.repositoryDisplayName(repository),canonical);
// A display-only correction invalidates natural-width probes, not row/control IDs.
a.pages.get(repository).repositoryName='TimurProko/MyWorkflows';p.agentPresentation={};
const old=p.repositoryNameLabel(repository,'scope');a.pages.get(repository).repositoryName=canonical;p.agentPresentation={};const next=p.repositoryNameLabel(repository,'scope');
assert.equal(old.attrs.id[0],next.attrs.id[0]);assert.notEqual(nodes(old).find(n=>n.attrs.id?.[0]?.includes('-probe-')).attrs.id[0],nodes(next).find(n=>n.attrs.id?.[0]?.includes('-probe-')).attrs.id[0]);
console.log('PASS canonical GitHub casing, URL fallback, one case-insensitive group/route/cache, Open/Closed ordinary/coordinator/held headers/tooltips, header-only pages and no extra reads');

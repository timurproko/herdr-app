// Exercise the real Node adapter with synthetic machine APIs and marker paths only.
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {win32 as path} from 'node:path';
import {loadMod} from '../tools/plugin-harness.mjs';

const install='C:\\User\\.crew', core=path.join(install,'core'), main=path.join(core,'crew.mjs');
const child=dir=>path.join(dir,'coordinator'), marker=dir=>path.join(dir,'crew.json');
const inner=child(install), legacy=path.join(install,'home'), chosen='D:\\Chosen home', alias='D:\\Junction';
const outerMarker=marker(install), innerMarker=marker(inner), both=[outerMarker,innerMarker];
const revision='a'.repeat(64), choiceToken='b'.repeat(64);
const absent={status:2,stdout:'',stderr:'crew: No crew home yet. Run `crew init` once.'};
const invalid={code:'invalid-home',message:'Check the Crew home on this machine.'};
const ambiguous={code:'ambiguous-home',message:'Two Crew homes were found.'};
const fresh={code:'home-not-initialized',message:'Set up the Crew home first.'};

for(const {name,folder,markers=[],override,root,error,homeReply,inspectReply} of [
  {name:'unpacked',folder:inner,markers:[outerMarker],root:install},
  {name:'standalone',folder:chosen,markers:[marker(chosen)],root:chosen},
  {name:'legacy',folder:legacy,markers:[marker(legacy)],root:legacy},
  {name:'standalone named coordinator',folder:inner,markers:[innerMarker],root:inner},
  {name:'inner has its own coordinator child',folder:inner,markers:[...both,child(inner)],root:install},
  {name:'two intact, selected from outside',folder:inner,markers:both,error:ambiguous},
  {name:'two intact, cwd inside inner',folder:inner,markers:both,error:ambiguous},
  {name:'outer missing tasks plus intact inner',folder:inner,markers:both,error:ambiguous},
  {name:'no candidate',folder:inner,error:invalid},
  {name:'explicit plain',override:chosen,folder:child(chosen),root:chosen},
  {name:'explicit inner over both markers',override:inner,folder:inner,markers:both,root:inner},
  {name:'explicit junction',override:alias,folder:child(alias),root:alias},
  {name:'explicit missing',override:chosen,homeReply:absent,error:invalid},
  {name:'fresh machine',homeReply:absent,error:fresh},
  {name:'unreachable project remote',folder:inner,markers:[outerMarker],root:install},
  {name:'old failed task without hc',folder:inner,markers:[outerMarker],root:install},
  {name:'incomplete only home',folder:inner,markers:[outerMarker],root:install,inspectReply:{status:2},error:invalid},
  {name:'bad inspection',folder:legacy,markers:[marker(legacy)],root:legacy,inspectReply:{status:0,stdout:'not JSON'},error:invalid},
  {name:'refused inspection',folder:legacy,markers:[marker(legacy)],root:legacy,inspectReply:{status:0,stdout:'{"version":1,"ok":false}'},error:invalid},
  {name:'timeout',homeReply:{...absent,error:Error('timeout')},error:invalid},
  {name:'damaged registry',homeReply:{...absent,stderr:'crew: invalid registry'},error:invalid},
  {name:'relative folder',folder:'relative',error:invalid},
]) {
  const calls=[], checked=[];
  const replies={
    '--capabilities':{capability:'dispatch',explicitHome:true,actions:['read','catalog','preview','apply','restore'],coordinator:['inspect','plan','launch']},
    read:{policy:{global:{},coordinators:[],coordinatorLaunch:{preferred:{harness:'pi',model:'test',provider:'demo'},effort:'auto'}}}, catalog:{accounts:[],models:[
      {provider:'other',model:'test',displayName:'Wrong provider'},
      {provider:'demo',model:'test',displayName:'Named Choice'}]}, inspect:{running:{state:'inactive'}},
    plan:{running:{state:'inactive'},mode:'managed',candidates:[{harness:'pi',model:'test',provider:'demo',status:'next'}],next:0,choiceToken},
  };
  const spawnSync=(_exe,[script,...args])=>{
    assert.equal(script,main,name);
    if(args[0]==='home'){
      calls.push('home');assert.deepEqual(args,['home'],name); // never --ensure
      return homeReply??{status:0,stdout:folder.replaceAll('\\','/')+'\n'};
    }
    const verb=args[0]==='coordinator'?args[1]:args[2];
    calls.push(verb);
    assert.ok(Object.hasOwn(replies,verb),name);
    if(verb!=='--capabilities')assert.equal(args[args.indexOf('--home')+1],root,name);
    if(verb==='inspect' && inspectReply)return inspectReply;
    return {status:0,stdout:JSON.stringify({version:1,ok:true,revision,...replies[verb]})};
  };
  const existsSync=file=>{
    if(file===core || file===main)return true;
    checked.push(file);
    return markers.includes(file);
  };
  const host={exec:async (cmd,[flag,source,sep,...args],options)=>{
    assert.equal(cmd,'node');assert.equal(options.on,'peer');
    let stdout;
    const modules={'node:os':{homedir:()=>path.dirname(install)},'node:path':path,'node:fs':{existsSync},'node:child_process':{spawnSync}};
    const exit=code=>{throw {code};};
    const process={exit,argv:['node',...args],env:{CREW_HOME:override},stdout:{write:text=>stdout=text}};
    try{vm.runInNewContext(source,{require:key=>modules[key],process});}
    catch(e){if(Number.isInteger(e.code))return {code:e.code};throw e;}
    return {code:0,stdout};
  }};
  const {modelClient}=await loadMod({host,entry:`export {modelClient} from './plugins/crew/models-command.js';`});
  const page=modelClient('peer',()=>true), start=modelClient('peer',()=>true);
  const probe=['--capabilities','home',...(root?['inspect']:[])];
  if(error){
    await assert.rejects(page.load(),error,name);
    const plan=start.startPlan(()=>assert.fail(name));
    await assert.rejects(plan,error,name);
    assert.equal(page.home,undefined);assert.equal(start.home,undefined);
    assert.deepEqual(calls,[...probe,...probe],name);
  }else{
    await page.load();await page.load();
    const managed=await start.startPlan(detail=>{assert.equal(detail,'Demo Named Choice · Pi · Provider login · Auto');return true;});
    assert.equal(page.home,root,name);assert.equal(managed.home,root,name);assert.equal(start.folder,folder,name);
    const load=['read','catalog','inspect','plan'];
    assert.deepEqual(calls,[...probe,'read','catalog','plan',...load,...probe,'plan','read','plan'],name);
    // Neither unavailable catalog data nor an old display name gates a provider login.
    replies.plan.revision='c'.repeat(64);
    replies.read.revision=replies.plan.revision;
    for(const catalog of [replies.catalog,{ok:false,error:{code:'offline'}}]){
      replies.catalog=catalog;calls.length=0;
      const launch=await start.startPlan(detail=>{assert.equal(detail,'Demo Test · Pi · Provider login · Auto');return true;});
      assert.equal(launch.revision,replies.plan.revision);
      assert.deepEqual(calls,[...probe,'plan','read','plan'],'No catalog round trip on the launch path');
    }
    replies.plan.candidates=[{harness:'claude',accountRef:'saved',model:'opus',status:'next'}];
    replies.read.policy.coordinatorLaunch.preferred=replies.plan.candidates[0];
    replies.catalog={revision,accounts:[]};
    await assert.rejects(start.startPlan(()=>assert.fail('Claude still requires fresh accounts')),{code:'stale-revision'});
  }
  const allowed=override || homeReply || !path.isAbsolute(folder)?[]:[marker(folder),child(folder),marker(path.dirname(folder))];
  assert.ok(checked.every(file=>allowed.includes(file)),name);
}
// Hold the reads until every independent command has been dispatched.
const {modelClient}=await loadMod({host:{},entry:`export {modelClient} from './plugins/crew/models-command.js';`});
const pending=[],release=[];
const sample={version:1,ok:true,revision};
const results={read:{policy:{global:{},coordinators:[]}},catalog:{models:[],accounts:[]},plan:{mode:'legacy',candidates:[]},inspect:{running:{state:'inactive'}}};
const client=modelClient('peer',()=>true,async(_machine,_current,args)=>{
  assert.ok(!args.includes('--refresh'));
  if(args.includes('--capabilities'))return {root:chosen,inspection:{...sample,...results.inspect},reply:{...sample,
    capability:'dispatch',explicitHome:true,actions:['read','catalog','preview','apply'],coordinator:['inspect','plan','launch']}};
  const verb=args[0]==='coordinator'?args[1]:args[2];pending.push(verb);
  await new Promise(resolve=>release.push(resolve));
  return {root:chosen,reply:{...sample,...results[verb]}};
});
for(const expected of [['read','catalog','plan'],['read','catalog','inspect','plan']]){
  const reading=client.load();await new Promise(resolve=>setImmediate(resolve));
  assert.deepEqual(pending.splice(0),expected);
  release.splice(0).reverse().forEach(fn=>fn());await reading;
}
console.log('PASS: passive parallel Crew reads, one initial inspection, home markers, ambiguity, first launch and unrelated project/task isolation');

// Exercise the actual Node adapter, with synthetic machine APIs only.
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {win32 as path} from 'node:path';
import {loadMod} from '../tools/plugin-harness.mjs';

const install='C:\\User\\.crew', revision='a'.repeat(64), choiceToken='b'.repeat(64);
const inner=path.join(install,'coordinator'), legacy=path.join(install,'home'), chosen='D:\\Chosen home';
for(const [override,folder,root,initialized,invalid] of [
  [null,inner,install,[install]],
  [null,inner,install,[install,inner]], // outside both homes
  [null,inner,inner,[install,inner]], // same launch folder, cwd inside inner home
  [null,inner,install,[inner]], // outer missing tasks/; never select the intact inner home
  [null,'D:\\coordinator','D:\\coordinator',['D:\\coordinator']],
  [null,legacy,legacy,[legacy]], [null,legacy,legacy,[]],
  [chosen,path.join(chosen,'coordinator'),chosen,[chosen]],
  [inner,inner,inner,[install,inner]], [inner,inner,inner,[install]],
  [null,null,null,[],'no-home'], [chosen,null,null,[],'no-home'],
  [null,inner,null,[inner],'damaged'], // project list also returns home-missing for a missing tasks/
  [null,null,null,[],'timeout'], [null,null,null,[],'bad-json'], [null,null,null,[],'other-refusal'],
  [null,legacy,install,[install],'inconsistent-folder'],
  ...['failure','malformed', 'missing', 'relative','version','refused','capability'].map(reason=>[null,inner,install,[install],reason]),
]) {
  const calls=[];
  const replies={
    '--capabilities':{capability:'dispatch',explicitHome:true,actions:['read','catalog','preview','apply','restore'],coordinator:['inspect','plan','launch']},
    read:{policy:{global:{},coordinators:[]}}, catalog:{accounts:[],models:[]}, inspect:{running:{state:'inactive'}},
    plan:{running:{state:'inactive'},mode:'managed',candidates:[{harness:'pi',model:'test',provider:'demo',status:'next'}],next:0,choiceToken},
  };
  const spawnSync=(_exe,[main,...args])=>{
    assert.equal(main,path.join(install,'core','crew.mjs'));
    calls.push(args);
    if(args[0]==='project'){
      assert.deepEqual(args,['project','list','--json']);
      if(!root)return {status:2,stdout:invalid==='bad-json'?'not JSON':JSON.stringify({
        capability:'project-kinds',version:1,ok:false,home:null,error:{code:'home-missing'},
      })};
      if(invalid==='failure')return {status:1};
      const listing={capability:'project-kinds',version:1,ok:true,home:root.replaceAll('\\','/')};
      if(invalid==='missing')delete listing.home;
      if(invalid==='relative')listing.home='relative';
      if(invalid==='version')listing.version=2;
      if(invalid==='refused')listing.ok=false;
      if(invalid==='capability')listing.capability='other';
      return {status:0,stdout:invalid==='malformed'?'not JSON':JSON.stringify(listing)};
    }
    if(args[0]==='home'){
      assert.deepEqual(args,['home']); // no --ensure
      if(!folder)return {status:invalid==='timeout'?'ETIMEDOUT':2,stdout:'',
        stderr:invalid==='other-refusal'?'crew: damaged registry':'crew: No crew home yet. Run `crew init` once.'};
      return {status:0,stdout:folder.replaceAll('\\','/')+'\n'};
    }
    const verb=args[0]==='coordinator'?args[1]:args[2], target=args[args.indexOf('--home')+1];
    if(verb!=='--capabilities')assert.equal(target,root);
    if(verb==='inspect' && !initialized.includes(target))
      return {status:1,stdout:JSON.stringify({version:1,ok:false,error:{code:'home-not-initialized'}})};
    assert.ok(replies[verb]);
    return {status:0,stdout:JSON.stringify({version:1,ok:true,revision,...replies[verb]})};
  };
  const host={exec:async (cmd,[flag,source,sep,...args],options)=>{
    assert.equal(cmd,'node');assert.equal(options.on,'peer');
    let stdout;
    const execFile=(exe,argv,opts,done)=>{
      const result=spawnSync(exe,argv,opts);
      queueMicrotask(()=>done(result.status?{code:result.status}:null,result.stdout,result.stderr));
    };
    const modules={'node:os':{homedir:()=>path.dirname(install)},'node:path':path,'node:fs':{existsSync:()=>true},'node:child_process':{spawnSync,execFile}};
    const exit=code=>{throw {code};};
    const process={exit,argv:['node',...args],env:{CREW_HOME:override},stdout:{write:text=>stdout=text}};
    try{await vm.runInNewContext(source,{require:key=>modules[key],process});}
    catch(e){if(Number.isInteger(e.code))return {code:e.code};throw e;}
    return {code:process.exitCode??0,stdout};
  }};
  const {modelClient}=await loadMod({host,entry:`export {modelClient} from './plugins/crew/models-command.js';`});
  const page=modelClient('peer',()=>true), start=modelClient('peer',()=>true);
  const verbs=()=>calls.map(a=>a[0]==='config'?a[2]:a[1]??a[0]);
  const probes=['--capabilities','list','home'];
  if(!invalid)probes.push('inspect');
  if(invalid==='no-home' && !override){
    await assert.rejects(page.load(),{code:'home-not-initialized',message:'Set up the Crew home first.'});
    assert.equal(await start.startPlan(()=>assert.fail('No launch choice')),null);
    assert.deepEqual(verbs(),[...probes,...probes]);
    continue;
  }
  if(invalid || !initialized.includes(root)){
    const refusal={code:'invalid-home',message:'Check the Crew home on this machine.'};
    await assert.rejects(page.load(),refusal);
    await assert.rejects(start.startPlan(()=>assert.fail('No launch choice')),refusal);
    assert.equal(page.home,undefined);assert.equal(start.home,undefined);
    assert.deepEqual(verbs(),[...probes,...probes]);
    continue;
  }
  await page.load();await page.load();
  assert.deepEqual(verbs().slice(0,probes.length+1),[...probes,'read']);
  const before=calls.length, managed=await start.startPlan(()=>true);
  assert.deepEqual(verbs().slice(before,before+probes.length+1),[...probes,'plan']);
  assert.equal(page.home,root);assert.equal(managed.home,page.home);assert.equal(start.folder,folder);
  for(const name of ['project','home'])assert.equal(calls.filter(args=>args[0]===name).length,2,'one passive resolution per client');
}
console.log('PASS: passive Crew-selected home shared by Models and Start, including overrides and legacy layouts');

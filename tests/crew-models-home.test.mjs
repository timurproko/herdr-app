// Exercise the actual Node adapter, with synthetic machine APIs only.
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {win32 as path} from 'node:path';
import {loadMod} from '../tools/plugin-harness.mjs';

const install='C:\\User\\.crew', revision='a'.repeat(64), choiceToken='b'.repeat(64);
const inner=path.join(install,'coordinator'), legacy=path.join(install,'home'), chosen='D:\\Chosen home';
const alias='D:\\Junction', absent='crew: No crew home yet. Run `crew init` once.';
const tasks=Array.from({length:500},(_,id)=>({id,project:'private-task-'+ 'x'.repeat(530)}));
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
  [alias,path.join(alias,'coordinator'),install,[install]],
  [null,inner,null,[inner],'damaged'],
  [null,null,null,[],'timeout'], [null,null,null,[],'bad-json'], [null,null,null,[],'other-refusal'],
  [null,legacy,install,[install],'inconsistent-folder'],
  ...['failure','malformed','missing','relative','version','view'].map(reason=>[null,inner,install,[install],reason]),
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
    if(args[0]==='status'){
      assert.deepEqual(args,['status','--json','--view','fleet']); // no PR discovery or project listing
      if(!root)return {status:2,stdout:invalid==='bad-json'?'not JSON':'',stderr:absent};
      if(invalid==='failure')return {status:1};
      const fleet={view:{name:'fleet',version:1},home:(override??root).replaceAll('\\','/'),tasks};
      if(invalid==='missing')delete fleet.home;
      if(invalid==='relative')fleet.home='relative';
      if(invalid==='version')fleet.view.version=2;
      if(invalid==='view')fleet.view.name='other';
      return {status:0,stdout:invalid==='malformed'?'not JSON':JSON.stringify(fleet)};
    }
    if(args[0]==='home'){
      assert.deepEqual(args,['home']); // no --ensure
      if(!folder)return {status:invalid==='timeout'?'ETIMEDOUT':2,stdout:'',
        stderr:invalid==='other-refusal'?'crew: damaged registry':absent};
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
      if(argv.includes('status')){
        assert.ok(argv.includes('--permission') && !argv.some(a=>a.startsWith('--allow-fs-write')));
        assert.equal(opts.env.CREW_HOME,override);
        assert.ok(!opts.env.CREW_TERMINAL && !opts.env.HC_TERMINAL_ID);
        argv=argv.slice(argv.indexOf('status')-1);
      }
      const result=spawnSync(exe,argv,opts);
      assert.ok(!result.stdout || result.stdout.length<=opts.maxBuffer);
      queueMicrotask(()=>done(result.status?{code:result.status}:null,result.stdout,result.stderr));
    };
    const realpathSync=p=>path.normalize(p).replace(alias,path.normalize(p)===alias?install:install.toUpperCase());
    const modules={'node:os':{homedir:()=>path.dirname(install)},'node:path':path,'node:fs':{existsSync:()=>true,realpathSync},'node:child_process':{spawnSync,execFile}};
    const exit=code=>{throw {code};};
    const process={exit,argv:['node',...args],platform:'win32',allowedNodeEnvironmentFlags:new Set(['--permission']),
      env:{CREW_HOME:override,CREW_TERMINAL:'owner',HC_TERMINAL_ID:'owner'},stdout:{write:text=>stdout=text}};
    try{await vm.runInNewContext(source,{require:key=>modules[key],process});}
    catch(e){if(Number.isInteger(e.code))return {code:e.code};throw e;}
    assert.ok(!stdout?.includes('private-task-'));
    return {code:process.exitCode??0,stdout};
  }};
  const {modelClient}=await loadMod({host,entry:`export {modelClient} from './plugins/crew/models-command.js';`});
  const page=modelClient('peer',()=>true), start=modelClient('peer',()=>true);
  const verbs=()=>calls.map(a=>a[0]==='config'?a[2]:a[0]==='coordinator'?a[1]:a[0]);
  const probes=['--capabilities','status','home'];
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
  for(const name of ['status','home'])assert.equal(calls.filter(args=>args[0]===name).length,2,'one passive resolution per client');
}
console.log('PASS: passive Crew-selected home shared by Models and Start, including overrides and legacy layouts');

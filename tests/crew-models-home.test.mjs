// Exercise the actual Node adapter, with synthetic machine APIs only.
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {win32 as path} from 'node:path';
import {loadMod} from '../tools/plugin-harness.mjs';

const install='C:\\User\\.crew', revision='a'.repeat(64), choiceToken='b'.repeat(64);
for(const [override,root,nested,ambiguous] of [
  ['D:\\Chosen home','D:\\Chosen home',true],
  ['D:\\coordinator','D:\\coordinator',false],
  [null,install,true], [null,install+'\\home',false], [null,'D:\\coordinator',false],
  [null,install,true,true], // both the default and its launch folder are homes
]) {
  const folder=nested?path.join(root,'coordinator'):root, calls=[];
  const replies={
    '--capabilities':{capability:'dispatch',explicitHome:true,actions:['read','catalog','preview','apply','restore'],coordinator:['inspect','plan','launch']},
    read:{policy:{global:{},coordinators:[]}}, catalog:{accounts:[],models:[]}, inspect:{running:{state:'inactive'}},
    plan:{running:{state:'inactive'},mode:'managed',candidates:[{harness:'pi',model:'test',provider:'demo',status:'next'}],next:0,choiceToken},
  };
  const spawnSync=(_exe,[main,...args])=>{
    assert.equal(main,path.join(install,'core','crew.mjs'));
    calls.push(args);
    if(args[0]==='home'){
      assert.deepEqual(args,['home']); // no --ensure
      return {status:0,stdout:folder.replaceAll('\\','/')+'\n'};
    }
    const verb=args[0]==='coordinator'?args[1]:args[2], target=args[args.indexOf('--home')+1];
    if(verb==='inspect' && target!==root){
      assert.equal(target,nested?folder:path.dirname(folder));
      if(!ambiguous)return {stdout:JSON.stringify({version:1,ok:false,error:{code:'home-not-initialized'}})};
    } else if(verb!=='--capabilities')assert.equal(target,root);
    assert.ok(replies[verb]);
    return {stdout:JSON.stringify({version:1,ok:true,revision,...replies[verb]})};
  };
  const host={exec:async (cmd,[flag,source,sep,...args],options)=>{
    assert.equal(cmd,'node');assert.equal(options.on,'peer');
    let stdout;
    const modules={'node:os':{homedir:()=>path.dirname(install)},'node:path':path,'node:fs':{existsSync:()=>true},'node:child_process':{spawnSync}};
    const exit=code=>{throw {code};};
    try{vm.runInNewContext(source,{require:key=>modules[key],process:{exit,argv:['node',...args],env:{CREW_HOME:override},stdout:{write:text=>stdout=text}}});}
    catch(e){if(Number.isInteger(e.code))return {code:e.code};throw e;}
    return {code:0,stdout};
  }};
  const {modelClient}=await loadMod({host,entry:`export {modelClient} from './plugins/crew/models-command.js';`});
  const page=modelClient('peer',()=>true), start=modelClient('peer',()=>true);
  if(ambiguous){
    const refusal={code:'ambiguous-home',message:'Two Crew homes were found.'};
    await assert.rejects(page.load(),refusal);
    await assert.rejects(start.startPlan(()=>assert.fail('No launch choice')),refusal);
    assert.equal(page.home,undefined);assert.equal(start.home,undefined);
    const probes=['--capabilities','home','inspect','inspect'];
    assert.deepEqual(calls.map(a=>a[0]==='config'?a[2]:a[1]??a[0]),[...probes,...probes]);
    continue;
  }
  await page.load();await page.load();
  const managed=await start.startPlan(()=>true);
  assert.equal(page.home,root);assert.equal(managed.home,page.home);assert.equal(start.folder,folder);
  assert.equal(calls.filter(args=>args[0]==='home').length,2,'one passive resolution per client');
}
console.log('PASS: passive Crew-selected home shared by Models and Start, including overrides and legacy layouts');

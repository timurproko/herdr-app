import assert from 'node:assert/strict';
import {loadMod} from '../tools/plugin-harness.mjs';

const state=new Map(), profileKey='custom.profiles:"remote"';
const config={version:1,overrides:{native:{show:false}},custom:[
  {key:'one',command:'C:/cli/PI.cmd',name:'Custom',args:['--resume']},
  {key:'two',command:'C:/cli/PI.cmd',name:'Legacy',args:['--resume'],firstmate:true},
  {key:'other',command:'more-cli',name:'More'}, {key:'shell',command:'bash',name:'Shell'}]};
state.set(profileKey,structuredClone(config));
let change=false;
const profiles=await loadMod({host:{shared:k=>state.get(k),setShared:(k,v)=>state.set(k,v),
  knownAgents:async({on})=>on?[{key:'native',name:'Hidden',run:['codex'],installed:true}]:[],
  appHome:()=>'/fake',readTextFile:async()=>'/fake',exec:async(name,args,{on,read})=>{
    assert.equal(name,'node');assert.ok(read);
    const {commands}=JSON.parse(args.at(-1));
    const entries=Object.fromEntries(commands.map(({key,command})=>[key,{found:on?command!=='claude':command==='claude',run:[command]}]));
    if(change)state.get(profileKey).custom.pop();
    return {code:0,stdout:JSON.stringify({entries})};
  }},entry:'export * from "./profiles.js";'});
const installed=async machine=>JSON.parse(JSON.stringify(await profiles.installedProfiles(machine)));
assert.deepEqual((await installed('remote')).map(([id])=>id).sort(),['a1','codex','copilot','more-cli','opencode','pi']);
assert.deepEqual(state.get(profileKey),config);
assert.deepEqual(await installed(null),[['claude','Claude Code']]);
change=true;await assert.rejects(installed('remote'),/changed/);
console.log('PASS: installed profile scope, visibility, duplicate CLI, missing CLI and stale reads');

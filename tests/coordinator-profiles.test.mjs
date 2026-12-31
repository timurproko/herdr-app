import assert from 'node:assert/strict';
import {loadMod} from '../tools/plugin-harness.mjs';

const state=new Map(), profileKey='custom.profiles:"remote"';
const config={version:1,overrides:{native:{show:false}},custom:[
  {key:'one',command:'C:/cli/PI.cmd',name:'Custom',args:['--resume']},
  {key:'two',command:'C:/cli/PI.cmd',name:'Legacy',args:['--resume'],firstmate:true},
  ...['more-cli','lazygit','ssh','python','vim','bash'].map(command=>({key:command,name:command,command}))]};
state.set(profileKey,structuredClone(config));
let change=false;
const profiles=await loadMod({host:{shared:k=>state.get(k),setShared:(k,v)=>state.set(k,v),
  knownAgents:async({on})=>on?[{key:'native',name:'Hidden',run:['codex'],installed:true},{key:'native-2',name:'New agent',run:['new-agent'],installed:true}]:[],
  appHome:()=>'/fake',readTextFile:async()=>'/fake',exec:async(name,args,{on,read})=>{
    assert.equal(name,'node');assert.ok(read);
    const {commands}=JSON.parse(args.at(-1));
    const entries=Object.fromEntries(commands.map(({key,command})=>[key,{found:on?command!=='claude':command==='claude',run:[command]}]));
    if(change)state.get(profileKey).custom.pop();
    return {code:0,stdout:JSON.stringify({entries})};
  }},entry:'export * from "./profiles.js";'});
const installed=async machine=>JSON.parse(JSON.stringify(await profiles.installedProfiles(machine)));
assert.deepEqual((await installed('remote')).map(([id])=>id).sort(),['a1','codex','copilot','new-agent','opencode','pi']);
assert.deepEqual(state.get(profileKey),config);
assert.deepEqual(await installed(null),[['claude','Claude Code']]);
change=true;await installed('remote');assert.deepEqual(state.get(profileKey),config,'warm cache needs no probe');
await assert.rejects(profiles.installedProfiles('remote',true),/changed/);
console.log('PASS: installed profile scope, visibility, duplicate CLI, missing CLI and stale reads');

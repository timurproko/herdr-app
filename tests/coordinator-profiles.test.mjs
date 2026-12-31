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
  knownAgents:async({on})=>on?[
    {key:'native',name:'Hidden',run:['codex'],installed:true,icon:'codex.png',tint:false},
    {key:'native-2',name:'New agent',run:['new-agent'],installed:true},
    {key:'not-probed',name:'Claude',run:['claude'],installed:false,icon:'remote-crab.png',tint:false},
    {key:'native-pi',name:'Pi',run:['pi'],icon:'pi.svg',tint:true},
    {key:'duplicate',name:'Another Pi',run:['PI.exe'],icon:'other.svg',tint:true},
  ]:[{key:'local',name:'Local',run:['claude'],icon:'crab.png',tint:false}],
  appHome:()=>'/fake',readTextFile:async()=>'/fake',exec:async(name,args,{on,read})=>{
    assert.equal(name,'node');assert.ok(read);
    const {commands}=JSON.parse(args.at(-1));
    const entries=Object.fromEntries(commands.map(({key,command})=>[key,{found:on?command!=='claude':command==='claude',run:[command]}]));
    if(change)state.get(profileKey).custom.pop();
    return {code:0,stdout:JSON.stringify({entries})};
  }},entry:'export * from "./profiles.js";'});
const installed=machine=>profiles.installedProfiles(machine);
const remote=await installed('remote');
assert.deepEqual([...remote.entries.keys()].sort(),['a1','codex','copilot','new-agent','opencode','pi']);
assert.deepEqual({...remote.icons.get('codex')},{icon:'codex.png',tint:false});
assert.deepEqual({...remote.icons.get('pi')},{icon:'pi.svg',tint:true});
assert.equal(remote.icons.get('claude').icon,'remote-crab.png','An unconfirmed CLI still has its native glyph');
assert.equal(profiles.cachedProfiles('remote').find(p=>p.key==='one').icon,'pi.svg');
assert.equal(remote.icons.has('copilot'),false);
assert.deepEqual(state.get(profileKey),config);
const local=await installed(null);
assert.deepEqual(Object.fromEntries(local.entries),{claude:'Claude Code'});
assert.equal(local.icons.get('claude').icon,'crab.png');
change=true;await installed('remote');assert.deepEqual(state.get(profileKey),config,'warm cache needs no probe');
await assert.rejects(profiles.installedProfiles('remote',true),/changed/);
console.log('PASS: installed profile scope, visibility, duplicate CLI, missing CLI and stale reads');

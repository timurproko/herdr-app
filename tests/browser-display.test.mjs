import assert from 'node:assert/strict';import {createRequire} from 'node:module';
import {DisplayPreferences,DISPLAY_KEY,QUALITY,ZOOMS} from '../src/plugins/browser/mod/display.js';
const require=createRequire(import.meta.url),{capturePlan}=require('../src/services/browser/capture.cjs'),{jpegSize}=require('../src/services/browser/frames.cjs');
const map=new Map(),store={getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)},p=new DisplayPreferences(store);
assert.deepEqual(p.get('a'),{zoom:1,quality:'medium'});p.set('a',{zoom:1.25,quality:'low'},true);assert.deepEqual(p.get('new'),{zoom:1,quality:'low'});p.set('b',{zoom:1.5,quality:'max'},true);assert.equal(p.get('a').quality,'low');assert.equal(new DisplayPreferences(store).get('b').zoom,1.5);assert.equal(p.get('new').quality,'max');p.set('a',{zoom:.75,quality:'low'});assert.equal(p.get('new').quality,'max','Zoom changes do not replace remembered Quality');
for(let i=0;i<300;i++)p.set('p'+i,{zoom:1,quality:'high'});assert.equal(Object.keys(JSON.parse(map.get(DISPLAY_KEY)).tabs).length,256);
assert.equal(p.showFps(),false);assert.equal(p.setShowFps(true),true);assert.equal(new DisplayPreferences(store).showFps(),true);p.set('later',{zoom:1,quality:'low'});assert.equal(p.showFps(),true,'Quality does not clear client-wide FPS');assert.equal(p.setShowFps(false),true);assert.equal(p.showFps(),false);
map.set(DISPLAY_KEY,'{"version":9,"tabs":{}}');assert.equal(p.set('x',{zoom:1,quality:'high'}),false);assert.equal(map.get(DISPLAY_KEY),'{"version":9,"tabs":{}}','Unsupported store is never rewritten');
assert.equal(p.set('x',{zoom:99,quality:'high'}),false);assert.equal(p.setShowFps(true),false,'Future records cannot be rewritten by FPS');
for(const zoom of ZOOMS)for(const quality of QUALITY){const r=capturePlan({width:1280,height:720,zoom,quality},2);assert.equal(r.width,Math.floor(1280/zoom));assert.ok(r.maxWidth<=4096);assert.ok(r.maxHeight<=4096);assert.equal(r.quality,quality);}
assert.equal(capturePlan({width:1280,height:720},2).maxWidth,2560);assert.throws(()=>capturePlan({width:1280,height:720,quality:'__proto__'}));
const jpg=Buffer.from([255,216,255,192,0,17,8,2,208,5,0,3,1,17,0,2,17,0,3,17,0,255,217]);assert.deepEqual(jpegSize(jpg),{width:1280,height:720});assert.equal(jpegSize(Buffer.from('not jpeg')),null);
let live;const bridge={read:()=>live,write:r=>live=r},stale={getItem:()=>null,setItem(){}};const first=new DisplayPreferences(stale,bridge);first.set('one',{zoom:1.25,quality:'low'},true);assert.deepEqual(new DisplayPreferences(stale,bridge).get('new'),{zoom:1,quality:'low'},'Shared revision overcomes older per-context Storage snapshot');
first.setShowFps(true);assert.equal(new DisplayPreferences(stale,bridge).showFps(),true,'Another existing tab reads the same global flag');assert.equal(first.get('new').quality,'low');
live={version:9,tabs:{}};assert.equal(first.set('future',{zoom:1,quality:'low'},true),false);assert.equal(live.version,9,'A future shared format cannot be downgraded by an older local cache');
console.log('PASS per-tab display persistence, new-tab remembered Quality, bounds, capture/zoom separation and JPEG dimensions');

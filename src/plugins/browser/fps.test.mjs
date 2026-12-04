import assert from 'node:assert/strict';
import {FrameRate} from './mod/fps.js';
const fps=new FrameRate(0);
assert.equal(fps.value(0),0);assert.equal(fps.add('1',0),true);assert.equal(fps.add('1',250),false);
assert.equal(fps.add('2',250),true);assert.equal(fps.value(250),4);
for(let n=2;n<=12;n++)fps.add(String(n+1),n*250);
assert.equal(fps.value(3000),4);assert.equal(fps.value(5001),0,'idle decays, no target FPS');
fps.reset(5002);assert.equal(fps.value(6000),0);fps.add('new',6000);fps.add('next',6500);assert.equal(fps.value(6500),2);
assert.equal(fps.value(6400),2,'backwards wall clock never inflates FPS');
for(let n=0;n<1000;n++)fps.add('bounded'+n,6501+n);assert.ok(fps.times.length<=256);
const unavailable='— fps',label='Displayed frames per second unavailable: host provides no presentation feedback.';
for(const identity of ['same','same','stale','fallback','hidden','new-generation']){fps.add(identity,8000);assert.equal(fps.displayText(),unavailable);assert.equal(fps.displayLabel(),label);}
assert.ok(fps.total>0);fps.reset(9000);assert.equal(fps.displayText(),unavailable,'A new generation cannot turn missing presentation feedback into zero displayed FPS');fps.value(20000);assert.equal(fps.displayText(),unavailable,'Idle diagnostic decay is not a displayed-frame observation');
console.log('PASS private publication diagnostics and explicit unavailable presentation across receipt/duplicate/stale/hidden/fallback/idle/generation activity');

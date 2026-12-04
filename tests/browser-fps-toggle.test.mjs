import assert from 'node:assert/strict';
import {browserView} from './support/browser-view.mjs';
const every=[],after=[];const timer={every(ms,fn){every.push({ms,fn});return {cancel(){}}},after(ms,fn){after.push({ms,fn});return {cancel(){}}}};
const {browser:b,cx}=await browserView({checking:()=>false},{timer,spawn(){}});
assert.equal(every.length,1,'Only the preexisting disable/focus safety timer is registered');
b.state='ready';let reads=0;const display=b.fps.displayText.bind(b.fps);b.fps.displayText=()=>{reads++;return display();};b.fps.value=()=>{throw Error('Publication diagnostics must not supply displayed FPS');};every[0].fn(cx);assert.equal(reads,0,'Hidden readout does not run FPS refresh work');
b.preferences.showFps=()=>true;every[0].fn(cx);assert.equal(reads,1);assert.equal(every.length,1,'Enabling reuses safety callback, no FPS-only repeating task');
b.preferences.showFps=()=>false;every[0].fn(cx);assert.equal(reads,1);await b.close();
console.log('PASS default-off FPS has no dedicated repeating timer or hidden readout work');

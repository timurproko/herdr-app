// Shared by the opt-in native proof and its CI-safe production-model regression.
import assert from 'node:assert/strict';
export const fpsSourceProof=args=>args.includes('--fps-source')||args.includes('--fps-unavailable');
export function assertBrowserFpsFact(fact,{source=true,idle=false}={}){
 assert.ok(fact,'Browser must publish an FPS fact');
 if(!source){
  assert.equal(fact.rate,null);assert.equal(fact.text,'— fps');assert.equal(fact.label,'No Browser frame source is available.');return fact;
 }
 assert.equal(typeof fact.rate,'number');assert.ok(Number.isFinite(fact.rate)&&fact.rate>=0);
 assert.match(fact.text,/^\d+\.\d fps$/);assert.equal(fact.label,'Frames delivered to the view; on-screen rate may be lower.');
 if(idle){assert.equal(fact.rate,0);assert.equal(fact.text,'0.0 fps');}
 return fact;
}

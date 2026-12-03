import assert from 'node:assert/strict';
import {stageColor} from '../src/plugins/git/mod/label-colors.js';
import {rowHarness,find,t} from './support/git-row.mjs';
// Independent WCAG oracle, deliberately not imported from the implementation.
const rgb=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));
function light(channels){const [r,g,b]=channels.map(v=>v/255).map(v=>v>0.04045?Math.pow((v+0.055)/1.055,2.4):v/12.92);return .2126*r+.7152*g+.0722*b;}
const ratio=(a,b)=>{const x=light(a),y=light(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);};
for(const [input,expected]of [['#9a6700','#f6a400'],['#840479','#fb72ef'],['#1a7f37','#2ed45d'],['#000000','#999999'],['#ffffff','#ffffff']])assert.equal(stageColor(t,input),expected);
const hues=['#9a6700','#840479','#a3be00','#1a7f37','#0969da','#000000','#010101','#ffffff','#fefefe','#0000ff','#ff0000','#777777'];
for(const background of ['#191d28','#ffffff','#888888'])for(const raised of ['#2a2a2a','#eeeeee','#777777','#44444480'])for(const input of [...hues,null,undefined,'bad','#fff','#12345678',{},123]) {
 const theme={...t,background,raised};const result=stageColor(theme,input);assert.match(result,/^#[a-f\d]{6}$/i);
 const a=raised.length===9?parseInt(raised.slice(7),16)/255:1;
 const surface=rgb(raised).map((v,i)=>v*a+rgb(background)[i]*(1-a));
 assert.ok(ratio(rgb(result),surface)>=4.5,`${input} -> ${result} on ${raised}`);
 assert.equal(stageColor(theme,input),result,'Transform is deterministic');
}
for(const bad of [null,undefined,'bad','#fff'])assert.equal(stageColor(t,bad),t.foreground,'One neutral fallback, not stage-specific');
const h=await rowHarness(),p=h.panel;p.agentLinks.related=()=>({availability:'live',crew:{kind:'ship'}});p.aggregate.stageTarget=()=>({agent:{availability:'live'}});
for(const zoom of [1,1.3])for(const coordinator of [false,true])for(const ghost of [false,true])for(const name of ['Build','Review','Approved','Ready']) {
 h.setZoom(zoom);let previous;
 for(const color of ['9a6700','840479','a3be00','1a7f37','0969da']) {
  const pr=h.facts.pullRow({number:7,state:'OPEN',labels:[{name,color}]});if(coordinator)Object.assign(pr,{key:'owner/repo#7',repo:'owner/repo'});
  const row=p.pullRow(t,pr,ghost),chip=find(row,`${ghost?'swap-':''}pr-stage-${pr.key??7}`);
  assert.equal(chip.attrs.text_color[0],stageColor(t,'#'+color));assert.equal(chip.attrs.bg[0],t.raised);assert.equal(chip.attrs.border_1,undefined);assert.equal(chip.attrs.h[0],18);assert.equal(chip.attrs.px[0],6);
  assert.notEqual(chip.attrs.text_color[0],previous,'Same-name colour-only replacement changes presentation');previous=chip.attrs.text_color[0];
  if(ghost)assert.equal(chip.attrs.on_click,undefined);
 }
}
console.log('PASS stage tints, independent 4.5:1 contrast including extremes/alpha fill, neutral fallback and colour-only replacement across shared row variants');

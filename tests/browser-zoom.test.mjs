import assert from 'node:assert/strict';
import {loadMod} from '../tools/plugin-harness.mjs';
function el(asset){const n={attrs:{},kids:[]};let p;return p=new Proxy(n,{get:(n,k)=>k in n?n[k]:k==='when'?(yes,f)=>yes?f(p):p:k==='child'?c=>{n.kids.push(c);return p}:(...a)=>{n.attrs[k]=a;return p}})}
const {zoomRow}=await loadMod({mod:'custom-browser',host:{},modules:{'gpui-kit':{div:el,svg:el},'gpui-base':{h_flex:el,Input:{new:el}}},entry:'export {zoomRow} from "./zoom-row.js";'});
let plus=0,minus=0;const cx={stop_propagation(){}};
for(const value of ['50%','100%','200%']){const row=zoomRow({muted:'#888888',foreground:'#ffffff',hover:'#333333'},{id:'z',value,minusIcon:'minus.svg',plusIcon:'plus.svg',onMinus:()=>minus++,onPlus:()=>plus++});
 assert.equal(row.attrs.px[0],8);assert.equal(row.kids[1].attrs.w[0],44);for(const b of [row.kids[0],row.kids[2]]){assert.equal(b.attrs.size[0],24);assert.equal(b.attrs.rounded_full,undefined);assert.ok(b.attrs.hover);assert.equal(b.attrs.tab_index[0],0);}
 row.kids[2].attrs.on_click[0]({},cx);row.kids[0].attrs.on_key_down[0]({key:'enter'},cx);
}
assert.equal(plus,3);assert.equal(minus,3);
const off=zoomRow({},{id:'z',value:'50%',minus:false,minusIcon:'minus.svg',plusIcon:'plus.svg',onMinus:()=>minus++,onPlus(){}});off.kids[0].attrs.on_click[0]({},cx);assert.equal(minus,3);assert.equal(off.kids[0].attrs.tab_index[0],-1);
console.log('PASS standard Zoom buttons, left anchor, stable percent width, keyboard and disabled bounds');

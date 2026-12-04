// Real packaged Browser class with inert GPUI values; no app or process startup.
import {loadMod} from '../../tools/plugin-harness.mjs';
function element(){let value;return value=new Proxy({},{get:()=>()=>value});}
export async function browserView(host = {},context = {},modules = {}) {
  const mod=await loadMod({mod:'custom-browser',host:{
    shared:key=>key==='custom.plugins'?{browser:{enabled:true}}:0,
    checking:()=>true,settings:()=>({zoom:1}),window:()=>({platform:'windows'}),props:()=>({}),panes:()=>[],theme:()=>({}),...host,
  },modules:{'gpui-kit':{View:class{},div:element,image:element,svg:element},'gpui-base':{
    h_flex:element,v_flex:element,InputState:{new:()=>({set_value(){},value:()=>'',on(){},focus(){}})},Input:{new:element},
  },...modules},entry:"export {default as Browser} from './main.js';"});
  const cx={notify(){},stop_propagation(){},focus_handle:()=>({focus(){}}),timer:{after:(ms,fn)=>{const timer=setTimeout(fn,ms);return {cancel:()=>clearTimeout(timer)};}},...context};
  const browser=new mod.Browser();browser.init(null,cx);browser.state='ready';
  return {browser,cx};
}

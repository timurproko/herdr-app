// Standard menu icon controls; repeated steps deliberately keep the menu open.
import {div} from 'gpui-kit';
import {h_flex} from 'gpui-base';
import {U,iconButton,subtleActionFill} from './ui.js';
export function zoomRow(t,{id,value,onMinus,onPlus,minus=true,plus=true,minusIcon,plusIcon}){
  const button=(key,icon,available,action)=>iconButton(t,{id:`${id}-${key}`,icon,label:`${key==='minus'?'Decrease':'Increase'} page zoom`,available,color:t.muted??t.foreground,onClick:(_e,cx)=>action(cx)})
    .tab_index(available?0:-1).focus(s=>s.bg(subtleActionFill(t)))
    .on_key_down((e,cx)=>{if(available&&['enter','space',' '].includes(e.key)){cx.stop_propagation();action(cx);}});
  return h_flex().id(id).h(28).px(8).gap(4).items_center().text_size(U.font)
    .child(button('minus',minusIcon,minus,onMinus))
    .child(div().id(`${id}-value`).w(44).flex_none().flex().justify_center().child(value))
    .child(button('plus',plusIcon,plus,onPlus));
}

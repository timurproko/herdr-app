// Compact menu zoom controls. Repeated steps intentionally keep the owning menu open.
import {div,svg} from 'gpui-kit';
import {h_flex} from 'gpui-base';
import {U} from './ui.js';
export function zoomRow(t,{id,icon,value,onMinus,onPlus,minus=true,plus=true}){
  const button=(key,label,available,action)=>div().id(`${id}-${key}`).size(24).flex_none().rounded_full().flex().items_center().justify_center()
    .bg(t.hover).text_color(available?t.foreground:t.dim).role('button').accessibility_label(`${key==='minus'?'Decrease':'Increase'} page zoom`)
    .when(available,el=>el.cursor_pointer().hover(s=>s.bg(t.selected??t.hover)))
    .on_click((_e,cx)=>{cx.stop_propagation();if(available)action(cx);}).child(label);
  return h_flex().id(id).h(36).px(8).gap(8).items_center().text_size(U.font)
    .child(svg(icon).size(U.icon).flex_none().text_color(t.foreground)).child(div().flex_1().child('Zoom'))
    .child(button('minus','−',minus,onMinus))
    .child(div().w(44).flex_none().flex().justify_center().child(value))
    .child(button('plus','+',plus,onPlus));
}

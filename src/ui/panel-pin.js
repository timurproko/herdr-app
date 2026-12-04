import { svg } from 'gpui-kit';
import { Toggle } from 'gpui-base';
import { U, iconActionChrome } from './ui.js';
import { panelTab, panelPinned, togglePanelPin } from './panel-state.js';

export function panelPin(t,{id,enabled}) {
  const tab = panelTab(), pinned = panelPinned(), active = Boolean(enabled && (tab || pinned));
  return iconActionChrome(t, Toggle.new(id).pressed(pinned).size(U.insetControl).flex_none().flex().items_center().justify_center(),
    {id,target:U.insetControl,enabled:active,pressed:pinned,edge:'panel'})
    .accessibility_label(pinned ? 'Unpin right sidebar' : 'Pin right sidebar')
    .disabled(!active).bg('#00000000').text_color(pinned ? t.foreground : t.dim)
    .on_mouse_down('left',(_e,cx)=>cx.stop_propagation())
    .on_change((on,cx)=>{cx.stop_propagation();if(active && on !== pinned && !togglePanelPin(tab,on))cx.notify?.();})
    .child(svg('mods/custom-workspace-chrome/panel-pin.svg').size(U.smallIcon));
}

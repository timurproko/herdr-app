import { svg } from 'gpui-kit';
import { Toggle } from 'gpui-base';
import { U } from './ui.js';
import { changePanel, panelAvailable, panelSnapshot, panelTab } from './panel-state.js';

export function panelToggle(t, {enabled = true} = {}) {
  const active = enabled && panelAvailable(), tab = panelTab();
  return Toggle.new('panel-files').pressed(active && Boolean(panelSnapshot()?.open))
    .size(U.control).flex_none().flex().items_center().justify_center().rounded(U.radius)
    .disabled(!active).text_color(active ? t.muted : t.dim).opacity(active ? 1 : 0.45)
    .accessibility_label('Toggle right sidebar')
    .when(active, el => el.cursor_pointer().hover(el => el.bg(t.hover).text_color(t.foreground)))
    // This lives in a window-drag block, even when disabled.
    .on_mouse_down('left', (_e,cx) => cx.stop_propagation())
    .on_change((open,cx) => { cx.stop_propagation(); if (active) changePanel({open},tab); })
    .child(svg('mods/custom-workspace-chrome/sidebar-right.svg').size(U.icon));
}

// Pure account-style choice presentation. Callers own loading, scope and selection.
import { div, svg } from 'gpui-kit';
import { U, PILL, menuSurface, menuWidth, menuRow, dropdown, pillTrigger, pillMenu } from './ui.js';

export function choiceDropdown(t, { id, popupId = `${id}-popup`, label, content, open, focus, onOpen,
  rows = [], index = 0, keyboard = false, onKeyDown, messages = [], edge = false, compact = false, trigger: customTrigger = null, keyContext = null, keyActions = [], menuId = `${id}-menu`, onMenuSize = null }) {
  const trigger = (customTrigger ?? pillTrigger(t, id, { label, open, children: content, chevronSize: 12 }))
    // Notice cards have a 20px inline/icon row, not the account control's 28px pill.
    .when(compact, el => el.h(20))
    .when(edge, el => el.mr(-PILL.inset))
    // Native Popover opens on its wrapper's left mouse-down; let that press bubble.
    .on_mouse_down('right', (_e, cx) => cx.stop_propagation());
  const menu = menuWidth(menuSurface(t)).id(menuId).max_h(280).flex().flex_col().overflow_y_scroll().track_focus(focus)
    .on_key_down(onKeyDown).when(Boolean(keyContext), el => el.key_context(keyContext))
    .when(Boolean(onMenuSize), el => el.on_size_change(onMenuSize))
    .children(messages.map(message => div().px(8).py(6).text_color(t.muted).child(message)))
    .children(rows.map((row, at) => menuRow(t, { ...row, highlighted: keyboard && at === index,
      trailing: div().size(U.smallIcon).flex_none()
        .when(Boolean(row.selected && row.selectedIcon), el => el.child(svg(row.selectedIcon).size(U.smallIcon))) })));
  // Native menu keys may be actions rather than raw key events. Callers declare
  // their scoped bindings; presentation and the single key handler stay shared.
  for(const binding of keyActions)menu.on_action(binding.action,(_event,cx)=>{cx.stop_propagation();onKeyDown({key:binding.key},cx);});
  const popup = dropdown(popupId, trigger, pillMenu(menu), { above: true, open, focus, onOpen, openFill:t.hover });
  // Native Popover has no style box: put full-width layout on a real element.
  return customTrigger ? div().w_full().child(popup) : popup;
}

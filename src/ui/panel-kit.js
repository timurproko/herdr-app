// The panel kit: composite parts plugin panels and dialogs share (the Files and Git
// sidebars, the Usage dialog). Built from ui.js's basics (iconButton, menuRow, tag), which
// the whole app uses; Settings has its own kit (settings-kit.js).
import { div, svg } from 'gpui-kit';
import { h_flex, v_flex } from 'gpui-base';
import { U, WORKING_STATUS, spinner, menuSurface, menuWidth, menuHeading, menuRow, menuSeparator, MENU, menuFootprint, iconButton, iconActionChrome, dropdown, dropdownPlacement, pillTrigger, pillMenu, dialogSurface, dialogHeader, dialogBody, description, button } from './ui.js';
export { tag } from './ui.js';

// Usage and sidebar add actions share the same quiet row, not card styling.
export const SIDEBAR_FOOTER = Object.freeze({ inset: 8, left: 6, right: 7, gap: 6 });
export function sidebarFooterSurface(id, { panel = false } = {}) {
  return div().id(id).w_full().flex().items_center().px(SIDEBAR_FOOTER.inset - (panel ? 1 : 0))
    .when(panel, el => el.flex_none().py(4));
}
export const sidebarFooterContentWidth = (size, zoom = 1, panel = false) => size.width / (zoom > 0 ? zoom : 1) - 2 * (SIDEBAR_FOOTER.inset - (panel ? 1 : 0));
export function sidebarFooterRow(t, { id, label, open = false, width = null }) {
  return div().id(id).flex().w_full().h(U.control).pl(SIDEBAR_FOOTER.left).pr(SIDEBAR_FOOTER.right)
    .when(Number.isFinite(width) && width > 0, el => el.w(width))
    .gap(SIDEBAR_FOOTER.gap).items_center().rounded(U.radius).text_size(U.meta).text_color(t.muted)
    // Focus survives menu dismissal; it must not masquerade as pointer hover.
    .cursor_pointer().hover(el => el.bg(t.hover)).when(open, el => el.bg(t.hover))
    .role('button').accessibility_label(label);
}

// A hover card's body: rows of cells laid out as left-aligned columns, so separators
// line up. Odd columns (separators, trailing notes) are dimmed.
export function hintTable(t, rows) {
  const columns = (rows[0] ?? []).map((_cell, index) => v_flex().flex_none().gap(2).text_color(index % 2 ? t.dim : t.foreground)
    .children(rows.map(row => div().h(18).flex().items_center().whitespace_nowrap().child(row[index] ?? ''))));
  return menuSurface(t, div()).px(10).py(6).flex().gap(6).text_size(U.meta).children(columns);
}

// A panel header's icon button: ui.js's iconButton, inert until the header is hovered.
export const headerTool = (t, { id, icon, label, enabled = true, onClick }) => iconButton(t, { id, icon, label, enabled, edge:'panel', onClick: (_e, cx) => onClick(cx) });

// What a panel shows instead of its content: the working bulb with "Loading" while it
// reads, otherwise a short muted line ("No open pull requests", an error). The bulb already
// says it's busy, so the word has no "…" (like the plugins' "Checking").
// A message sits exactly where the panel's first row does, so swapping it for content
// (Loading… → the first file or PR) moves nothing: the row's 8px side inset and a box of
// the row's height with the text centred. `rowInset` grows that box by the same amount
// above and below, for rows whose first line sits lower than a plain list row's (the Git
// panel's PR rows: a 20px title line 6px down = a 28px row plus 2px).
export function panelMessage(t, id, { text, loading = false, rowInset = 0, animated = true, indicator = null,
  leading = [], fontSize = U.meta, lineHeight = `${U.font * 1.5}px` } = {}) {
  const line = el => el.px(8).py(rowInset).min_h(U.row + 2 * rowInset).items_center();
  // Prefix widths describe the content row's icon/disclosure slots, not the
  // loading dot. The dot starts at that row's text anchor; the label follows
  // with Plugins Checking's gap, retaining the replacement line box/row height.
  if (loading) return line(h_flex().id(id)).w_full().flex_none().gap(WORKING_STATUS.gap)
    .pl(8 + leading.reduce((sum, width) => sum + width + U.gap, 0))
    .child(indicator ?? (animated ? spinner(t.working) : div().size(U.statusSize).flex_none().rounded_full().bg(t.working)))
    .child(div().id(`${id}-text`).flex_1().min_w(0).text_size(fontSize).line_height(lineHeight).text_color(t.working)
      .child((text ?? 'Loading').replace(/\s*(?:…|\.{3})$/u, '')));
  return line(h_flex().id(id)).text_size(U.meta).text_color(t.dim).child(text);
}

// A right-click menu: `items: [{ id, label, icon, separator? }]` (separator: a line above).
// Arrow keys move the highlight, Enter chooses it, Escape closes; the pointer highlights
// too. `state` keeps the highlight across renders (any object, e.g. the panel).
export function contextMenu(t, { id, prefix, items, heading = null, headingId = `${prefix}-title`, focus = null, state, onChoose, onClose }) {
  const at = state.menuAt ?? null;
  return menuSurface(t, v_flex()).id(id).w_full().text_color(t.foreground)
    .when(Boolean(focus), el => el.track_focus(focus))
    .on_key_down((event, cx) => {
      if (event.key === 'escape') onClose(cx);
      else if (event.key === 'enter') onChoose(items[at ?? 0], cx);
      else if (event.key === 'down' || event.key === 'up') {
        const step = event.key === 'down' ? 1 : -1;
        state.menuAt = ((at ?? (step > 0 ? -1 : 0)) + step + items.length) % items.length;
        state.menuKeyboard = true; cx.notify();
      } else return;
      cx.stop_propagation();
    })
    .when(Boolean(heading), el => el.child(menuHeading(t, heading).id(headingId)
      .h(24).px(8).flex_none().flex().items_center().min_w(0).truncate()))
    .children(items.flatMap((item, index) => [
      ...(item.separator ? [menuSeparator(t, `${prefix}-separator`)] : []),
      menuRow(t, { id: `${prefix}-${item.id}`, icon: item.icon, label: item.label, highlighted: state.menuKeyboard === true && at === index,
        onHover: (over, cx) => {
          if (!over) return;
          const changed = state.menuKeyboard || state.menuAt !== index;
          state.menuKeyboard = false; state.menuAt = index; if (changed) cx.notify();
        },
        onClick: (_e, cx) => onChoose(item, cx) })]));
}

// Sidebar-heading options share one surface and icon/label/check row pattern.
// Callers own captured scope and keyboard selection, never menu styling.
export const optionsHeading = (t,text) => menuHeading(t,text).h(MENU.heading).flex_none().px(8).pt(8).pb(4);
export function optionsMenu(t,{id,focus,rows,index,onKeyDown,onHover,onChoose,controls=[]}) {
  return menuWidth(menuSurface(t,v_flex())).id(id).p(MENU.inset).gap(U.rowGap).font_normal().text_color(t.foreground).track_focus(focus).on_key_down(onKeyDown)
    .children(controls.flatMap(item=>[optionsHeading(t,item.heading),item.render()]))
    .children(rows.flatMap((item,at)=>[
      ...(item.heading?[optionsHeading(t,item.heading)]:[]),
      menuRow(t,{id:item.rowId??`${id.replace(/-menu$/,'')}-${item.id}`,icon:item.icon,label:item.label,detail:item.detail,danger:item.danger===true,reserveCheck:item.checked===true,enabled:item.available,
        trailing:item.selected?svg('mods/custom-workspace-chrome/check.svg').size(U.smallIcon).flex_none().text_color(t.foreground):null,
        highlighted:index===at,onHover:(over,cx)=>{if(over)onHover(at,cx);},onClick:(_event,cx)=>onChoose(item,cx)})]));
}

// One owner for heading-options presses. Native Popover toggles the pointer;
// callers capture feature identity and desired actions, never a second click toggle.
export function optionsPopover(t,{id,triggerId,label,focus,triggerFocus,state,property='options',key,currentKey=()=>key,canOpen=()=>true,capture=()=>({}),rows,onChoose,zoom=1,renderContent=null,menuHeight=null,controls=[],panel=false,paintContainer=null}) {
  if(state[property]?.key!==key)state[property]=null;
  const opening=state[property];
  const close=cx=>{
    state[property]=null;
    // Native dismissal restores its own previous focus after this callback.
    // Return ours on one foreground turn, never a polling/focus loop.
    if(triggerFocus)cx.timer.after(0,()=>{if(!state[property])triggerFocus.focus();});
    cx.notify();
  };
  const choose=(item,cx)=>{
    if(!opening || state[property]!==opening || item.available===false)return;
    close(cx);
    if(canOpen() && currentKey()===opening.key)onChoose(item,cx,opening);
  };
  const open=(shown,cx)=>{
    if(!shown)close(cx);
    else if(canOpen() && currentKey()===key) {
      let placement;
      const headings=rows.filter(row=>row.heading).length+controls.length;
      const children=rows.length+headings+controls.length;
      const height=menuHeight??menuFootprint(rows.length+controls.length,{headings,gaps:Math.max(0,children-1)});
      const bounds=state[`${property}Bounds`];
      // A keyboard-first opening has no pointer bounds yet: prefer below,
      // rather than the placement helper's near-bottom unknown-trigger fallback.
      try{if(bounds)placement=dropdownPlacement(bounds,height,globalThis.window.viewport_size().height,zoom);}catch{}
      state[property]={key,...capture(),above:placement?.above??false};cx.notify();
    }
  };
  // Keep the paint outside native Popover's separately rounded trigger layout.
  const surface=div().id(`${triggerId}-surface`).size(U.control).flex_none();
  const hoverKey=`${property}Hover`;
  const trigger=iconActionChrome(t, div().id(triggerId).size(U.control).flex_none().flex().items_center().justify_center(),
    {id:triggerId,target:U.control,edge:panel?'panel':'centre',open:Boolean(opening),hovered:Boolean(state[hoverKey]),container:paintContainer??{element:surface,height:U.control}})
    .text_color(t.dim).cursor_pointer().role('button').accessibility_label(label).tab_index(0)
    .when(Boolean(triggerFocus),el=>el.track_focus(triggerFocus))
    .on_hover((over,cx)=>{if(Boolean(state[hoverKey])!==over){state[hoverKey]=over;cx.notify();}})
    .on_mouse_move(event=>{state[`${property}Bounds`]=event.bounds;})
    .on_mouse_down('left',event=>{state[`${property}Bounds`]=event.bounds;triggerFocus?.focus();})
    .on_key_down((event,cx)=>{if(['enter','space',' '].includes(event.key)){cx.stop_propagation();if(!state[property])open(true,cx);}})
    .child(svg('mods/custom-workspace-chrome/more.svg').size(U.smallIcon));
  const config={id:`${id}-menu`,focus,rows,controls,index:opening?.keyboard?opening.at:null,onChoose:choose,
    onHover:(at,cx)=>{if(state[property]===opening && (opening.at!==at || opening.keyboard)){opening.at=at;opening.keyboard=false;cx.notify();}},
    onKeyDown:(event,cx)=>{
      if(event.key==='escape')close(cx);
      else if(event.key==='enter'){const item=rows[opening.at??0];if(item)choose(item,cx);}
      else if(event.key==='up'||event.key==='down'){opening.at=((opening.at??0)+(event.key==='up'?rows.length-1:1))%rows.length;opening.keyboard=true;cx.notify();}
      else return;cx.stop_propagation();
    }};
  const menu=opening?(renderContent?renderContent(config):optionsMenu(t,config)):null;
  return surface.child(dropdown(`${id}-popup`,trigger,menu,{open:Boolean(opening),focus,align:'right',above:opening?.above,onOpen:open}));
}

// A question before something that cannot be undone here: title, what happens, what it
// applies to, then Cancel and the action (80px each). Escape cancels, Enter confirms.
export function confirmDialog(t, { id, title, body, subject = null, confirm, confirmEnabled = true, confirmDanger = false, focus = null, onCancel, onConfirm }) {
  return dialogSurface(t, v_flex()).id(id).overflow_hidden().when(Boolean(focus), el => el.track_focus(focus))
    .on_key_down((e, cx) => {
      if (e.key === 'escape') onCancel(cx);
      else if (e.key === 'enter') onConfirm(cx);
      else return;
      cx.stop_propagation();
    })
    .child(dialogHeader(t, title, () => onCancel()))
    .child(dialogBody(v_flex()).gap(8)
      .child(description(t, body))
      .when(Boolean(subject), el => el.child(div().text_size(U.meta).text_color(t.foreground).child(subject))))
    .child(h_flex().p(16).gap(8).justify_end().border_t(1).border_color(t.border)
      .child(button(t, `${id}-cancel`, 'Cancel', (_e, cx) => onCancel(cx)).w(80))
      .child(button(t, `${id}-confirm`, confirm, (_e, cx) => onConfirm(cx), { primary: true, danger: confirmDanger, enabled: confirmEnabled }).w(80)));
}

// A dropdown that reads as text (an account's email with a chevron) rather than a field.
// `options: [{ id, label }]`; the chosen one is ticked. Every row keeps the tick's slot,
// so choosing never changes the menu's width.
export function inlineDropdown(t, { id, text, label, options, selected, open, focus, onOpen, onSelect, optionPrefix = id, hover }) {
  const trigger = pillTrigger(t, id, { label, open, hover, children: [div().min_w(0).truncate().child(text)] }).text_size(U.meta);
  const list = menuWidth(menuSurface(t, v_flex())).max_h(280).overflow_y_scroll().track_focus(focus)
    .children(options.map(option => menuRow(t, { id: `${optionPrefix}-${option.id}`, label: option.label, onClick: (_e, cx) => onSelect(option.id, cx),
      trailing: div().size(U.smallIcon).flex_none().when(option.id === selected, e => e.child(svg('mods/custom-workspace-chrome/check.svg').size(U.smallIcon)))
    }).min_w(0)));
  return dropdown(`${id}-popup`, trigger, pillMenu(list), { open, focus, onOpen, openFill:hover??t.hover });
}

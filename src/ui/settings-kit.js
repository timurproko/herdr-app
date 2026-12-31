// The plugin UI kit: every control Settings › Plugins draws, in one place. Plugins never
// draw their own settings UI; they declare it (see docs/PLUGIN-UI.md) and the renderer
// (features/settings/plugins-ui.js) builds it from these parts, so every plugin looks and
// behaves the same and a new plugin needs no UI code at all.
import { div, svg } from 'gpui-kit';
import { h_flex, v_flex, HoverCard, Popup } from 'gpui-base';
import { hintTable } from './panel-kit.js';
import { insertionIndex, insertionSlot, slotOrder } from './reorder.js';
import { settings } from './host.js';
import { sectionRow } from './modal-layout.js';
import { U, WORKING_STATUS, SETTINGS_COLUMN, settingsControlInset, settingsChevronInset, button, inactiveButton, control, spinner, itemHover, description, dropdown, menuSurface, menuWidth, menuRow, collapsible, raisedHover, subtleActionFill } from './ui.js';

// Checkbox supplies state and events; the caller must attach its visible box.
export function checkboxMark(t,checked){
  return div().size(14).flex_none().rounded(3).border_1().border_color(checked?t.solid:t.input)
    .bg(checked?t.solid:'#00000000').flex().items_center().justify_center()
    .when(checked,e=>e.child(svg('mods/custom-settings/check.svg').size(10).text_color(t.solid_foreground)));
}

// Keep Settings geometry here: the generic modal helper is also deployed as
// custom-modal-layout.js in the Feedback frame, without a sibling ui.js.
export function settingsSectionRow(t, element, options) {
  return sectionRow(t, element, options).pr(settingsControlInset());
}
export const settingsControlSlot = (widget, context = 'card') => div().flex_none().pr(settingsControlInset(context)).child(widget);
export const settingsCardInset = () => SETTINGS_COLUMN.inset;

// One geometry for every plugin: row buttons, status badges and the Add popups.
export const KIT = Object.freeze({
  action: 80,       // every row button (Check, Install, Add, Remove, Cancel)
  compactPadding: 6,
  actionHeight: 24, // row buttons; popup footer buttons are `footerButton` tall
  badge: 72,        // every status badge, so the buttons beside them line up
  dropdown: 150,    // scope dropdowns (machine, account)
  picker: Object.freeze({ width: 320, height: 350, header: U.field + 2 * U.gutter, footerButton: 26 }),
});

// A disclosure body stops short of the header's chevron by this much, so its right column
// ends under the header's summary. Divider lines reach back over it (`endRule`), keeping the
// same margin on the right as on the left.
// The header's end chevron sits at half the inset (4px) from the panel edge.
export const END_COLUMN = U.control + U.gap - 4;
export const endRule = (el, t) => el.mr(-END_COLUMN).pr(END_COLUMN).border_b_1().border_color(t.border);

// Informational, not a link: same inline accent placement, dashed underline.
// Reuse Usage's HoverCard treatment with aligned entry columns or the existing table format.
export function descriptionHint(t, id, hint, focus) {
  const trigger = div().id(id).relative().track_focus(focus).tab_index(0)
    .text_size(U.meta).text_color(t.accent).whitespace_nowrap().accessibility_label(hint.label)
    .child(div().absolute().inset_0().border_b_1().border_dashed().border_color(t.accent))
    .child(hint.label);
  const body = () => hint.entries
    ? menuSurface(t, v_flex()).w(440).max_w(440).px(10).py(8).gap(8)
      .text_size(U.meta).line_height('18px').text_color(t.foreground)
      .children(hint.entries.map(([name, sentence]) => h_flex().items_start().gap(8)
        .child(div().w(52).flex_none().font_normal().child(name))
        .child(div().flex_1().min_w(0).text_color(t.dim).whitespace_normal().child(sentence))))
    : hintTable(t, [hint.columns, ...hint.rows]);
  // HoverCard itself is hover-only. Popup supplies the identical passive body
  // for native keyboard focus without a click-to-open Popover or focus trap.
  if (focus?.is_focused?.()) return Popup.new(`${id}-focus-hint`, trigger).anchor('top_left').content(body());
  return HoverCard.new(`${id}-hint`).anchor('top_left').open_delay(400).close_delay(100)
    .trigger(trigger).content(body());
}

const STATUS = { ready: 'Ready', missing: 'Missing', recommended: 'Optional', error: 'Error', disabled: 'Disabled' };
export function badge(t, status, label = STATUS[status] ?? status) {
  const color = status === 'ready' ? t.ansi2 : status === 'recommended' || status === 'disabled' ? t.muted : t.blocked;
  return div().flex_none().w(KIT.badge).min_w(KIT.badge).max_w(KIT.badge).h(20).px(8).rounded(10).flex().items_center().justify_center().bg(t.hover)
    .text_size(11.5).font_medium().text_color(color).child(label);
}
// Row details read like labels ("jq-1.8.2", "Linked", "Not installed"): no final full
// stop, whoever wrote them (a plugin, or a tool's error output). An ellipsis stays.
export const statusText = text => typeof text === 'string' ? text.trimEnd().replace(/(?<!\.)\.$/, '') : text;
// The working bulb with an optional word ("Checking"), in the badge's column.
export function workingStatus(t, text = 'Checking') {
  return div().relative().w(KIT.badge).h(20).flex().items_center().text_color(t.working)
    .child(div().absolute().left(0).top((20 - U.statusSize) / 2).child(spinner(t.working)))
    .when(text !== null, el => el.child(div().flex_1().min_w(0).pl(U.statusSize + WORKING_STATUS.gap).whitespace_nowrap().text_size(11.5).child(text)));
}
// Requirement Install feedback is universal, even when older declarations supply
// a busyLabel. Forms and non-install actions retain their declared wording.
export function requirementFeedback(fix, busy) {
  const installing = fix?.label === 'Install';
  return {
    label: busy && !installing ? (fix?.busyLabel ?? `${fix?.label}…`) : fix?.label,
    status: installing ? 'Installing' : typeof fix?.statusLabel === 'string' ? fix.statusLabel : null,
  };
}
// Loading inside a popup or a list: the bulb, then the word, at the start of a row.
export function loadingStatus(t, id, text = 'Loading') {
  return h_flex().id(id).flex_1().min_w(0).gap(6).items_center()
    .child(spinner(t.working)).child(div().text_size(U.meta).text_color(t.working).child(text));
}
// The pulsing bar a control shows while its value is still being read (as Core does).
export const skeleton = (t, id, width, height = 9) => div().id(id).w(width).h(height).flex_none().rounded(3).bg(t.hover)
  .loop('opacity', { from: 0.35, to: 0.75, period: 1400, easing: 'ease-in-out' });

// Headers and rows share right-anchored columns: the action (80), then the status (72).
const statusSlot = content => div().flex_none().w(KIT.badge).min_w(KIT.badge).max_w(KIT.badge).flex().justify_center().child(content);
export function statusRail(content, actions, id = null) {
  return h_flex().when(Boolean(id), el => el.id(id)).flex_none().gap(10).items_center()
    .child(actions ?? div().w(KIT.action).flex_none())
    .child(statusSlot(content ?? div()));
}
// The one row button. `primary` for the action a row is waiting on.
export function actionButton(t, id, label, onClick, { enabled = true, primary = false } = {}) {
  return button(t, id, label, onClick, { enabled, primary })
    .w(KIT.action).min_w(KIT.action).max_w(KIT.action).h(KIT.actionHeight).min_h(KIT.actionHeight).max_h(KIT.actionHeight)
    .flex_none().px(6).whitespace_nowrap().text_size(12);
}
// The same look as actionButton for a popup's trigger (the popup handles the click).
export function actionTrigger(t, id, label, enabled) {
  return control(t).id(id).w(KIT.action).min_w(KIT.action).max_w(KIT.action).h(KIT.actionHeight).min_h(KIT.actionHeight).max_h(KIT.actionHeight)
    .px(6).flex_none().flex().items_center().justify_center().role('button').whitespace_nowrap().text_size(12).font_medium()
    .disabled(!enabled).when(!enabled, e => inactiveButton(e).opacity(0.4)).when(enabled, e => e.cursor_pointer().hover(s => s.bg(t.hover))).child(label);
}
// A section's Add: a plus icon like the sidebar's New space, its label as the tooltip. The
// popup that owns it handles the click.
export function addTrigger(t, id, label, enabled) {
  return div().id(id).size(U.control).flex_none().flex().items_center().justify_center().rounded(U.radius)
    .role('button').accessibility_label(label).tooltip(label).text_color(t.muted)
    .disabled(!enabled).when(!enabled, e => inactiveButton(e).opacity(0.4))
    .when(enabled, e => e.cursor_pointer().hover(s => s.bg(t.hover).text_color(t.foreground)))
    .child(svg('mods/custom-workspace-chrome/plus.svg').size(U.smallIcon));
}
export const checkButton = (t, id, loading, onClick, enabled) => actionButton(t, id, 'Check', onClick, { enabled: enabled && !loading });

// A segmented choice (Used | Remaining).
export function choice(t, id, options, value, onPick, enabled = true) {
  return control(t, h_flex()).p(2).gap(2).children(options.map(([v, label]) =>
    div().id(`${id}-${v}`).px(12).h(U.field - 6).flex_none().flex().items_center().justify_center().rounded(4).disabled(!enabled)
      .bg(value === v ? t.selected : '#00000000').text_color(value === v ? t.foreground : t.muted)
      .when(enabled, e => e.cursor_pointer().hover(e => e.bg(itemHover(t, value === v))))
      .when(!enabled, e => e.opacity(0.4))
      .on_click((_e, cx) => { if (enabled) onPick(v, cx); }).child(label)));
}

// Lightweight view tabs, matching the existing panel tab treatment rather than
// the bordered field-choice control. Opt-in for picker categories only.
// `underline` (Usage accounts): a full-width strip over a hairline, the chosen tab
// underlined. Labels truncate at `maxWidth` with the full text as tooltip, the strip
// scrolls sideways instead of wrapping, and every tab is a keyboard stop (the button
// role dispatches Enter/Space as a click). An option's optional third item
// `{ note }` adds a small dot and says why in the tooltip and label.
// `reorder` (underline only, several tabs): `{drag, onMove(order, cx), scroll, scale}`
// lets a tab be dragged sideways with the shared strip drag (reorder.js). `drag` is a
// 'strip' ReorderDrag of the caller's, `onMove` gets the values in their new order and
// `scroll` is an optional ScrollHandle for edge scrolling. A press under the threshold is
// still a click; leaving the strip or a press elsewhere cancels. While dragging there is no
// chip under the pointer (it would cover the next tab): the dimmed tab and the drop line,
// centred in the gap, say it all. A draggable tab has a tooltip only when it adds something:
// its note, or its label cut off at `maxWidth`. Without `reorder` the strip is as before.
export function pickerTabs(t, id, options, value, onPick, enabled = true, { underline = false, maxWidth = 220, reorder = null } = {}) {
  if (underline) return underlineTabs(t, id, options, value, onPick, enabled, maxWidth, reorder);
  return h_flex().gap(2).items_center().children(options.map(([v, label]) =>
    div().id(`${id}-${v}`).h(U.control).px(8).flex_none().flex().items_center().justify_center().rounded(U.radius)
      .role('button').accessibility_label(label).text_size(U.meta).text_color(value === v ? t.foreground : t.muted)
      .when(value === v, e => e.font_semibold()).disabled(!enabled)
      .when(enabled, e => e.cursor_pointer().hover(e => e.bg(t.hover))).when(!enabled, e => e.opacity(0.4))
      .on_click((_e, cx) => { if (enabled) onPick(v, cx); }).child(label)));
}

// No side padding: the first label starts at the content edge, like the rows below,
// and each underline spans exactly its label.
const TAB_GAP = 20;
// A drop line sits in the middle of the gap between two tabs (the line is 2px wide), and
// EDGE_LINE outside the first or last label. A draggable strip sits in a room that reaches
// STRIP_ROOM into the card's padding on each side (the native scrollbar wrapper clips to that
// room) and pads its content back by as much: the labels and the hairline stay put and the
// end lines are never clipped.
const GAP_LINE = -(TAB_GAP / 2 + 1), EDGE_LINE = -5, STRIP_ROOM = 8;
// Labels measured at their cap, per strip and tab: cut off, so their tooltip says it in full.
const cutLabels = new Map();
// A lone option is a fixed label in the same slot: bright like a chosen tab, over the same
// hairline, but with no underline and no hover, focus or click, as there is nothing to choose.
function underlineTabs(t, id, options, value, onPick, enabled, maxWidth, binding) {
  const lone = options.length === 1, keys = options.map(([v]) => v);
  const drag = binding?.drag && enabled && !lone ? binding.drag : null;
  // One drag may serve several strips: only this strip's gesture counts here.
  const mine = d => Boolean(d && d.meta?.strip === id && keys.includes(d.id));
  if (drag && drag.current && !mine(drag.current)) { if (drag.current.meta?.strip === id) drag.reset(); }
  const held = drag && mine(drag.current) ? drag.current : null;
  const from = held ? keys.indexOf(held.id) : -1, slot = held?.target;
  const moves = Boolean(held?.active) && insertionIndex(from, slot, keys.length) !== null;
  // A press in the strip (a tab or its scrollbar) stays here, so a draggable parent
  // such as a reorderable card does not start a drag from it.
  let outer = div().id(id).w_full().min_w(0).flex_none().border_b_1().border_color(t.border)
    .on_mouse_down('left', (_e, cx) => cx.stop_propagation());
  const strip = h_flex().id(`${id}-strip`).w_full().min_w(0).gap(TAB_GAP).items_center().overflow_x_scrollbar()
    .when(Boolean(drag), e => e.px(STRIP_ROOM))
    .when(Boolean(drag && binding.scroll), e => e.track_scroll(binding.scroll))
    .children(options.map(([v, label, extra], i) => {
      const on = value === v || lone, live = enabled && !lone, note = extra?.note ?? null, tip = note ? `${label}: ${note}` : label;
      const cutKey = `${id}\u0000${v}`, cut = Boolean(drag && cutLabels.get(cutKey));
      const pick = (_e, cx) => { if (!on) onPick(v, cx); };
      let tab = h_flex().id(`${id}-${v}`).h(U.control + 4).max_w(maxWidth).min_w(0).flex_none().gap(6).items_center()
        .border_b_2().border_color(on && !lone ? t.accent : '#00000000').rounded_t(U.radius)
        .when(!drag, e => e.tooltip(tip)).when(!lone, e => e.role('button').accessibility_label(`${tip}${on ? ', shown' : ''}`).disabled(!enabled))
        .text_color(on ? t.foreground : t.muted).when(on, e => e.font_medium())
        .when(live, e => e.tab_index(0).focus(s => s.bg(subtleActionFill(t))))
        // The pointing hand, or the shared drag hand while this strip's drag is held.
        .when(live, e => held?.active ? drag.cursor(e, true) : e.cursor_pointer())
        .when(live && !drag, e => e.hover(e => e.text_color(t.foreground)))
        .when(!enabled && !lone, e => e.opacity(0.4))
        .when(live, e => e.on_click(drag ? drag.click(pick) : pick))
        .child(div().id(`${id}-${v}-label`).min_w(0).truncate().whitespace_nowrap().child(label)
          // At the tab's cap (less the note's dot) the label is cut off.
          .when(Boolean(drag), e => e.on_size_change((size, cx) => {
            const now = size.width > 0 && size.width + (note ? 12 : 0) >= maxWidth - 0.5;
            if (now !== Boolean(cutLabels.get(cutKey))) { cutLabels.set(cutKey, now); cx?.notify?.(); }
          })))
        .when(Boolean(note), e => e.child(div().id(`${id}-${v}-note`).size(6).flex_none().rounded_full().bg(t.ansi3 ?? t.muted)));
      if (!drag) return tab;
      // The shared strip drag: the slot under the pointer is its midpoint insertion,
      // drawn with the same line as Tabs and the Usage cards, in the gap before a tab (the
      // same place from either side) or just outside the first or last label.
      tab = drag.item(tab.relative(), v, {hover: e => e.text_color(t.foreground), tooltip: note || cut ? tip : undefined})
        .on_mouse_down('left', (e, cx) => drag.begin(v, e, cx, {meta: {strip: id, keys}, target: i, scale: binding.scale ?? 1}))
        // The slot belongs to this render's tabs; remember them with it.
        .on_mouse_move((e, cx) => { if (mine(drag.current)) { drag.current.meta.keys = keys; drag.over(e, insertionSlot(e, i), cx); } });
      return tab.when(moves && (slot === i || (i === keys.length - 1 && slot === keys.length)), e => e.child(
        drag.marker(`${id}-drop-line`, t.accent, slot === i ? {edge: 'before', offset: i === 0 ? EDGE_LINE : GAP_LINE} : {edge: 'after', offset: EDGE_LINE})));
    }));
  if (!drag) return outer.child(strip);
  const release = (_id, cx) => {
    if (!mine(drag.current)) return;
    const result = drag.take(null, cx);
    if (result?.kind !== 'drop') return;
    // The tabs may have changed since the slot was taken (a refresh replaced the
    // accounts): re-anchor it before the same tab, or cancel when that tab is gone.
    const seen = result.meta?.keys ?? keys, anchor = seen[result.target];
    const slot = result.target >= seen.length ? keys.length : keys.indexOf(anchor);
    const order = slot < 0 ? null : slotOrder(keys, result.id, slot);
    if (order) binding.onMove(order, cx);
  };
  outer = drag.surface(outer.relative().flex().flex_col(), {release})
    .on_mouse_move((e, cx) => { if (mine(drag.current)) drag.edgeScroll(e, binding.scroll, keys.length, cx); });
  // The held hand goes on the room, not on the surface: restyling the element that tracks
  // hover mid-drag makes the native shell report it unhovered, which cancels the drag.
  return outer.child(div().id(`${id}-room`).min_w(0).mx(-STRIP_ROOM).flex().flex_col()
    .when(Boolean(held?.active), e => drag.cursor(e, true)).child(strip));
}

// One value from a list: an account, say. While `loading` it keeps its place with a
// placeholder inside, so whatever sits beside it never moves.
// `compact` (always on in a row): a row button's size, a compact menu ending at its right edge.
// optionIcon builds a fresh leading element for each row and the trigger. A
// caption without a matching option passes undefined (e.g. a cached selection).
export function optionDropdown(t, { id, label = 'Choose', value = '', options = [], loading = false, disabled = false, open = false, focus, onOpen, onSelect, row = null, compact = Boolean(row), fit = false, caption = null, onPick = null, optionIcon = null }) {
  const known = options.find(([v]) => v.toLowerCase() === String(value ?? '').toLowerCase());
  const leading = !loading && optionIcon?.(known);
  const off = disabled || loading || (!onPick && !options.length);
  const trigger = control(t, h_flex()).id(id).w(KIT.dropdown).px(10).gap(6).items_center().role('button')
    .accessibility_label(label).disabled(off)
    .when(!off, e => e.cursor_pointer()).when(off && !loading, e => e.opacity(0.4))
    .when(Boolean(leading), e => e.child(leading))
    .child(div().flex_1().min_w(0).truncate().whitespace_nowrap().text_color((known || onPick) && !row?.quiet ? t.foreground : t.muted)
      .child(loading ? skeleton(t, `${id}-loading`, 80).accessibility_label(`Loading ${label}`) : caption ?? known?.[1] ?? (options.length ? 'Choose' : 'None')))
    .child(svg('mods/custom-workspace-chrome/chevron-down.svg').size(U.smallIcon).text_color(t.muted).when(Boolean(row?.quiet), el => el.opacity(0)));
  // Compact, the choice is a row button: Add's size, so it reads as something to click.
  // Compact keeps the standard dropdown look (the Settings machine picker's) and only fits its label.
  // Compact keeps the standard look and spans the header's Check and badge columns.
  if (compact && !fit) trigger.w(KIT.action + 10 + KIT.badge).min_w(KIT.action + 10 + KIT.badge).max_w(KIT.action + 10 + KIT.badge).flex_none();
  // Inside a list row it is a row button's size, so it fits the line.
  // It spans the header's Check and badge columns (80 + 10 + 72), from Check's left edge.
  if (row && !fit) trigger.w(KIT.action + 10 + KIT.badge).min_w(KIT.action + 10 + KIT.badge).max_w(KIT.action + 10 + KIT.badge).h(KIT.actionHeight).px(8).gap(6).text_size(12);
  if (fit) trigger.w_full().min_w(0).max_w_full().h(compact ? KIT.actionHeight : U.field).gap(4).px(compact ? KIT.compactPadding : 10).text_size(compact ? U.meta : U.font);
  if (row) trigger.track_focus(row.trigger).tab_index(0)
    .when(row.quiet, e => e.bg('#00000000').border_color('#00000000').text_color(t.muted))
    .on_key_down((e, cx) => {
      if (!off && ['enter', 'space', ' ', 'down', 'up'].includes(e.key)) { cx.stop_propagation(); onOpen(true, cx, true); }
    });
  // Same trigger and focus target at rest; only its chrome changes.
  if (off) return inactiveButton(trigger);
  // A searchable picker uses the same trigger, but owns its own dialog rather than a popup.
  if (onPick) return trigger.track_focus(focus).tab_index(0).hover(e => e.bg(t.hover))
    .on_click((_e,cx) => onPick(cx))
    .on_key_down((e,cx) => {
      if (['enter','space',' ','down','up'].includes(e.key)) { cx.stop_propagation(); onPick(cx); }
    });
  // A row's menu stays compact: wide enough for its options, not a full menu width.
  // Dense list pages can have many closed fields. Only build a menu on open.
  if (fit && !open) return dropdown(`${id}-popup`, trigger, null, { open, onOpen, openFill:t.hover });
  const list = (compact ? menuSurface(t, v_flex()).w(KIT.action + 10 + KIT.badge) : menuWidth(menuSurface(t, v_flex()))).track_focus(focus)
    .when(Boolean(row), el => el.id(`${id}-options`).on_key_down((e, cx) => {
      if (e.key === 'down' || e.key === 'up') row.move(e.key === 'down' ? 1 : -1, cx);
      else if (e.key === 'enter' || e.key === 'space' || e.key === ' ') onSelect(options[row.index]?.[0], cx, true);
      else if (e.key === 'escape') onOpen(false, cx, true);
      else return;
      cx.stop_propagation(); cx.notify();
    }))
    .when(fit, e => e.id(`${id}-options`).max_h(280).overflow_y_scroll())
    .when(fit && row?.keyboard, e => e.on_size_change(()=>focus?.focus()))
    .children(options.map(([v, text], index) => menuRow(t, { id: `${id}-${fit ? index : v}`, label: text, onClick: (_e, cx) => onSelect(v, cx),
      icon: optionIcon?.(options[index]), highlighted: Boolean(row?.keyboard && row.index === index),
      onHover: (over, cx) => { if (over) row?.hover?.(index, cx); },
      trailing: v === known?.[0] ? svg('mods/custom-workspace-chrome/check.svg').size(U.smallIcon).text_color(t.muted) : null })));
  return dropdown(`${id}-popup`, trigger, list, { open, focus, onOpen, openFill:t.hover, ...(compact ? { align: 'right' } : {}) });
}

// A collapsible group (ui.js collapsible, chevron last): open, the header and its body
// share one panel, at full tint: the plugin card is already dark, so half a step barely
// shows. The header carries a summary (a badge or the working bulb) and its
// tools on the right, in the same column as the body's own actions.
export function disclosure(state, t, id, title, { summary = null, tools = null, open: fallback = false, onOpen = null,
  keyboard = false, label = null, canToggle = null, bleed = true, endColumn = true } = {}, body) {
  const open = state.pluginOpen[id] ?? fallback;
  // The chevron at the right edge, after the summary, like Usage's Resets: one look for every
  // collapsible block.
  // `measured`: the bodies slide open and shut like Usage's Resets (heights kept on the view).
  return collapsible(t, { id: `st-plugin-${id}`, title, open, on: t.background, tint: 1, bodyPadY: 8, bodyGap: 12, chevron: 'end',
    // The body's right column ends under the header's summary, not under the chevron; a body
    // that reserves its own chevron column passes `endColumn: false`.
    bodyEnd: (endColumn === true ? END_COLUMN : endColumn === false ? 0 : endColumn)
      + (bleed ? 0 : settingsControlInset() - SETTINGS_COLUMN.bleed),
    measured: state.pluginHeights ??= {}, zoom: settings().zoom ?? 1, keyboard, label, bleed,
    endInset: bleed ? SETTINGS_COLUMN.bleed / 2 : settingsChevronInset(),
    onToggle: (_e, cx) => {
      if (canToggle?.() === false) return;
      state.pluginOpen[id] = !open; if (!open) onOpen?.(cx); cx.notify();
    },
    trailing: summary || tools ? statusRail(summary, tools, `st-plugin-${id}-status-rail`) : null }, body);
}

// A label (and its description) on the left, a control on the right.
export function fieldRow(t, { label, about, widget, id = null }) {
  return h_flex().when(Boolean(id), el => el.id(id)).w_full().gap(16).items_center()
    .child(v_flex().flex_1().min_w(0).gap(2)
      .child(div().text_size(U.font).text_color(t.foreground).child(label))
      .when(Boolean(about), el => el.child(description(t, about))))
    .child(settingsControlSlot(widget));
}
// Transient action inputs deliberately have no preference binding or blur/submit handler.
export function actionInput(t, { id, label, widget, enabled = true }) {
  return v_flex().w_full().gap(4)
    .child(div().text_size(U.meta).text_color(t.muted).child(label))
    .child(control(t, h_flex()).id(id).w_full().px(U.gutter).disabled(!enabled)
      .child(widget.flex_1().min_w(0).h_full().disabled(!enabled).accessibility_label(label)));
}

// A section's top row: what it is scoped to (Machine, Account), its dropdown, then the
// section's action in the same column as Check above and each row's Remove below.
export function scopeRow(t, { id, label, dropdown: picker, action, separator = true }) {
  // The row reaches into the body's end column: the dropdown ends under the header's summary
  // and the Add icon sits in the chevron's column, like each row's Remove.
  return h_flex().id(`${id}-where`).mr(-END_COLUMN - 4).gap(8).items_center()
    .when(separator, e => e.pb(10).border_b_1().border_color(t.border))
    .child(div().flex_1().min_w(0).text_size(U.font).text_color(t.foreground).child(label))
    .when(Boolean(picker), el => el.child(div().flex_none().child(picker)))
    .child(div().id(`${id}-where-rail`).flex_none().w(U.control).ml(Boolean(picker) ? U.gap - 8 : 0).when(Boolean(action), el => el.child(action)));
}
// One added item: a single line that highlights on hover like the section headers, with
// Remove shown only then. Remove keeps its place while hidden, so nothing moves.
// No w_full: stretched, the negative margins widen the row for the hover fill while
// Remove stays in the Check/Add column.
export function removableRow(state, t, rid, label, onRemove, enabled, resting = null, rowChoice = null) {
  const shown = state.pluginRowHover === rid || Boolean(rowChoice?.revealed);
  const removeId = rid.replace(/-row-(\d+)$/, '-remove-$1');
  // Remove is an x icon in the header chevron's column, shown on hover like a space row's chevron.
  const remove = div().id(removeId).size(U.control).flex_none().flex().items_center().justify_center().rounded(U.radius)
    .role('button').accessibility_label('Remove').tooltip('Remove').text_color(t.muted).disabled(!enabled).when(!enabled, inactiveButton)
    // The row is already hover-filled, so the icon's own hover is raised one step above it.
    .when(enabled, e => e.cursor_pointer().hover(s => s.bg(raisedHover(t, t.hover)).text_color(t.foreground)))
    .on_mouse_down('left', (_e, cx) => cx.stop_propagation())
    .on_click((e, cx) => { if (enabled) onRemove(e, cx); })
    .child(svg('mods/custom-workspace-chrome/x.svg').size(U.smallIcon));
  // The hover fill also covers the body's end column, so it spans the panel like the header's.
  return h_flex().id(rid).h(U.control).ml(-8).pl(8).mr(-8 - END_COLUMN).pr(4).gap(10).items_center().rounded(U.radius)
    .when(shown, el => el.bg(t.hover))
    .on_hover((hovered, cx) => {
      if (hovered) state.pluginRowHover = rid; else if (state.pluginRowHover === rid) state.pluginRowHover = null;
      cx.notify();
    })
    .child(div().flex_1().min_w(0).pr(8).truncate().text_size(U.font).text_color(t.foreground).tooltip(label).child(label))
    .when(Boolean(rowChoice), el => el.child(div().id(`${rid}-choice-slot`).flex_none().flex().justify_end().child(rowChoice.widget)))
    // On hover Remove takes the resting status's place, as before.
    .when(!rowChoice && !shown && Boolean(resting), el => el.child(div().flex_none().child(resting)))
    .child(div().id(`${rid}-rail`).flex_none().w(U.control).ml(U.gap - 10).child(rowChoice
      ? remove.track_focus(rowChoice.remove).when(enabled, e => e.tab_index(0)).opacity(shown ? 1 : 0)
        .on_key_down((e, cx) => { if (enabled && ['enter', 'space', ' '].includes(e.key)) { cx.stop_propagation(); onRemove(e, cx); } })
      : shown ? remove : div().id(`${rid}-remove-slot`).size(U.control)));
}

// The Add popups' frame: a 56px header (a search field or where you are), the list, and a
// footer with Loading or the count on the left and Cancel and the action on the right.
export function pickerHeader(t, id, ...children) {
  return h_flex().id(id).w_full().flex_none().h(KIT.picker.header).px(U.gutter).gap(8).items_center().border_b(1).border_color(t.border).children(children);
}
export const pickerListHeight = (height = KIT.picker.height) => height - KIT.picker.header - 1 - (KIT.picker.footerButton + 2 * U.gutter + 1) - 2;
export const countLabel = (t, label) => div().text_size(U.meta).text_color(t.muted).child(label);
export function pickerFooter(t, id, { loading = false, count = '', onCancel, confirm, onConfirm, enabled }) {
  const footerButton = (bid, label, click, options) => button(t, bid, label, click, options).h(KIT.picker.footerButton).w(KIT.action).flex_none().text_size(12);
  return h_flex().w_full().flex_none().p(U.gutter).gap(8).items_center().justify_end().border_t(1).border_color(t.border)
    .when(loading, el => el.child(loadingStatus(t, `${id}-loading`)))
    .when(!loading && Boolean(count), el => el.child(countLabel(t,count).id(`${id}-count`).flex_1().min_w(0).truncate()))
    .child(footerButton(`${id}-cancel`, 'Cancel', (_e, cx) => onCancel(cx)))
    .child(footerButton(`${id}-choose`, confirm, (_e, cx) => onConfirm(cx), { primary: true, enabled }));
}
// What a picker that adds and removes says about the pending change.
export const changeCount = (adds, removes) => [adds ? `${adds} selected` : '', removes ? `${removes} to remove` : ''].filter(Boolean).join(' · ');
export const changeLabel = (adds, removes) => adds && removes ? 'Apply' : removes ? 'Remove' : 'Add';

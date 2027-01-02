// Shared visual contract. Copied into each private mod so imports stay sandbox-local.
// Logical pixels at zoom=1; the person's app zoom remains untouched.
import { div, svg } from "gpui-kit";
import { Popover, Input } from "gpui-base";
// The only trailing-header geometry definition. Insets are measured from the
// panel's inner edge; nested rows subtract their enclosing content gutter.
export const TRAILING = Object.freeze({slot:24, inset:8, gap:4});
export const trailingCentre = () => TRAILING.inset + TRAILING.slot / 2;
export const trailingInset = (target=TRAILING.slot, gutter=0) => trailingCentre() - target / 2 - gutter;
export const trailingWidth = count => count * TRAILING.slot + Math.max(0,count-1) * TRAILING.gap;
export const U = Object.freeze({
  row: 28, rowGap: 2, subrow: 26, section: 32, control: 28, insetControl: TRAILING.slot, insetRadius: 4, field: 32,
  icon: 16, smallIcon: 14, tinyIcon: 12, statusSize: 7,
  font: 13, meta: 12, radius: 6, dialogRadius: 8, gap: 8, gutter: 12, descriptionGap: 4,
  // Settings row action widths: the Updates slot, and the small button (Machines rows and
  // their forms, the same 76 Core, Profiles and Terminals use), whatever the label or state.
  // shortAction: one-word row buttons that keep Privacy's Show/Hide width (Alerts Play too).
  rowAction: 112, smallAction: 76, shortAction: 64,
});
// Compact Spaces and Agents share one rail axis: every collapsed item, its hover and
// selected fill centre on the rail like the footer's usage icon and three dots.
export function railCentre(element) { return element.w(U.control).self_center(); }
export function sidebarCompactItem(element) {
  return railCentre(element).h(U.control).flex_none().items_center().justify_center().gap(2).rounded(U.radius);
}
const INLINE_RENAME_ACTION_GAP=TRAILING.gap;
export const INLINE_RENAME = Object.freeze({gap:4, actionGap:INLINE_RENAME_ACTION_GAP, minFieldWidth:120,
  actionsWidth:2*U.insetControl+INLINE_RENAME_ACTION_GAP, labelGap:21});
// One presentation for tab and sidebar editors; callers retain input ownership,
// captured-target guards, focus scope and submit/cancel behavior.
export function inlineRename(t,{id,target,input,inputLabel,applyId,cancelId,onApply,onCancel,enabled=true}) {
  return div().id(`${id}-${target}`).flex().h(U.insetControl).min_w(0).gap(INLINE_RENAME.gap).items_center()
    .child(div().id(`${id}-field-${target}`).flex().h(U.insetControl).flex_1().min_w(0).px(6).items_center()
      .rounded(U.insetRadius).border_1().border_color(t.input).bg(t.background).text_color(t.foreground).cursor_text()
      .child(Input.new(input).id(`${id}-input-${target}`).flex_1().min_w(0).h_full().text_size(U.font).accessibility_label(inputLabel)))
    .child(div().id(`${id}-actions-${target}`).flex().gap(INLINE_RENAME.actionGap).items_center().flex_none()
      .children([[applyId,'mods/custom-workspace-chrome/check.svg','Apply rename','Enter',onApply],[cancelId,'mods/custom-pane/close.svg','Cancel rename','Escape',onCancel]].map(([id,icon,label,key,onClick])=>
        iconButton(t,{id,icon,label,tooltip:`${label} (${key})`,color:t.muted,enabled,onClick})
          .when(enabled, el => el.tab_index(0).focus(s => s.bg(subtleActionFill(t)))))));
}
// Inline working feedback for Settings, including Plugins Checking.
export const WORKING_STATUS = Object.freeze({ gap: 4 });
// Working is a softly flashing bulb; finished uses the same-sized solid bulb.
// Native opacity animation avoids rotating/raster-resampling a tiny icon.
export function activity(color, size = U.statusSize) {
  return div().size(size).flex_none().rounded_full().bg(color)
    .loop("opacity", { from: 0.25, to: 1, period: 1100, easing: "ease-in-out" });
}
// Compatibility for private clones that still use the old helper name.
export const spinner = activity;
// Shared by Agents and Jump: idle is neutral gray-white, only Done is green.
export function statusBulb(t, status) {
  if (status === "working") return activity(t.working);
  return div().size(U.statusSize).flex_none().rounded_full()
    .bg(status === "done" ? t.done : status === "idle" ? t.dim : (t[status] ?? t.dim));
}
// Space avatars use the same stable hue and default (including ~) in every view.
const SPACE_MARK = { ansi6: "#22a99a", ansi3: "#e3814f", ansi4: "#5b8def", ansi5: "#8b7cf6", ansi2: "#3fae6a", ansi1: "#d9649a" };
export function spaceBadgeColor(t, space, colors = {}) {
  const color = colors[space.id] ?? "ansi6";
  return color.startsWith("#") ? color : (SPACE_MARK[color] ?? t[color]);
}
// Native disabled blocks activation, not an inherited hand or an explicit Tab stop.
// Keep hit testing for tooltips. Apply after tab_index, which sets a stop itself.
export function inactiveButton(el) { return el.cursor_default().tab_stop(false); }
// The same soft, opaque hover fill for every icon, independent of its surface.
export function interactionFill(t) { return t.hover; }
// Inset tools tint their actual parent rather than painting a dark tile over selection.
export function subtleActionFill(t) {
  return /^#[0-9a-f]{6}$/i.test(t.foreground ?? "") ? `${t.foreground}0a` : "#ffffff0a";
}
// Shared inset chrome for header title triggers and icon tools. Keep content width
// separate: titles retain their inline padding; square tools centre their glyph.
// No pressed/focus override: these are ordinary actions, not persistent toggles.
export function insetActionChrome(t, element, enabled = true, hoverColor = t.foreground) {
  return element.h(U.insetControl).rounded(U.insetRadius)
    .when(enabled, el => el.cursor_pointer().hover(s => s.bg(subtleActionFill(t)).text_color(hoverColor)));
}
// A visual minimum only: real results and errors are never delayed.
export const REFRESH_MIN_MS = 600;
export function refreshFeedbackActive(owner, id, scope) {
  return Boolean(owner.refreshFeedback?.has(id) && owner.refreshFeedback.get(id).scope === scope);
}
export function startRefreshFeedback(owner, id, scope, cx, restart = false) {
  if (!restart && refreshFeedbackActive(owner, id, scope)) return false;
  owner.refreshFeedback?.get(id)?.timer?.cancel?.();
  owner.refreshFeedback ??= new Map();
  const feedback = { scope };
  owner.refreshFeedback.set(id, feedback);
  feedback.timer = cx.timer.after(REFRESH_MIN_MS, cx => {
    if (owner.refreshFeedback?.get(id) !== feedback) return;
    owner.refreshFeedback.delete(id); cx.notify();
  });
  cx.notify();
  return true;
}
// Refresh actions share one busy treatment, including compact panel headers.
export function refreshButton(t, { id, icon, label = 'Refresh', busy = false, spinning = busy, enabled = true, onClick, owner, scope,
  size = U.control, iconSize = U.smallIcon, radius = U.radius, color = t.muted, hover = t.hover, animate = true, interruptible = false, keyboard = interruptible, pointerEnabled = true }) {
  const feedback = Boolean(owner && refreshFeedbackActive(owner, id, scope));
  // Background reads can block duplicate requests without dimming or spinning the icon.
  const active = enabled && (interruptible || !busy && !feedback);
  const showFeedback = feedback || (busy && spinning);
  const dim = !enabled || (!interruptible && showFeedback);
  const activate=(e,cx)=>{
    cx.stop_propagation();
    if (!active || (!pointerEnabled && !e?.key) || (owner && !startRefreshFeedback(owner, id, scope, cx) && !interruptible)) return;
    onClick(e,cx);
  };
  const button=div().id(id).size(size).flex_none().flex().items_center().justify_center().rounded(radius).text_color(color)
    .role('button').accessibility_label(label).disabled(!active)
    .on_mouse_down('left', (_e, cx) => cx.stop_propagation())
    .on_click(activate)
    .child(svg(icon).size(iconSize).when(Boolean(enabled && animate && showFeedback), e => e.spin(900)));
  if (dim) button.opacity(0.4);
  if(keyboard)button.tab_index(dim?-1:0).on_key_down((event,cx)=>{if(['enter','space',' '].includes(event.key))activate(event,cx);});
  return active ? button.cursor_pointer().hover(s => s.bg(hover)) : inactiveButton(button);
}
// Pane and panel tools share exact anchors, glyph geometry and hover motion.
export function headerTools(element = div()) {
  return element.absolute().right(trailingInset()).top(4).h(U.insetControl).flex().items_center().gap(TRAILING.gap);
}
// Panel-only ordering; pane split/zoom tools keep their own composition.
export function panelHeaderTools(element, { pin = null, refresh = null, close = null }) {
  return headerTools(element).children([pin, refresh, close].filter(Boolean));
}
// Git's Open/Closed strip and contextual panel search share one text column.
export const PANEL_STRIP = Object.freeze({height:40, inset:4, labelInset:8});
export function panelStrip(t, element) {
  return element.h(PANEL_STRIP.height).flex_none().pl(PANEL_STRIP.inset).pr(trailingInset()).gap(U.rowGap).items_center().border_b(1).border_color(t.border);
}
// Heading menus retain 28px targets on the 24px header tools' centre axis.
export function panelOptionsSlot(element = div()) {
  return element.size(U.control).flex_none().mr(trailingInset(U.control)-trailingInset());
}
// A header title that opens a menu: the right panel's (Files / Git switcher) and a
// terminal pane's (its shell menu). `icon` is an asset path or a ready element (a
// program icon); `shrink` lets a long label truncate inside a narrow header.
export function switchControl(t,id,on,onClick,{enabled=true,label=id}={}) {
  return div().id(id).w(36).h(20).rounded(10).relative().flex_none().role('button')
    .accessibility_label(`${label}: ${on?'on':'off'}`).disabled(!enabled)
    .bg(on?t.accent:t.hover).when(!enabled, e => inactiveButton(e).opacity(0.4))
    .when(enabled, e => e.tab_index(0).cursor_pointer().on_click(onClick).on_key_down((event, cx) => {
      if (['enter', 'space', ' '].includes(event.key)) { cx.stop_propagation(); onClick(event, cx); }
    }))
    .child(div().id(`${id}-thumb`).absolute().left(on?18:2).top(2).size(16).rounded(8).bg(on?t.accent_foreground:t.muted).transition('left',{duration:140,easing:'ease-out'}));
}
export function panelTitle(t, { id, icon, label, labelId = null, labelColor = t.foreground, medium = true, shrink = false, menuLabel = 'Switch panel', iconFirst = true, nativeMenu = false }, onOpen) {
  return insetActionChrome(t, div().id(id), Boolean(onOpen)).px(8).gap(U.gap).flex().items_center()
    .when(!shrink, el => el.flex_none()).when(shrink, el => el.min_w(0).flex_shrink(1))
    .when(Boolean(onOpen), el => el.role('button').accessibility_label(menuLabel))
    .when(Boolean(onOpen) && !nativeMenu, el => el.on_mouse_down('left', (_e, cx) => cx.stop_propagation())
      .on_click((e, cx) => { cx.stop_propagation(); onOpen(e, cx); }))
    .when(iconFirst, el => el.child(typeof icon === 'string' ? slot(svg(icon).size(U.smallIcon).text_color(t.foreground)) : icon))
    .child(div().when(Boolean(labelId), e => e.id(labelId)).when(medium, e => e.font_medium()).when(shrink, e => e.min_w(0).truncate()).text_size(U.meta).text_color(labelColor).child(label))
    .when(Boolean(onOpen), el => el.child(svg('mods/custom-workspace-chrome/chevron-down.svg').size(U.tinyIcon).flex_none().text_color(t.dim)));
}
// The one small icon button (24px) for headers and rows: panel and pane tools, + and ×
// buttons, row tools. `enabled` false makes it inert (a tool hidden until its header is
// hovered); `available` false also dims it (an action that can't apply now).
// `large` is the top-level size (28px, a bar's own button rather than one inset in a row).
export function iconButton(t, { id, icon, label, enabled = true, available = true, onClick, iconSize = U.smallIcon, tooltip = null, color = t.dim, large = false }) {
  const live = enabled && available;
  return div().id(id).size(large ? U.control : U.insetControl).flex_none().flex().items_center().justify_center().rounded(large ? U.radius : U.insetRadius)
    .role('button').accessibility_label(label).disabled(!live).when(!live, inactiveButton).text_color(color)
    .when(Boolean(tooltip), el => el.tooltip(tooltip))
    .when(!large, el => insetActionChrome(t, el, live))
    .when(large && live, el => el.cursor_pointer().hover(s => s.bg(interactionFill(t)).text_color(t.foreground)))
    .when(!available, el => el.opacity(0.35))
    .on_mouse_down('left', (_e, cx) => cx.stop_propagation())
    .on_click((e, cx) => { cx?.stop_propagation(); if (live) onClick(e, cx); })
    .child(typeof icon === 'string' ? svg(icon).size(iconSize) : icon);
}
// The one popup-menu row: an icon (asset path or element), the label, optional hint or
// trailing element. `highlighted` is the keyboard's choice; the pointer hovers on its own.
// `pointer` false suspends the pointer's highlight while the keyboard is choosing.
// `dim` false keeps an inert row looking normal (a Start row waiting on its launch).
export function menuItemChrome(t, element, { enabled = true, highlighted = false, pointer = true } = {}) {
  if (!enabled) return inactiveButton(element);
  return element.cursor_pointer().hover(s => pointer ? s.bg(t.selected) : s)
    .focus(s => s.bg(t.selected)).when(highlighted, el => el.bg(t.selected));
}
export function menuRow(t, { id, icon = null, label, hint = null, detail = null, trailing = null, reserveCheck = false, highlighted = false, enabled = true, dim = true, pointer = true, danger = false, keyboard = false, onClick, onHover = null, accessibility = label }) {
  return menuItemChrome(t, div().id(id), { enabled, highlighted, pointer })
    .flex().h(U.row).flex_none().px(8).gap(U.gap).items_center().rounded(U.radius)
    .role('button').accessibility_label(accessibility).when(danger,el=>el.text_color(t.ansi1))
    .when(!enabled && dim, el => el.disabled(true).opacity(0.4))
    .when(keyboard && enabled, el => el.tab_index(0).on_key_down((e,cx)=>{
      if(!['enter','space',' '].includes(e.key)||e.repeat||e.is_held||Object.values(e.modifiers??{}).some(Boolean))return;
      cx.stop_propagation();onClick(e,cx);
    }))
    .when(Boolean(onHover), el => el.on_hover((over, cx) => onHover(over, cx)))
    .on_click((e, cx) => { cx?.stop_propagation(); if (enabled) onClick(e, cx); })
    .when(icon !== null, el => el.child(slot(typeof icon === 'string' ? svg(icon).size(U.smallIcon).text_color(t.muted) : icon)))
    // A shaped, invisible reservation keeps bounded live details from changing
    // intrinsic menu width. Other rows keep their existing label/shortcut tree.
    .child(detail ? div().flex_1().min_w(0).flex().gap(U.gap).items_center()
      .child(div().flex_none().child(label))
      .child(div().relative().flex_none().text_size(11).text_color(t.dim)
        .child(div().opacity(0).child(detail.reserve ?? detail.text ?? ''))
        .child(div().absolute().inset_0().child(detail.text ?? '')))
      : div().flex_1().min_w(0).truncate().child(label))
    .when(reserveCheck, el => el.child(slot(trailing ?? div(), U.smallIcon)))
    .when(!reserveCheck && Boolean(trailing), el => el.child(trailing))
    // A minimum width, right-aligned like every shortcut: one-digit hints (1, 2…) take the same
    // room, so whatever sits before them (a role pill) lines up from row to row, and every hint
    // (1, ctrl-shift-t) ends on the same edge.
    .when(Boolean(hint), el => el.child(div().flex_none().min_w(16).flex().justify_end().text_size(11).text_color(t.dim).child(hint)));
}
// A line between groups of menu rows.
export function menuSeparator(t, id) {
  return div().id(id).flex_none().py(4).px(4).child(div().h(1).w_full().bg(t.border));
}
// A small label pill ("Max", "Owner", "Needs you"); the first letter is capitalised.
// `compact` fits a meta line; `tone` (a color) tints it for a status ("Needs you").
export function tag(t, id, label, { compact = false, tone = null, content = null } = {}) {
  const text = String(label ?? '').trim();
  return div().id(id).flex_none().px(6).rounded(tone ? 5 : 4).bg(tone ? `${tone}26` : t.hover).text_color(tone ?? t.muted)
    .when(Boolean(tone), el => el.font_semibold())
    .when(compact || Boolean(tone), el => el.h(tone ? 18 : 16).flex().items_center().text_size(tone ? 10.5 : 10))
    .when(!compact && !tone, el => el.py(2).text_size(U.meta))
    .child(content ?? (text.charAt(0).toUpperCase() + text.slice(1)));
}
// One menu contract: equal insets, explicit footprint parts, a shared minimum width that
// grows with content up to the maximum, and one trigger-to-menu gap for every trigger.
export const MENU = Object.freeze({ inset:4, border:1, heading:30, separator:9, minWidth:180, maxWidth:360, gap:2 });
export function menuWidth(element) { return element.min_w(MENU.minWidth).max_w(MENU.maxWidth); }
export function menuFootprint(rows, { headings=0, separators=0, gaps=0 } = {}) {
  return 2*(MENU.inset+MENU.border)+rows*U.row+headings*MENU.heading+separators*MENU.separator+gaps*U.rowGap;
}
export function menuSurface(t, element = div()) {
  return element.p(MENU.inset).pt(MENU.inset).pb(MENU.inset).rounded(8).border_1().border_color(t.border).bg(t.popover).shadow_md().text_size(U.font);
}
// Retain this keyed element across renders so native motion can interpolate targets.
export function reveal(element, visible) {
  return element.opacity(visible ? 1 : 0).transition("opacity", { duration: 140, easing: "ease-out" });
}
// One shell for every skin-owned dialog; bodies keep their own sizing/scroll policy.
export function dialogSurface(t, element = div(), { nativeFrame = false } = {}) {
  const surface = element.w_full().min_h(0).text_size(U.font).text_color(t.foreground);
  // App-owned palettes already have an outer border, radius, background and shadow.
  return nativeFrame ? surface : surface.rounded(U.dialogRadius).border_1().border_color(t.border).shadow_lg().bg(t.background);
}
export function dialogBody(element = div()) { return element.p(16); }
// Modal rails dock to the right; only content reserves a trailing gutter.
// parentInset compensates for an enclosing dialogBody without doubling the edge gap.
export const DIALOG_SCROLL = Object.freeze({ inset: 8, rightInset: 0, gutter: 8 });
export function dialogScrollFrame(element = div(), { parentInset = 0 } = {}) {
  return element.relative().min_h(0).ml(DIALOG_SCROLL.inset - parentInset)
    .mr(DIALOG_SCROLL.rightInset - parentInset).my(DIALOG_SCROLL.inset).overflow_hidden();
}
export function dialogScrollbar(element, { mode = 'scrolling' } = {}) {
  return element.mode(mode).absolute().inset_0();
}
export function dialogScrollArea(element = div(), options) {
  return dialogScrollFrame(element, options).overflow_y_scrollbar().mode('scrolling');
}
export function dialogScrollRow(element) { return element.mr(DIALOG_SCROLL.gutter); }
// Apply to an inner content stack, not the scrolling viewport: padding must not
// manufacture an overflow range for otherwise fitting pages.
export function dialogScrollBody(element = div(), { trailingInset = 0 } = {}) {
  return element.pl(DIALOG_SCROLL.inset).pr(2 * DIALOG_SCROLL.gutter + trailingInset).py(DIALOG_SCROLL.inset);
}
export function description(t, text) {
  return div().text_size(U.meta).line_height("18px").text_color(t.muted).child(text);
}
export function sectionHeading(t, text, about) {
  const title = div().text_size(16).font_semibold().text_color(t.foreground).child(text);
  return about ? div().flex().flex_col().pt(4).pb(12).gap(U.descriptionGap).child(title).child(description(t, about))
    : title.pt(4).pb(12);
}
// Native Popover owns trigger presses, outside-click dismissal, Escape and focus.
// Do not nest it in Select: two open-state owners can fight each other.
export function dropdownPlacement(bounds, height, viewportHeight, zoom = 1) {
  const b = bounds ?? { y: viewportHeight * 0.8, height: U.field * zoom };
  const below = viewportHeight - b.y - b.height - 12 * zoom;
  const above = b.y - 12 * zoom;
  const up = below < height * zoom && above > below;
  return { above: up, triggerHeight: b.height / zoom, height: Math.max(72, Math.min(height, (up ? above : below) / zoom)) };
}
// `align: 'right'` lines the surface up with the trigger's right edge (a wide popup
// from a button at the end of a row), like the folder browser.
// `openFill` keeps the trigger filled while open; a trigger that already declares its own
// hover passes `ownHover` so GPUI's single hover style is not replaced (it would drop e.g. text colour).
// `beside` ({width,height} of the trigger) opens next to the trigger instead of below it,
// top-aligned or, with `above`, bottom-aligned: a collapsed rail's trigger stays visible.
export function dropdown(id, trigger, content, { open, focus, onOpen, above = false, align = 'left', openFill = null, ownHover = false, beside = null }) {
  // Native anchoring already selects the appropriate trigger edge.
  // Every trigger uses the same MENU.gap above, below or beside; do not add its height again.
  const surface = !open ? null : beside
    ? div().flex().flex_col().relative().left(beside.width + MENU.gap).top(above ? beside.height : -beside.height).child(content)
    : div().flex().flex_col()
      .when(!above, e => e.pt(MENU.gap)).child(content)
      .when(above, e => e.child(div().h(MENU.gap).flex_none()));
  trigger.when(Boolean(openFill), el => el.when(!ownHover, el => el.hover(s => s.bg(openFill))).when(open, el => el.bg(openFill)));
  return Popover.new(id).open(open).overlay_closable(true).anchor(`${above ? "bottom" : "top"}_${align === 'right' ? 'right' : 'left'}`)
    .when(Boolean(focus), el => el.track_focus(focus)).on_open_change(onOpen).trigger(trigger)
    .when(open, e => e.content(surface));
}
// A text dropdown drawn as a hover pill: its padding hangs out to the left (ml(-inset)) so the
// text keeps its column, the chevron flips while open, and the menu's left edge lines up
// with the pill rather than the text. Use this for every pill-style dropdown.
export const PILL = Object.freeze({ inset: 6, menuShift: 8 });
export function pillChevron(open, size = U.smallIcon) {
  return svg(`mods/custom-workspace-chrome/chevron-${open ? 'up' : 'down'}.svg`).size(size).flex_none();
}
// `hover`: a stronger fill where the pill sits on a card (t.hover is tuned for the chrome).
export function pillTrigger(t, id, { label, open, children = [], chevronSize = U.smallIcon, hover = t.hover }) {
  return div().id(id).flex().h(U.control).px(PILL.inset).ml(-PILL.inset).gap(6).items_center().rounded(U.radius)
    .text_color(t.muted).cursor_pointer().hover(e => e.bg(hover))
    .role('button').accessibility_label(label)
    .children(children).child(pillChevron(open, chevronSize));
}
// The popover anchors to the trigger's layout box, not its hanging padding: pull the menu back.
// Pass the result to dropdown(): dropdown(id, pillTrigger(...), pillMenu(menu), options).
export function pillMenu(menu) {
  return menu.ml(-PILL.menuShift);
}
// Retained controller content, one native toggle owner. Handles are allocated on
// opening, never render; the trigger stays outside the popup's MENU.gap. Width is the
// shared content-sized range; `beside` opens next to a collapsed-rail trigger.
export function menuPopover(t, { id, owner, key = id, trigger, create, props = {}, height = 360, zoom = 1, enabled = true, onMove = null, openFill = t.hover, beside = null }) {
  const property = `${id}Menu`, boundsKey = `${id}Bounds`;
  if (owner[property]?.key !== key) owner[property] = null;
  const opening = owner[property];
  const close = cx => { owner[property] = null; cx.notify(); };
  const open = (shown, cx) => {
    if (!shown) { close(cx); return; }
    if (!enabled) return;
    const controller = create();
    controller.onDismiss = cx => { if(owner[property]?.controller===controller)close(cx); };
    controller.init(props, cx);
    let placement;
    try { if(owner[boundsKey]) placement = dropdownPlacement(owner[boundsKey], height, globalThis.window.viewport_size().height, zoom); } catch {}
    owner[property] = { key, controller, above: placement?.above ?? false };
    cx.notify();
  };
  trigger.on_mouse_move((e,cx) => { owner[boundsKey] = e.bounds; onMove?.(e,cx); })
    .on_mouse_down('left', e => { owner[boundsKey] = e.bounds; })
    .tab_index(enabled ? 0 : -1)
    .on_key_down((e, cx) => { if (enabled && ['enter', 'space', ' '].includes(e.key)) { cx.stop_propagation(); open(!owner[property], cx); } });
  const content = opening ? menuWidth(div()).child(opening.controller.render()) : null;
  return dropdown(`${id}-popup`, trigger, content, { open:Boolean(opening), focus:opening?.controller.handle, onOpen:open, above:opening?.above, openFill, ownHover:true, beside });
}
export function hotkey(value) {
  return String(value ?? "").trim().split(/\s+/).map(stroke => {
    const parts = stroke.replace(/\+/g, "-").split("-");
    // Uppercase letters in native bindings imply Shift; make it explicit.
    if (!stroke.includes("+") && /^[A-Z]$/.test(parts.at(-1)) && !parts.some(p => p.toLowerCase() === "shift")) parts.splice(-1, 0, "shift");
    return parts.join("-").toLowerCase();
  }).join(" ");
}
export function field(t, element, focused = false) {
  return control(t, element).px(U.gutter).border_color(focused ? t.input : t.border);
}
// One search treatment for Jump, font menus and worktree filtering.
export function searchField(t, state, { id, focused = false, onClear } = {}) {
  const filled = Boolean(state.value());
  return field(t, div(), focused).when(Boolean(id), e => e.id(id)).pr(4).flex().items_center().gap(U.gap).cursor_text()
    .on_mouse_down("left", (_e, cx) => { cx.stop_propagation(); state.focus(); })
    .child(slot(svg("mods/custom-workspace-chrome/search.svg").size(U.icon).text_color(t.muted)))
    .child(Input.new(state).flex_1().min_w(0).h_full().text_size(U.font).text_color(t.foreground))
    // Keep the trailing rail even when empty, so clearing never moves the editor.
    .child(filled ? iconButton(t, { id: `${id ?? 'search'}-clear`, icon: 'mods/custom-pane/close.svg', label: 'Clear search', tooltip: 'Clear search', color: t.muted,
      onClick: (_e, cx) => { state.set_value(''); onClear?.(); state.focus(); cx.notify(); } }) : div().size(U.insetControl).flex_none());
}
export function searchHeader(t, state, { id, fieldId, focused = false, onClear } = {}) {
  return div().when(Boolean(id), e => e.id(id)).w_full().flex_none().p(U.gutter).border_b(1).border_color(t.border)
    .child(searchField(t, state, { id: fieldId, focused, onClear }));
}
// One empty-state component for lists, pickers, panels and the main content. Match
// Herdr's quiet confirmation copy: no final period, consistent icon/spacing. Both
// sizes use the same colours and weights (dim icon, muted medium title, dim hint);
// only sizes and gaps differ. `compact` fits sidebar sections and lists, `roomy`
// the main content. `loading` shows the refresh glyph turning. Its drawing fills
// more of its box than the search glyph, so it is drawn smaller to look the same size.
export const LOADING_ICON_SIZE = 20;
export const EMPTY_STATE = Object.freeze({
  compact: Object.freeze({icon: 24, title: 13, hint: 12, gap: 8, textGap: 2, inset: 16}),
  roomy: Object.freeze({icon: 32, title: 15, hint: 13, gap: 12, textGap: 4, inset: 24}),
});
const sentence = text => String(text).trimEnd().replace(/\.+$/, '');
export function emptyState(t, { id, title = 'No results', icon = 'mods/custom-workspace-chrome/search.svg', hint = null, size = 'compact', loading = false } = {}) {
  const s = EMPTY_STATE[size] ?? EMPTY_STATE.compact, glyph = loading ? s.icon * LOADING_ICON_SIZE / 24 : s.icon;
  // Clipped, wrapping text: a short section or narrow sidebar never paints into its neighbours.
  return div().when(Boolean(id), e => e.id(id)).size_full().min_h(0).min_w(0).overflow_hidden().flex().flex_col().items_center().justify_center()
    .px(s.inset).gap(s.gap).text_center()
    // The margin keeps the smaller loading glyph in the same footprint.
    .child(svg(icon).size(glyph).flex_none().text_color(t.dim).when(loading, e => e.m((s.icon - glyph) / 2).spin(1000)))
    .child(div().flex().flex_col().items_center().gap(s.textGap).max_w_full().min_w(0)
      .child(div().text_size(s.title).font_medium().text_color(t.muted).whitespace_normal().child(sentence(title)))
      .when(hint != null && String(hint).trim() !== '', e => e.child(div().text_size(s.hint).font_normal().text_color(t.dim).whitespace_normal().child(sentence(hint)))));
}
// Hint copy for a shortcut, in the status bar's key format ("ctrl-shift-n").
// Without a binding there is no hint rather than a wrong one.
export function shortcutHint(keys, action) {
  const key = hotkey(keys);
  return key ? `Press ${key} to ${action}` : null;
}
export function menuHeading(t, text, element = div()) {
  return element.text_size(11).text_color(t.dim).child(text);
}
export function groupHeading(t, text, element = div()) {
  return element.text_size(U.font).font_semibold().text_color(t.foreground).when(text != null, e => e.child(text));
}
export function textButton(t, id, label, icon, onClick, { color = t.working, enabled = true } = {}) {
  return div().id(id).h(U.field).px(8).flex_none().flex().gap(5).items_center().justify_center().rounded(U.radius)
    .role("button").accessibility_label(label).text_size(U.font).text_color(color).disabled(!enabled)
    .when(!enabled, e => inactiveButton(e).opacity(0.4))
    .when(enabled, e => e.cursor_pointer().hover(s => s.bg(interactionFill(t))))
    .on_click((e, cx) => { cx.stop_propagation(); if (enabled) onClick(e, cx); })
    .when(Boolean(icon), e => e.child(svg(icon).size(U.smallIcon))).child(label);
}
// Buttons that sit side by side as one choice (a dialog footer's Cancel and its action) share
// one width: the widest label's. `peers` names the labels of the whole group; the others are
// laid out unseen under this button's own label, so its width is theirs too and a longer
// label widens every button instead of being clipped by a fixed width.
function buttonLabel(label, peers) {
  const others = [...new Set(peers ?? [])].filter(peer => peer && peer !== label);
  if (!others.length) return label;
  return div().flex().flex_col().items_center().flex_none()
    .child(div().whitespace_nowrap().child(label))
    .child(div().invisible().h(0).overflow_hidden().flex_none()
      .children(others.map(peer => div().whitespace_nowrap().child(peer))));
}
// The buttons of one group, in order, all as wide as the widest. Each spec is button()'s
// arguments by name: { id, label, onClick, primary, danger, success, enabled }.
export function buttonGroup(t, specs) {
  const peers = specs.map(spec => spec.label);
  return specs.map(({ id, label, onClick, ...options }) => button(t, id, label, onClick, { ...options, peers }));
}
export function button(t, id, label, onClick, { primary = false, danger = false, success = false, enabled = true, peers = null } = {}) {
  return control(t).id(id).px(U.gutter).flex().items_center().justify_center().role("button").font_medium()
    .disabled(!enabled).when(!enabled, e => inactiveButton(e).opacity(0.4))
    .when(primary && !danger && !success, e => e.bg(t.solid).border_color(t.solid).text_color(t.solid_foreground))
    .when(danger, e => e.bg(t.ansi1).border_color(t.ansi1).text_color("#ffffff"))
    // Success is GitHub's green go-ahead (a ready merge), from the theme's green.
    .when(success && !danger, e => e.bg(t.ansi2).border_color(t.ansi2).text_color("#ffffff"))
    .when(enabled, e => e.cursor_pointer().hover(s => primary || danger || success ? s.opacity(0.88) : s.bg(t.hover)))
    // Stop the press as well as the click: a button inside a reorderable card must not arm the
    // card's drag, whose release would then be swallowed by this click (see reorder.js `card`).
    .on_mouse_down('left', (_e, cx) => cx.stop_propagation())
    .on_click((e, cx) => { cx.stop_propagation(); if (enabled) onClick(e, cx); }).child(buttonLabel(label, peers));
}
// Dialogs share a title rail and a close action at the window's top-right.
export function dialogHeader(t, title, close, tools) {
  // The close square keeps even space above, below and to its right ((48 - 28) / 2).
  return div().id("dialog-header").relative().w_full().h(48).flex_none().pl(16).pr((48 - U.control) / 2).flex().items_center().gap(TRAILING.gap).border_b(1).border_color(t.border)
    .child(div().id("dialog-title").flex_1().min_w(0).text_size(16).font_semibold().text_color(t.foreground).child(title))
    .when(Boolean(tools), e => e.child(tools))
    .child(div().id("dialog-close").size(U.control).flex_none().flex().items_center().justify_center().rounded(U.radius)
      .role("button").accessibility_label("Close").text_color(t.muted)
      .hover(e => e.bg(interactionFill(t)).text_color(t.foreground))
      .on_mouse_down("left", (_e, cx) => cx.stop_propagation()).on_click(close)
      .child(svg("mods/custom-pane/close.svg").size(U.smallIcon)));
}
// Shared geometry for inputs, dropdown triggers, buttons and steppers.
export function control(t, element = div()) {
  return element.h(U.field).flex_none().rounded(U.radius).border_1().border_color(t.border)
    .bg(t.surface).text_size(U.font).text_color(t.foreground);
}
// Selected hover stays visibly selected instead of reverting to ordinary hover.
// Blend semantic colors so this also follows theme-picker overrides.
export function itemHover(t, selected) {
  if (!selected) return t.hover;
  const rgb = color => /^#[0-9a-f]{6}$/i.test(color ?? "")
    ? [1, 3, 5].map(i => parseInt(color.slice(i, i + 2), 16)) : null;
  const bg = rgb(t.selected), fg = rgb(t.foreground);
  if (!bg || !fg) return t.selected;
  return "#" + bg.map((c, i) => Math.round(c * 0.94 + fg[i] * 0.06).toString(16).padStart(2, "0")).join("");
}
export function chevron(t, open) {
  return svg(`mods/custom-workspace-chrome/chevron-${open ? "down" : "right"}.svg`).size(U.smallIcon).flex_none().text_color(t.dim);
}
// One icon + label gap per level puts each child icon under its parent's label.
// A blank level reserves the indent but has no more siblings to connect.
export function sidebarChildBranch(t, row, { lines, first, inset = 0, maxIndent = Infinity, branchId, stemId }) {
  const indent = U.icon + U.gap, gap = 4, stroke = 1.5, middle = U.subrow / 2;
  const parentHeight = lines.length === 1 ? U.row : U.subrow;
  // Fit whole steps only. Keep visible ancestor stems, not an elbow that
  // would cross the child icon once it stops moving to the right.
  const levels = Math.max(0, Math.floor(maxIndent / indent));
  const visible = lines.length > levels ? lines.slice(0, levels) : lines;
  return row.relative().h(U.subrow).pl(inset + visible.length * indent)
    .children(visible.flatMap((line, level) => {
      if (!line) return [];
      const left = inset + level * indent + U.icon / 2;
      const stem = () => div().absolute().left(left).w(stroke).border_l(stroke).border_color(t.input);
      // Overlap joins by one stroke to avoid hairline seams at fractional zoom.
      const join = U.rowGap + stroke;
      if (line === '│') return [stem().top(-join).h(U.subrow + join)];
      const rise = first ? U.rowGap + (parentHeight - U.icon) / 2 : join;
      const branch = stem().top(-rise).h(rise + middle).w(indent - U.icon / 2 - gap)
        .border_b(stroke).rounded_bl(line === '└' ? 6 : 0)
        .when(Boolean(branchId), el => el.id(branchId));
      if (line === '└') return [branch];
      const tail = stem().top(middle - stroke).h(U.subrow - middle + stroke);
      return [branch, tail.when(Boolean(stemId), el => el.id(stemId))];
    }));
}
const foldInset = 4, countGap = 4, countFont = 11, numberGap = 13;
export function sidebarAgentColumns(digits, width = 32) {
  // Geist Mono ships with Herdr. Every digit advances by 0.6 em.
  const foldWidth = U.insetControl + (digits ? countGap + digits * countFont * 0.6 : 0);
  // Mirror the space to the painted dot, discounting the fold's own inset.
  // With no counts, the open chevron's stroke ends at x=19 of 24 SVG units.
  const foldGap = numberGap + (U.icon - U.statusSize) / 2 - foldInset - (digits ? 0 : U.smallIcon * 5 / 24);
  return {width, foldWidth, foldGap, total: foldWidth + foldGap + width + numberGap + U.icon};
}
export function sidebarParentFold(t,{id,open,count,width,color=t.dim,onToggle}) {
  const padding = (U.insetControl - U.smallIcon) / 2;
  // Keep the full inset target and the child's status colour even on hover.
  return insetActionChrome(t, div().id(id), true, color).px(padding).mx(foldInset - padding).gap(countGap).flex().items_center()
    .when(width != null, el => el.w(width).flex_none().justify_between())
    .font_family('Geist Mono').text_size(countFont).text_color(color)
    .on_click((_e,cx)=>{cx.stop_propagation();onToggle(cx);})
    .child(chevron(t,open)).when(count != null,el=>el.child(String(count)));
}
// The time ends 13px before the 16px status slot. Header counts stay centred.
export function sidebarNumericSlot(t, id, value, { gap = 6, trailingSize = U.icon, centered = false, width = 32, foldGap, samples, onMeasure } = {}) {
  const end = numberGap - gap + (U.icon - trailingSize) / 2;
  const slot = div().flex().id(id).h(centered?U.insetControl:20).flex_none().items_center().justify_end()
    .when(foldGap != null, el => el.ml(foldGap - gap))
    .mr(centered?0:end);
  const label = div().w_full().when(centered,e=>e.text_center()).when(!centered,e=>e.text_right().whitespace_nowrap()).text_size(U.meta).text_color(t.dim).child(value);
  if (!samples) return slot.w(centered?U.insetControl:width).child(label);
  // Only the sample stack participates in intrinsic sizing. Overlay the real
  // label so even the first paint has the same right edge and vertical centre.
  return slot.relative().when(Boolean(onMeasure), el => el.on_size_change(onMeasure))
    .child(div().invisible().h(0).overflow_hidden().flex_none().text_size(U.meta)
      .children(samples.map(text => div().whitespace_nowrap().child(text))))
    .child(div().absolute().inset_0().flex().items_center().child(label));
}
// Sidebar metadata reuses Agents' 32px number rail: text ends 29px before
// the disclosure centre. 24px controls keep that centre on the 16px glyph slot.
export function sidebarMachineLabel(t, value, element = div()) {
  return element.max_w(48).truncate().text_size(U.meta).text_color(t.dim).child(value);
}
export function sidebarDisclosure(t, { id, open, label, onClick, enabled = true }) {
  // As in Agents, the native button role turns Enter/Space into a single click.
  return iconButton(t, { id, icon: chevron(t, open), label, onClick, enabled })
    .when(enabled, el => el.tab_index(0).focus(s => s.bg(subtleActionFill(t))));
}
// Machine and repository sections share the same shell and trailing chevron.
// Callers own click/hover guards and persistence; compact machines retain their icon.
export function sidebarSectionHeader(t, { id, label, open, compact = false, children = [], trailingSize = TRAILING.slot, gutter = 8, disclosure = null, gap = TRAILING.gap }) {
  return div().id(id).h(U.control).flex_none().flex().pl(compact ? 0 : 8).pr(compact ? 0 : trailingInset(trailingSize,gutter))
    .gap(gap).items_center().rounded(U.radius).text_size(U.meta).text_color(t.muted)
    .role('button').accessibility_label(`${open ? 'Collapse' : 'Expand'} ${label}`)
    .when(compact, el => railCentre(el).justify_center())
    .children(children)
    .when(!compact, el => el.child(disclosure ?? slot(chevron(t, open), trailingSize)));
}
// Mixes two #rrggbb theme colors (b's share = amount), so blends follow every theme.
export function blend(a, b, amount) {
  const rgb = c => /^#[0-9a-f]{6}/i.test(c ?? "") ? [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)) : null;
  const x = rgb(a), y = rgb(b);
  return x && y ? "#" + x.map((v, i) => Math.round(v * (1 - amount) + y[i] * amount).toString(16).padStart(2, "0")).join("") : a;
}
// Hover on a card: t.hover is tuned for the darker chrome and barely shows on a card, so
// add the status bar's step (t.hover − t.chrome) to whatever the row sits on instead.
export function raisedHover(t, base = t.surface) {
  const rgb = c => /^#[0-9a-f]{6}/i.test(c ?? "") ? [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)) : null;
  const on = rgb(base), hover = rgb(t.hover), chrome = rgb(t.chrome);
  if (!on || !hover || !chrome) return t.hover;
  return "#" + on.map((v, i) => Math.max(0, Math.min(255, v + hover[i] - chrome[i])).toString(16).padStart(2, "0")).join("");
}
// The panel an open collapsible draws behind its header and body: `tint` of the way from the
// card it sits on (`on`) toward the other base color (0.5 = halfway, 1 = all the way), so
// it reads on light and dark cards alike. A dark card needs more to stand out.
export const collapsiblePanel = (t, on = t.surface, tint = 0.5) => blend(on, on === t.background ? t.surface : t.background, tint);
export const COLLAPSE_MOTION = 180; // expand/collapse ms
// A collapsible section. Closed, it is one row: the title, then `trailing` (a count, a
// status, tools). Open, the header and its body share one panel that fades in behind both,
// so they read as one block. `chevron` places the arrow: "start" (right/down, before the
// title) or "end" (down/up, in a control-sized box after `trailing`).
// The block bleeds `inset` px past its parent on both sides, so the closed title lines up
// with the text around it; the header and body keep `inset` px inside the panel.
// `tint` sets how strongly the panel differs from `on`; `panel` gives an exact color instead.
// `bodyHeight` (the body's content height, when the caller knows it) lets the body slide
// open; without it the body simply appears. Ids: `${id}` block, `${id}-toggle` header,
// `${id}-panel`, `${id}-chevron`, `${id}-body`. A collapsed body without `bodyHeight` is
// not rendered.
// Rows people click to open or expand something (Look > Statusbar > Left sidebar, a plugin's
// page rows, every collapsible header: plugin sections, Usage's Resets) share one height,
// so they read as one control.
export const SETTINGS_ROW = U.field;
// Plugins' card padding is the Settings control boundary. Hanging disclosure
// targets extend half a gap beyond widget edges, without moving the widgets.
export const SETTINGS_COLUMN = Object.freeze({ inset: U.control / 2, bleed: U.gap });
export const settingsControlInset = (context = 'page') => context === 'card' ? 0 : SETTINGS_COLUMN.inset;
export const settingsChevronInset = (context = 'page') => settingsControlInset(context) - U.gap / 2;
// The clickable row shell: hover fill bleeds 8px left; on the right it stops where a
// trailing chevron's visible glyph ends (Lucide's chevron leaves its right third blank).
// `tall`: the row has a description under its label and sizes to it instead.
export function settingsRow(t, id, { label, tall = false, context = 'page', onOpen = null } = {}) {
  const hover = onOpen && context === 'card' ? raisedHover(t, t.background) : t.hover;
  // The hover reaches 8px past the content on both sides, like a section header's; the
  // chevron (chevronSlot) ends at the content edge, under the section's own chevron.
  return div().id(id).flex().items_center().w_auto().self_stretch().ml(-8).mr(-8).flex_none()
    .px(8).pr(8 + settingsChevronInset(context)).when(tall, el => el.py(6)).when(!tall, el => el.h(SETTINGS_ROW)).gap(U.gap).rounded(U.radius)
    .cursor_pointer().hover(el => el.bg(hover)).role("button").accessibility_label(label)
    .when(Boolean(onOpen), el => el.tab_index(0).focus(e => e.bg(hover))
      .on_mouse_down('left', (_e, cx) => cx.stop_propagation())
      .on_click((_e, cx) => onOpen(cx))
      .on_key_down((e, cx) => {
        if (!['enter', 'space', ' '].includes(e.key)) return;
        cx.stop_propagation(); onOpen(cx);
      }));
}
// The chevron at the right edge of a row: a collapsible section's (up/down) and a row that opens
// a page (right) share it, so every one in a column sits on the same centre at the same size.
export function chevronSlot(t, direction, id = null) {
  return div().when(Boolean(id), el => el.id(id)).size(U.control).flex_none().flex().items_center().justify_center().text_color(t.muted)
    .child(svg(`mods/custom-workspace-chrome/chevron-${direction}.svg`).size(U.smallIcon));
}
// `keyboard` opts a header into Tab/Enter/Space; interactive trailing controls must consume their own events.
export function collapsible(t, { id, title, open, onToggle, chevron: side = "start", trailing = null, label = null,
  height = SETTINGS_ROW, on = t.surface, tint = 0.5, panel: fill = null, inset = 8, bodyInset = inset, bodyEnd = 0, bodyPadY = 4, bodyGap = 2, bodyHeight: givenHeight = null, measured = null, zoom = 1, keyboard = false, bleed = true, endInset = inset / 2 }, body) {
  const panel = fill ?? collapsiblePanel(t, on, tint);
  // A body slides open and shut when its height is known: given (Usage's Resets), or
  // `measured`, an object the caller keeps: the body is then laid out even while closed (in
  // the zero-height clip) and reports its height there, so the first open slides too.
  const measuring = givenHeight === null && measured && typeof measured === "object";
  const bodyHeight = givenHeight ?? (measuring ? measured[id] ?? 0 : null);
  const arrow = side === "end"
    // Its own hover square, like a space row's chevron in the sidebar.
    ? chevronSlot(t, open ? "up" : "down", `${id}-chevron`).rounded(U.radius).hover(s => s.bg(t.hover).text_color(t.foreground))
    : svg(`mods/custom-workspace-chrome/chevron-${open ? "down" : "right"}.svg`).size(U.smallIcon).flex_none().text_color(t.muted);
  const header = div().id(`${id}-toggle`).flex().items_center().w_full().h(height).gap(side === "end" ? U.gap : 6)
    // An end chevron sits near the edge, like a space row's: half the inset on the right.
    .px(inset).when(side === "end", el => el.pr(endInset)).rounded(U.radius).cursor_pointer()
    .hover(e => e.bg(raisedHover(t, open ? panel : on)))
    .role("button").accessibility_label(label ?? `${open ? "Collapse" : "Expand"} ${title}`)
    .on_mouse_down("left", (_e, cx) => cx.stop_propagation())
    .on_click(onToggle)
    .when(keyboard, el => el.tab_index(0).focus(e => e.bg(raisedHover(t, open ? panel : on)))
      .on_key_down((e, cx) => {
        if (!['enter', 'space', ' '].includes(e.key)) return;
        cx.stop_propagation(); onToggle(e, cx);
      }))
    .when(side !== "end", el => el.child(arrow))
    .child(div().flex_1().min_w(0).truncate().text_size(U.font).text_color(t.foreground).child(title))
    .when(Boolean(trailing), el => el.child(trailing))
    .when(side === "end", el => el.child(arrow));
  // `bodyEnd` keeps the body's right column clear of an end chevron, so body controls end
  // under the header's trailing controls instead of under the chevron.
  const content = () => div().id(`${id}-body`).flex().flex_col().w_full().pl(bodyInset).pr(bodyInset + bodyEnd).pt(bodyPadY).pb(bodyPadY).gap(bodyGap)
    .when(measuring, el => el.flex_none().on_size_change((size, cx) => {
      // Native measurements are window px; h()/padding are logical px. Feeding a
      // scaled height back into the clip leaves a zoom-sized tail in every section.
      const next = Math.max(0, Math.round((size?.height ?? 0) / zoom - 2 * bodyPadY));
      if (measured[id] !== next) { measured[id] = next; cx.notify(); }
    }))
    .child(body());
  // The panel stays declared while closed: a transition only runs from a value it has seen.
  // Inside a padded card the fill hangs `inset` into the card padding so labels keep the
  // card's text column; directly on a page (`bleed: false`) the fill is the content column
  // itself, so it never reaches past the toggle column or under the scrollbar.
  return div().id(id).relative().flex().flex_col().when(bleed, el => el.mx(-inset))
    .child(div().id(`${id}-panel`).absolute().inset_0().rounded(U.radius).bg(panel)
      .opacity(open ? 1 : 0).transition("opacity", { duration: COLLAPSE_MOTION, easing: "ease-out" }))
    .child(header)
    // A known height slides: the clip has no padding (at height 0 nothing may show).
    .when(bodyHeight !== null, el => el.child(div().id(`${id}-clip`).overflow_hidden()
      .h(open ? bodyHeight + 2 * bodyPadY : 0).transition("height", { duration: COLLAPSE_MOTION, easing: "ease-out" })
      .child(content())))
    .when(bodyHeight === null && open, el => el.child(content()));
}
export function badge(label, fill, foreground = "#ffffff") {
  return div().size(U.icon).flex_none().rounded(4).bg(fill).flex().items_center().justify_center()
    .text_size(10).font_medium().text_color(foreground).child(label);
}
// A small text pill after a profile name (its launch role). Presentation only.
// `status`: the same shape as an agent row's "Needs you" pill (18px, semibold, tinted fill), in a
// neutral grey, for tags at a sidebar row's right edge.
export function rolePill(t, label, { status = false } = {}) {
  if (status) return div().flex_none().px(6).h(18).rounded(5).bg(`${t.muted}26`).text_size(10.5).font_semibold()
    .text_color(t.muted).flex().items_center().child(label);
  return div().flex_none().h(16).px(5).rounded(4).border_1().border_color(t.border).flex().items_center()
    .text_size(10).font_medium().text_color(t.muted).child(label);
}
// The role as an action on a menu row (start that profile in the role), drawn like Settings ›
// Plugins' row buttons (Check), but compact enough for a menu: 20px, 11px medium text.
// Its click is its own: the row's click (the plain launch) never fires with it.
export function rolePillButton(t, { id, label, tooltip = null, enabled = true, revealed = true, onClick }) {
  return control(t).id(id).h(20).min_h(20).max_h(20).px(6).flex().items_center().justify_center()
    .whitespace_nowrap().text_size(11).font_medium().child(label)
    .role('button').accessibility_label(tooltip ?? label).disabled(!enabled).tab_index(enabled?0:-1).when(!enabled, inactiveButton)
    // Retain the target in Tab order; native focus reveals it even after pointer exit.
    .opacity(revealed ? (enabled?1:0.4) : 0)
    .when(Boolean(tooltip), el => el.tooltip(tooltip))
    .when(enabled, el => el.cursor_pointer()
      .hover(s => s.opacity(1).bg(itemHover(t,true)).border_color(t.input))
      .focus(s => s.opacity(1).bg(itemHover(t,true)).border_color(t.input)))
    .on_mouse_down('left', (_e, cx) => cx.stop_propagation())
    // Focused, Enter/Space start it like a click, and the menu or row never sees the key.
    .on_key_down((e, cx) => { if (['enter', 'space', ' '].includes(e.key)) { cx?.stop_propagation(); if (enabled) onClick(e, cx); } })
    .on_click((e, cx) => { cx?.stop_propagation(); if (enabled) onClick(e, cx); });
}
// Glyph and hit target are separate. Fixed slots preserve the text rail even
// for different program logos and while hover-only actions appear.
export function slot(child, size = U.icon) {
  return div().size(size).flex_none().flex().items_center().justify_center().child(child);
}
export function action(child, size = U.control) {
  return div().size(size).flex_none().flex().items_center().justify_center().child(child);
}

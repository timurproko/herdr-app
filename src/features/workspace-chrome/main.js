// Custom skin: presentation-only clone of Herdr App 0.1.13's workspace-chrome.
import { View, div, image, svg } from "gpui-kit";
import { h_flex, v_flex } from "gpui-base";
import { U, TRAILING, trailingInset, slot, activity, interactionFill, menuSurface, menuItemChrome, menuFootprint, menuRow, menuPopover, MENU } from "./ui.js";
import { openSettings } from './settings-dialog.js';
import { FOOTER_ITEMS, footerItems, footerVisible, moveFooter } from './sidebar-footer.js';
import { enterCustom } from "./look.js";
import { restoreFrames } from "./startup.js";
import { initPalettePolicy } from './palette-startup.js';
import { pluginEvent } from './plugins.js';
import { contentEmptyView, syncContentEmpty } from './content-empty.js';
import { reorder, groupedInsertion } from './reorder.js';
import { initCustomizationUpdates, customizationUpdateSnapshot, customizationUpdateActive, customizationUpdateAvailable, observeCustomizationUpdates, invalidateCustomizationUpdates, customizationUpdateNeedsService, serviceCustomizationUpdate } from './customization-updates.js';
import { refreshPluginUpdates, pluginUpdateSnapshot, pluginUpdateActive, pluginUpdateAvailable, pluginUpdateNeedsService, servicePluginUpdates, stopPluginUpdates, watchPluginUpdateExpiry } from './plugins-updates.js';
import { mountUpdateReceiver, unmountUpdateReceiver, nativeCheckRequested } from './update-owner.js';
import { theme, run, props, window, shared, setShared, updates, layout, openOverlay, closeOverlay, settings } from "./host.js";

function find(node, id) {
  if (node?.id === id) return node;
  for (const child of node?.children ?? []) {
    const found = find(child, id);
    if (found) return found;
  }
  return null;
}

// Both widths read the same snapshots. A run replaces the steady marker, never
// stacks a second dot or changes its color. The menu row stays availability-only.
function withUpdateDot(el, t) {
  const native = updates(), custom = customizationUpdateSnapshot(), plugins = pluginUpdateSnapshot();
  const active = (native.checking && nativeCheckRequested()) || (native.core?.updating && !native.core.managed) ||
    customizationUpdateActive(custom) || pluginUpdateActive(plugins);
  const available = native.app.ready || customizationUpdateAvailable(custom) || pluginUpdateAvailable(plugins);
  if (!active && !available) return el;
  const dot = active ? activity(t.accent, 6) : div().size(6).rounded_full().bg(t.accent);
  return el.child(dot.absolute().top(2).right(2));
}

// The collapsed rail's footer shortcuts: the shared anchored menu, opened beside the rail.
// Rows run the same footer actions as the expanded footer; pointer hover and keyboard
// targets use the shared row chrome, and the Settings update dot stays a marker.
class RailFooterMenu {
  init({ choose, updateDot }, cx) { this.choose = choose; this.updateDot = updateDot; this.at = -1; this.keyboard = false; this.handle = cx.focus_handle(); this.handle.focus(); }
  render() {
    const t = theme(), items = footerItems();
    const pick = (item, cx) => { this.onDismiss?.(cx); this.choose(item.id); };
    return menuSurface(t, v_flex()).id('sidebar-rail-footer-menu').track_focus(this.handle).text_color(t.foreground)
      .on_key_down((e, cx) => {
        if (e.key === 'escape') this.onDismiss?.(cx);
        else if (e.key === 'down' || e.key === 'up') {
          this.at = this.at < 0 ? (e.key === 'down' ? 0 : items.length - 1) : (this.at + (e.key === 'down' ? 1 : -1) + items.length) % items.length;
          this.keyboard = true; cx.notify();
        } else if ((e.key === 'enter' || e.key === 'space') && items[this.at]) pick(items[this.at], cx);
        else return;
        cx.stop_propagation();
      })
      .children(items.map((item, index) => menuRow(t, { id: `rail-footer-${item.id}`, icon: item.icon, label: item.label,
        highlighted: this.keyboard && this.at === index, pointer: !this.keyboard,
        trailing: item.id === 'settings' && this.updateDot() ? div().size(6).flex_none().rounded_full().bg(t.accent) : null,
        onHover: (over, cx) => { if (over && this.keyboard) { this.keyboard = false; this.at = -1; cx.notify(); } },
        onClick: (_e, cx) => pick(item, cx) })));
  }
}

// The sidebar's rail goes by its width, not a flag: dragging its edge narrows it too.
const narrow = () => (find(layout(), "sidebar")?.size?.px ?? Infinity) < 160;

// To the rail (on macOS wide enough for the traffic lights), or back to the width it had.
function toggleSidebar() {
  const width = find(layout(), "sidebar")?.size?.px;
  if (!narrow()) setShared("sidebar.width", width);
  // Mods edited before the rail went by width still read the flag.
  setShared("sidebar.collapsed", !narrow());
  run("layout.resize", { id: "sidebar", px: narrow() ? (shared("sidebar.width") ?? 268) : window()?.platform === "macos" ? 76 : 44 });
}

export default class WorkspaceChrome extends View {
  init(_props, cx) {
    if (props()?.footerMenu) {
      this.at = -1;
      this.handle = cx.focus_handle();
      this.handle.focus();
      return;
    }
    if (props()?.empty) return;
    if (!props()?.footer) {
      enterCustom(this, cx);
      restoreFrames(cx);
      initPalettePolicy(this, cx);
      mountUpdateReceiver(this);
      initCustomizationUpdates(this, cx, 'custom-workspace-chrome', { chrome: true, onCheck: cx => refreshPluginUpdates(this, cx) });
    }
  }
  close() {
    if (props()?.empty) return;
    this.sidebarClosed = true;
    this.paletteTimer?.cancel();
    this.customUpdateClosed = true;
    this.pluginUpdatesClosed = true;
    stopPluginUpdates(this);
    unmountUpdateReceiver(this);
    this.customAutoTimer = null;
    this.customAutoDirty = false;
    pluginEvent('sidebar.close', { owner:this });
  }
  button(id, label, action) {
    const t = theme();
    return div().id(id).size(U.control).flex_none().flex().items_center().justify_center().rounded(U.radius).text_color(t.muted).hover(s => s.bg(interactionFill(t)).text_color(t.foreground))
      .on_mouse_down("left", (_e, cx) => cx.stop_propagation()).on_click(action).child(label);
  }
  footerEntries() {
    return [{ id: 'configure', label: 'Configure', icon: 'mods/custom-workspace-chrome/settings.svg' }];
  }
  footerMenu(t) {
    const entries = this.footerEntries();
    return menuSurface(t, v_flex()).id('sidebar-footer-menu').w_full().track_focus(this.handle)
      .on_key_down((e, cx) => {
        const key = e.key;
        if (key === 'escape') closeOverlay(props().overlay);
        else if (key === 'down' || key === 'up') {
          this.at = this.at < 0 ? (key === 'down' ? 0 : entries.length - 1)
            : (this.at + (key === 'down' ? 1 : -1) + entries.length) % entries.length;
          cx.notify();
        } else if ((key === 'enter' || key === 'space') && this.at >= 0) this.chooseFooter(entries[this.at]);
        else return;
        cx.stop_propagation();
      })
      .children(entries.map((item, index) => menuItemChrome(t,h_flex(),{highlighted:this.at===index}).id(`footer-toggle-${item.id}`)
        .h(U.row).px(8).gap(U.gap).items_center().rounded(U.radius).text_color(t.foreground)
        .role('menu_item').accessibility_label(item.label)
        .on_click(() => this.chooseFooter(item))
        .child(slot(svg(item.icon).size(U.smallIcon).text_color(t.muted)))
        .child(div().flex_1().child(item.label))));
  }
  chooseFooter(item) {
    closeOverlay(props().overlay);
    openSettings({ section: 'look', lookPage: 'sidebar' });
  }
  get drag() { return reorder(this, 'icons'); }
  openFooterMenu() {
    this.drag.reset();
    openOverlay({ mod: 'custom-workspace-chrome', kind: 'popup', frame: 'none', width: MENU.minWidth,
      height: menuFootprint(1), props: { footerMenu: true } });
  }
  openFooter(id) {
    const action = footerItems().find(item => item.id === id)?.action;
    if (!action) return;
    if (action.command === 'custom.settings') openSettings(action.args);
    else run(action.command, action.args);
  }
  footerUnit() {
    // Fit every enabled shortcut without pushing the mandatory Settings gear
    // outside the sidebar. The usual four shortcuts retain their 28px targets.
    const width = find(layout(), 'sidebar')?.size?.px ?? Infinity;
    return Math.min(U.control, Math.max(1, (width - 16) / footerItems().length));
  }
  footerTarget(e) {
    return groupedInsertion(e, {groups: {left: footerItems('left'), right: footerItems('right')},
      unit: this.footerUnit(), scale: this.drag.current?.scale, source: this.drag.current?.id});
  }
  dropFooter(at, cx) {
    const result = this.drag.take(at, cx);
    if (result?.kind === 'drop' && result.target) moveFooter(result.id, result.target.side, result.target.before);
    else if (result?.kind === 'click') this.openFooter(result.id);
  }
  cancelFooterDrag(cx) { this.drag.cancel(cx); }
  footerIcon(item, t) {
    const drag = this.drag, unit = this.footerUnit();
    return drag.item(div().id(item.id === 'machines' ? 'machine' : item.id).size(U.control).w(unit).flex_none().relative()
      .flex().items_center().justify_center().rounded(U.radius).text_color(t.muted), item.id,
      {hover: s => s.bg(interactionFill(t)).text_color(t.foreground), cursor: true, tooltip: item.label})
      .role('button').accessibility_label(item.label)
      .on_mouse_down('left', (e, cx) => {
        cx.stop_propagation();
        drag.begin(item.id, e, cx, {scale: (e.bounds?.width ?? unit) / unit, target: null});
      })
      .on_mouse_up('left', (_e, cx) => { cx.stop_propagation(); this.dropFooter(item.id, cx); })
      .on_mouse_down('right', drag.guard((_e, cx) => { cx.stop_propagation(); this.openFooterMenu(); }))
      .child(slot(svg(item.icon).size(Math.min(U.smallIcon, unit)), Math.min(U.icon, unit)))
      .when(item.id === 'settings', el => withUpdateDot(el, t));
  }
  footerGroup(side, t) {
    const items = footerItems(side), drag = this.drag;
    const active = drag.active && drag.target?.side === side;
    const marker = id => drag.marker(`footer-drop-${side}-${id}`, t.accent);
    // Empty groups must occupy zero width: reserving an icon slot shifts the
    // right-edge insertion line inward, while hit-testing uses the real edge.
    return h_flex().id(`footer-group-${side}`).relative().h(U.control).min_w(0).flex_none().items_center()
      .children(items.map(item => div().relative().flex_none()
        .child(this.footerIcon(item, t))
        .when(active && drag.target.before === item.id, el => el.child(marker(item.id)))))
      .when(active && !drag.target.before, el => el.child(marker('end').left(items.length * this.footerUnit() - 1)));
  }
  footerPreview(t) {
    const item = FOOTER_ITEMS.find(item => item.id === this.drag.view?.id);
    return item ? this.drag.preview('footer-drag', t, {icon: svg(item.icon).size(U.smallIcon)}) : null;
  }
  footerSurface(t) {
    return this.drag.surface(h_flex().id('sidebar-footer-controls').relative().size_full()
      .bg(t.chrome).border_t(1).border_color(t.border).px(8).py(4).items_center().text_size(U.meta),
      {release: (id, cx) => this.dropFooter(id, cx), target: e => this.footerTarget(e)})
      .on_mouse_down('right', this.drag.guard((_e, cx) => { cx.stop_propagation(); this.openFooterMenu(); }))
      .when(Boolean(this.drag.view), el => el.child(this.footerPreview(t)));
  }
  render(cx) {
    if (this.sidebarClosed) return div();
    if (props()?.footerMenu) return this.footerMenu(theme());
    // Custom's "No space open" block. It also hands the main area back to the tab
    // block as soon as a space is shown, even if Tabs is not mounted.
    if (props()?.empty) { syncContentEmpty(cx); return contentEmptyView(theme()); }
    if (!props()?.footer) {
      observeCustomizationUpdates(this, cx);
      if (this.updateReceiver) watchPluginUpdateExpiry(this, cx);
      if (this.updateReceiver && !this.updateWake && (pluginUpdateNeedsService(this) || customizationUpdateNeedsService(this))) {
        this.updateWake = true;
        cx.spawn(async task => {
          await Promise.resolve(); // Share publishes and native work must leave render.
          this.updateWake = false;
          if (this.sidebarClosed) return;
          servicePluginUpdates(this, task);
          serviceCustomizationUpdate(this, task);
        });
      }
      pluginEvent('sidebar.sync',{owner:this,cx});
      pluginEvent('updates.watch',{owner:this,cx,repository:'timurproko/herdr-app',
        onInvalidate:(cx,current)=>invalidateCustomizationUpdates(this,cx,current)});
    }
    const t = theme();
    const collapsed = narrow();
    if (props()?.footer) {
      const updateDot = () => footerVisible('settings') && Boolean(updates().app.ready || customizationUpdateAvailable() || pluginUpdateAvailable());
      if (collapsed) return this.footerSurface(t).justify_center()
        .when(FOOTER_ITEMS.some(item => footerVisible(item.id)), el => el.child(menuPopover(t, { id:'footer-menu', owner:this, key:footerItems().map(item => item.id).join(','),
          trigger: div().id('footer-menu').size(U.control).flex_none().flex().items_center().justify_center().rounded(U.radius).text_color(t.muted)
            .role('button').accessibility_label('Sidebar shortcuts').cursor_pointer().hover(s => s.bg(interactionFill(t)).text_color(t.foreground))
            .child(svg("mods/custom-workspace-chrome/more.svg").size(U.smallIcon)).relative()
            .when(footerVisible('settings'), el => withUpdateDot(el, t)),
          create: () => new RailFooterMenu(), props: { choose: id => this.openFooter(id), updateDot },
          height: menuFootprint(footerItems().length), zoom: settings().zoom, openFill: interactionFill(t), beside: { width: U.control, height: U.control } })));
      return this.footerSurface(t)
        .child(this.footerGroup('left', t))
        .child(div().flex_1())
        .child(this.footerGroup('right', t));
    }
    return h_flex().size_full().bg(t.chrome).pl(collapsed ? 0 : 16).pr(collapsed ? 0 : trailingInset(U.control)).gap(TRAILING.gap).items_center().text_size(U.font)
      .when(collapsed, el => el.justify_center())
      .when(window()?.platform === "macos" && !window()?.fullscreen && !collapsed, el => el.pl(76))
      .when(!collapsed, el => el.child(h_flex().flex_1().gap(8).items_center().child(image("frame/welcome/herdr.png").size(20).rounded(5)).child(div().font_medium().text_color(t.foreground).child("Herdr"))))
      .when(!collapsed, el => el.child(this.button("search", svg("mods/custom-workspace-chrome/search.svg").size(U.icon), () => run("mod.open", { name: "custom-picker" }))))
      // On the macOS rail the traffic lights fill the row; the agents list's » unfolds it.
      .when(!(collapsed && window()?.platform === "macos"), el => el.child(this.button("sidebar-toggle", svg("mods/custom-workspace-chrome/sidebar.svg").size(U.icon), toggleSidebar)));
  }
}

// Custom skin: presentation-only clone of Herdr App 0.1.13's agents.
// Agents in grouped or priority views; parents take their most urgent sub-agent's place.
// A viewed done agent stays in Done until left.

import { View, div, image, svg } from "gpui-kit";
import { v_flex, h_flex } from "gpui-base";
import { U, MENU, TRAILING, trailingInset, sidebarCompactItem, slot, itemHover, statusBulb, chevron, emptyState, sidebarNumericSlot, sidebarMachineLabel, sidebarChildBranch, sidebarParentFold, sidebarAgentColumns, subtleActionFill } from "./ui.js";
import { programIcon } from './program-icon.js';
import { GroupDisclosure } from './group-disclosure.js';
import { optionsPopover } from './panel-kit.js';
import { sidebarScroll } from './sidebar-scroll.js';
import { paneDirectory } from './directory.js';
import { pluginMenuItems, pluginWorkspaceLinks } from './plugins.js';
import { projectLinkedRows } from './workspace-links.js';
import { readLinkHover, writeLinkHover, clearLinkHover, linkHoverToken, gitPanelShown } from './link-hover.js';
import { agents, terminals, panes, focused, spaces, run, theme, shared, setShared, setAgentOrder, openOverlay, window, layout, settings } from "./host.js";

function find(node, id) {
  if (node?.id === id) return node;
  for (const child of node?.children ?? []) {
    const found = find(child, id);
    if (found) return found;
  }
  return null;
}

// The sidebar's rail goes by its width, not a flag: dragging its edge narrows it too.
const sidebarWidth = () => find(layout(), "sidebar")?.size?.px ?? Infinity;
const narrow = (width = sidebarWidth()) => width < 160;
const statusWidth = (status, compact) => !compact && status === 'blocked' ? 64 : U.icon;

// To the rail (on macOS wide enough for the traffic lights), or back to the width it had.
function toggleSidebar() {
  const width = find(layout(), "sidebar")?.size?.px;
  if (!narrow()) setShared("sidebar.width", width);
  // Mods edited before the rail went by width still read the flag.
  setShared("sidebar.collapsed", !narrow());
  run("layout.resize", { id: "sidebar", px: narrow() ? (shared("sidebar.width") ?? 268) : window()?.platform === "macos" ? 76 : 44 });
}

const clean = (s) => (s ?? "").replace(/^[^\p{L}\p{N}]+/u, "").trim();

// Session titles belong to the agent, never to its containing tab.
function title(agent) {
  const prog = agent.program?.name;
  const live = clean(agent.title);
  const telling = live && live !== prog && !/^[~/\\]|^[A-Za-z]:[\\/]/.test(agent.title ?? "") && !live.includes("@") && live.toLowerCase() !== agent.program?.key;
  return telling ? live : prog || "";
}
const RANK = { blocked: 4, done: 3, working: 2, idle: 1 };
// Header precedence is independent of Priority sorting: working beats done.
const GROUP_PRIORITY = ["blocked", "working", "done", "idle"];
// A sub-agent without a pane isn't in agents(): its raw word, error counting as
// blocked. It's never done: it reports to its parent, and the parent's done is the news.
const kidStatus = (k, listed) => {
  const s = listed.get(k.address) ?? k.status;
  return s === "error" ? "blocked" : s === "done" ? "idle" : s;
};
const SORTS = [
  { id: "priority", label: "Priority", icon: "clock" },
  { id: "grouped", label: "Space", icon: "layers" },
];
const sortOf = () => SORTS.find((s) => s.id === shared("agents.sort")) ?? SORTS[0];
const SECTION = { 4: "Needs you", 3: "Done", 2: "Working", 1: "Idle" };
const SECTION_STATUS = { 4: "blocked", 3: "done", 2: "working" };

function duration(ms) {
  const m = Math.floor(ms / 60000);
  if (m < 1) return "<1m";
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  return h < 24 ? `${h}h` : `${Math.floor(h / 24)}d`;
}

// The agent's icon from the app's program table: a one-color glyph or a picture.
export default class Agents extends View {
  init(_props, cx) {
    this.optionsFocus = cx.focus_handle();
    this.optionsTriggerFocus = cx.focus_handle();
    this.groupFolds = new GroupDisclosure(globalThis.localStorage, {key:'custom.agents.groups.disclosure'});
    this.folded = new Set();
    // Each agent's last state and when it changed (ms), kept across restarts.
    this.changed = JSON.parse(localStorage.getItem("changed") ?? "{}");
    this.pendingPins = JSON.parse(localStorage.getItem("pins") ?? "[]");
    if (!this.pendingPins.length) localStorage.removeItem("pins");
    this.migratingPins = new Set();
    // A fresh copy cannot be hovering an agent; drop a record a closed one left.
    this.linkToken = linkHoverToken('agents');this.hoveredAgent = null;
    clearLinkHover({ source: 'agents' });
    cx.timer.every(30000, (cx) => cx.notify());
  }

  // Pointer enter and leave on an agent row publish it for the Git panel, only
  // while Git shows its panel; pointer moves write nothing.
  agentLinkHover(address, hovered) {
    if (!hovered) {
      if (this.hoveredAgent === address) { this.hoveredAgent = null; clearLinkHover({ token: this.linkToken }); }
      return;
    }
    this.hoveredAgent = address;
    if (gitPanelShown()) writeLinkHover(this.linkToken, { source: 'agents', address });
  }

  // Per frame: an agent that ended or left while hovered, or a closed Git
  // panel, drops the record at once; a long still hover refreshes its age.
  syncLinkHover(list, cx) {
    const address = this.hoveredAgent;
    if (!address) return;
    if (!list.some(a => a.address === address) || !gitPanelShown()) {
      this.hoveredAgent = null; clearLinkHover({ token: this.linkToken });
      return;
    }
    cx?.timer?.after?.(0, () => { if (this.hoveredAgent === address && gitPanelShown()) writeLinkHover(this.linkToken, { source: 'agents', address }); });
  }

  // Stamps agents whose state changed. Done and idle count as one: looking at a
  // finished agent turns done into idle, and looking isn't the agent doing anything.
  track(list, now) {
    let dirty = false;
    for (const a of list) {
      const s = a.status === "done" ? "idle" : a.status;
      if (this.changed[a.address]?.s === s) continue;
      this.changed[a.address] = { s, at: now };
      dirty = true;
    }
    if (!dirty) return;
    // Gone and old: the list alone is empty right after a start.
    const listed = new Set(list.map((a) => a.address));
    for (const [k, c] of Object.entries(this.changed)) if (!listed.has(k) && now - c.at > 30 * 86400000) delete this.changed[k];
    localStorage.setItem("changed", JSON.stringify(this.changed));
  }

  // Keep offline pins until their terminal returns, and keep each pending until
  // core echoes the label so a failed write doesn't erase the old pin.
  migratePins(all) {
    const listed = new Map(all.filter((t) => t.state === "live").map((t) => [t.address, t]));
    const pending = this.pendingPins.filter((address) => {
      const terminal = listed.get(address);
      if (!terminal) return true;
      if (terminal.labels?.["herdr.pinned"]) return false;
      if (!this.migratingPins.has(address)) {
        this.migratingPins.add(address);
        run("terminal.pin", { terminal: address, pinned: true });
      }
      return true;
    });
    if (pending.length === this.pendingPins.length) return;
    this.pendingPins = pending;
    if (pending.length) localStorage.setItem("pins", JSON.stringify(pending));
    else localStorage.removeItem("pins");
  }

  since(a) {
    return this.changed[a.address]?.at ?? 0;
  }

  // Looking at a done agent makes it idle; it stays with Done until you leave
  // it rather than drop away under you. Any other change moves it at once.
  hold(list) {
    const cur = list.find((a) => a.focused);
    const same = cur && cur.address === this.held?.address;
    // Arriving, or any change but done turning idle, sets what it was.
    if (!same || cur.status !== "idle") this.held = cur ? { address: cur.address, rank: RANK[cur.status] ?? 0 } : null;
  }

  rank(a) {
    const sawDone = a.address === this.held?.address && this.held.rank === RANK.done && a.status === "idle";
    return sawDone ? RANK.done : RANK[a.status] ?? 0;
  }

  // Use the rendered groups' identities, independent of their machine/grouping policy.
  sortButton(t, sort) {
    const folds=this.groupFolds,collapsed=folds.collapsed;
    const rows=[...(this.groupIds.length?[{id:'disclosure',label:`${collapsed?'Expand':'Collapse'} all`,
      icon:`mods/custom-workspace-chrome/sections-${collapsed?'expanded':'collapsed'}.svg`,available:true}]:[]),
      ...SORTS.map((s,index)=>({...s,icon:`mods/custom-workspace-chrome/${s.icon}.svg`,available:true,selected:s.id===sort.id,
        ...(index===0?{heading:'Group agents by'}:{})}))];
    return optionsPopover(t,{id:'agents-options',triggerId:'ag-sort',label:'Agents options',focus:this.optionsFocus,triggerFocus:this.optionsTriggerFocus,
      state:this,key:this.groupKey,currentKey:()=>this.groupKey,rows,zoom:settings().zoom,
      capture:()=>({collapsed:!collapsed}),onChoose:(item,cx,opening)=>{
        if(item.id==='disclosure' && this.groupIds.length)folds.setAll(opening.collapsed);
        else if(SORTS.some(s=>s.id===item.id))setShared('agents.sort',item.id);
        cx.notify();
      }});
  }

  peek(addr) {
    run("terminal.peek", { terminal: addr });
  }

  menu(a) {
    openOverlay({ mod: "custom-menu", kind: "popup", frame: "none", width: MENU.minWidth, height: 88 + pluginMenuItems('agents.context', { terminal: a.address }).length * U.row,
      props: { tab: "agent", target: { terminal: a.address } } });
  }

  // Live sub-agents of `addr`, depth first, each with the tree lines in front of it.
  tree(all, addr, lead = []) {
    const kids = all.filter((k) => k.parent === addr && k.state === "live");
    return kids.flatMap((k, i) => {
      const last = i === kids.length - 1;
      return [
        { t: k, first: i === 0, lines: [...lead, last ? "└" : "├"] },
        ...this.tree(all, k.address, [...lead, last ? "" : "│"]),
      ];
    });
  }

  subRow(t, s, shown, compact, contentWidth = Infinity) {
    const k = s.t;
    const st = kidStatus(k, this.listed);
    const on = k.address === shown;
    const labelColor = on ? t.foreground : t.muted;
    const pic = programIcon(k.program, t.foreground);
    const inset = 8, right = 4;
    const maxIndent = contentWidth - inset - U.icon - U.gap - right;
    return sidebarChildBranch(t, h_flex(), { lines: s.lines, first: s.first, inset, maxIndent })
      .id(`sub-${k.address}`)
      .pr(right)
      .rounded(U.radius)
      .flex_none()
      .gap(0)
      .items_center()
      .text_size(U.meta)
      .when(on, (el) => el.bg(t.selected))
      .when(Boolean(this.linkedAgents?.has(k.address)), el => el.bg(itemHover(t, on)))
      .hover((s) => s.bg(itemHover(t, on)))
      .on_hover((hovered) => this.agentLinkHover(k.address, hovered))
      .on_click(() => this.peek(k.address))
      .on_mouse_down("right", (_e, cx) => { cx.stop_propagation(); this.menu({ address: k.address }); })
      .child(pic.mr(U.gap))
      .child(div().flex_1().min_w(0).truncate().text_color(labelColor).child(k.name || k.template || k.program?.name || k.address))
      .child(this.statusSlot(t, { status: st }, compact));
  }

  // compact: a ! for blocked where a header already says "Needs you".
  status(t, a, compact = false) {
    if (a.status === "working") return statusBulb(t, a.status);
    if (a.status === "blocked" && compact) return div().size(14).flex_none().rounded(4).bg(t.blocked + "26").text_size(10.5).font_bold().text_color(t.blocked).flex().items_center().justify_center().child("!");
    if (a.status === "blocked") return div().flex_none().px(6).h(18).rounded(5).bg(t.blocked + "26").text_size(10.5).font_semibold().text_color(t.blocked).flex().items_center().child("Needs you");
    // Once acknowledged, a finished agent becomes idle and uses the neutral bulb.
    return statusBulb(t, a.status).mx(3);
  }

  statusSlot(t, a, compact) {
    // Ordinary icons share one rail; only an actual labelled badge needs extra width.
    return h_flex().w(statusWidth(a.status, compact)).h(20).flex_none().items_center().justify_center()
      .child(this.status(t, a, compact));
  }

  render(cx) {
    const t = theme();
    this.groupFolds ??= new GroupDisclosure(globalThis.localStorage, {key:'custom.agents.groups.disclosure'});
    this.groupFolds.sync();
    const width = sidebarWidth(), collapsed = narrow(width);
    const rowWidth = width - 2 * 8; // sidebarScroll's horizontal gutters
    // Match the options hover box's clear top/right gaps without changing its
    // size, the 32px header or Spaces. The compact button stays rail-centred.
    const headerGap = collapsed ? (find(layout(), "sidebar").size.px - U.control) / 2 : trailingInset(U.control);
    const sort = sortOf();
    const directoryPanes = panes(), all = terminals(), selection = focused();
    const nativeSpaces = spaces();
    const directorySpaces = new Map(nativeSpaces.map(s => [s.id, s]));
    const byPane = new Map(directoryPanes.map(p => [p.pane, p]));
    const byTerminal = new Map(directoryPanes.map(p => [p.terminal, p]));
    let list = agents().map(a => {
      // Resolve this agent, never its space's selected tab. Focus changes must
      // not relabel every sibling or borrow another terminal's folder.
      const space = directorySpaces.get(a.space);
      // A space someone named keeps all its agents under that name, whatever
      // folder each tab is in; only auto-named spaces group by folder.
      const machine = space?.machine ?? (a.address.split('/').slice(0, -1).join('/') || null);
      if (space?.named === true && space.name) return { ...a, group_name: space.name, group_machine: machine };
      const directory = paneDirectory(byPane.get(a.pane) ?? byTerminal.get(a.address), all, selection);
      const path = directory.cwd;
      // One folder, spelled in different cases on Windows, keeps one heading.
      const folder = path ? JSON.stringify([machine, /^[A-Za-z]:|^\/\//.test(path) ? path.toLowerCase().replace(/[\\/]+$/, '').replace(/\\/g, '/') : path]) : null;
      return { ...a, group_name: directory.name || space?.name || a.space_name, group_folder: folder, group_machine: machine };
    });
    this.listed = new Map(list.map((a) => [a.address, a.status]));
    this.migratePins(all);
    // Agents tied to the pull request hovered in Git: only listed live ones.
    const gitHover = readLinkHover('agents');
    const hoverSet = gitHover ? new Set(gitHover.addresses) : null;
    const liveTerminals = hoverSet ? new Set(all.filter(x => !x.state || x.state === 'live').map(x => x.address)) : null;
    this.linkedAgents = hoverSet ? new Set(list.map(a => a.address).filter(address => hoverSet.has(address) && liveTerminals.has(address))) : null;
    if (hoverSet) for (const x of all) if (hoverSet.has(x.address) && liveTerminals.has(x.address)) this.linkedAgents.add(x.address);
    this.syncLinkHover(list, cx);
    const shown = selection?.agent;
    const now = Date.now();
    this.track(list, now);
    this.hold(list);
    const byPriority = sort.id === "priority";
    const descendants = new Map(list.map(a => [a.address, this.tree(all, a.address)]));
    const urgency = new Map(list.map((a) => [a.address, Math.max(this.rank(a), ...descendants.get(a.address).map((s) => RANK[kidStatus(s.t, this.listed)] ?? 0))]));
    const rankOf = (a) => urgency.get(a.address);
    if (byPriority) list = [...list].sort((x, y) => rankOf(y) - rankOf(x) || this.since(y) - this.since(x) || y.seq - x.seq);
    const pinned = list.filter((a) => a.pinned);
    const rest = list.filter((a) => !a.pinned);
    // One heading per displayed name: equal names combine on one machine and
    // across machines; each row keeps its own machine label.
    let groups = pinned.length ? [{ id: "pinned", label: "Pinned", status: null, members: pinned }] : [];
    const byGroup = new Map(), folderNames = new Map();
    for (const a of rest) {
      const r = rankOf(a) || RANK.idle;
      let name = a.group_name || a.space_name || "";
      if (a.group_folder) {
        if (folderNames.has(a.group_folder)) name = folderNames.get(a.group_folder);
        else folderNames.set(a.group_folder, name);
      }
      const id = byPriority ? `sec-${r}` : `sp-${name}`;
      let group = byGroup.get(id);
      if (!group) {
        group = { id, label: byPriority ? SECTION[r] : name, status: byPriority ? SECTION_STATUS[r] : null, members: [] };
        byGroup.set(id, group);
        groups.push(group);
      }
      group.members.push(a);
    }
    if (!byPriority) {
      // Match Spaces' full displayed order, including attached children even
      // when folded there. Presentation links grant no native action authority.
      const rows=projectLinkedRows(nativeSpaces.map(w=>({w})),pluginWorkspaceLinks({presentation:true}));
      const machines=[...new Set([...nativeSpaces.map(s=>s.machine),...rest.map(a=>a.group_machine)].filter(Boolean))].sort();
      const machineRank=new Map([null,...machines].map((machine,i)=>[machine,i]));
      const spaceRank=new Map(rows.map((row,i)=>[row.w.id,i]));
      // A group sits at its earliest member: machine block first, then Spaces order.
      const rank=group=>group.members.map(a=>[machineRank.get(a.group_machine??null),spaceRank.get(a.space)??Infinity])
        .reduce((m,k)=>(k[0]-m[0]||k[1]-m[1])<0?k:m);
      const ranks=new Map(groups.map(group=>[group,rank(group)]));
      groups.sort((a,b)=>Number(b.id==='pinned')-Number(a.id==='pinned') ||
        ranks.get(a)[0]-ranks.get(b)[0] || ranks.get(a)[1]-ranks.get(b)[1]);
    }
    this.groupIds=collapsed?[]:groups.map(g=>g.id);
    this.groupKey=JSON.stringify([sort.id,this.groupIds]);
    list = groups.flatMap((g) => g.members);
    setAgentOrder(list.map((a) => a.address));

    // Size one set of columns from displayed rows only. A folded group's
    // contents must not reserve space, nor should an expanded parent's count.
    const ages = new Map();
    let digits = 0, hasParents = false;
    for (const g of groups) {
      if (collapsed || this.groupFolds.has(g.id)) continue;
      for (const a of g.members) {
        const when = this.since(a), count = descendants.get(a.address).length;
        ages.set(a.address, when ? duration(now - when) : '');
        if (!count) continue;
        hasParents = true;
        if (this.folded.has(a.address)) digits = Math.max(digits, String(count).length);
      }
    }
    const columns = sidebarAgentColumns(digits, hasParents ? this.ageWidth : undefined);
    const left = 8, right = 4, metaGap = 6;
    // Budget the icon, name gutters and full attention badge before the grid.
    const compactBadge = hasParents && rowWidth < left + U.icon + 2 * U.gap +
      statusWidth('blocked', false) + metaGap + columns.total + right;
    const zoom = settings().zoom || 1;
    // One intrinsic, non-shrinking column lets GPUI measure the widest time
    // in the current UI font, without guessing widths from string lengths.
    const probe = hasParents && h_flex().absolute().left(0).top(0).w(0).h(0).overflow_hidden().invisible()
      .child(v_flex().id(`agent-time-width-${zoom}`).flex_none().text_size(U.meta)
        .children([...new Set(ages.values())].map(text => div().whitespace_nowrap().child(text)))
        .on_size_change(({width}, cx) => {
          if (width > 0 && width / zoom !== this.ageWidth && (settings().zoom || 1) === zoom) {
            this.ageWidth = width / zoom;
            cx.notify();
          }
        }));
    const withKids = (a, i) => {
      const subs = collapsed ? [] : descendants.get(a.address);
      const r = row(a, i, subs);
      if (!subs.length || this.folded.has(a.address)) return [r];
      // A wide Needs you badge must limit the whole tree, not just its row:
      // descendants and sibling stems share their parents' displayed columns.
      const rail = subs.reduce((max, s) => Math.max(max, statusWidth(kidStatus(s.t, this.listed), byPriority)), 0);
      return [r, ...subs.map((s) => this.subRow(t, s, shown, byPriority, rowWidth - rail))];
    };

    // The fold chevron; folded, the count too, colored by the most urgent one.
    const fold = (a, subs) => {
      const sts = subs.map((s) => kidStatus(s.t, this.listed));
      const top = sts.reduce((m, s) => ((RANK[s] ?? 0) > (RANK[m] ?? 0) ? s : m), null);
      const open = !this.folded.has(a.address);
      return sidebarParentFold(t,{id:`fold-${a.address}`,open,count:subs.length,width:columns.foldWidth,color:open?t.dim:(t[top]??t.dim),onToggle:cx=>{
        open ? this.folded.add(a.address) : this.folded.delete(a.address);cx.notify();
      }});
    };

    // Rows show only the session title, in priority, pinned and grouped views.
    // Folder names belong to the optional space group header, not each row.
    const labels = new Map(list.map(a => [a.address, title(a)]));
    const label = (a) => labels.get(a.address);

    // A folded parent stands in for a linked sub-agent it hides.
    const linkedRow = (a, subs = []) => Boolean(this.linkedAgents && (this.linkedAgents.has(a.address)
      || (this.folded.has(a.address) && subs.some(s => this.linkedAgents.has(s.t.address)))));
    const row = (a, i, subs = []) => {
      const linked = linkedRow(a, subs);
      // Match Spaces: selection, never activity, determines the whole name's tone.
      const labelColor = a.focused ? t.foreground : t.muted;
      const pic = programIcon(a.program, t.foreground);
      // An agent on another machine (`vps/t7`) says which.
      const machine = a.address.includes("/") ? a.address.split("/")[0] : null;
      if (collapsed) {
        return sidebarCompactItem(h_flex())
          .id(`ag-${a.address}`)
          .px(0)
          .when(a.focused, el => el.bg(t.selected))
          .when(linked, el => el.bg(itemHover(t, a.focused)))
          .hover((s) => s.bg(itemHover(t, a.focused)))
          .on_hover((hovered) => this.agentLinkHover(a.address, hovered))
          .on_click(() => run("pane.focus", { pane: a.pane }))
          .on_mouse_down("right", (_e, cx) => { cx.stop_propagation(); this.menu(a); })
          .child(div().w(i >= 9 ? 12 : 8).flex_none().whitespace_nowrap().text_center().text_size(10).text_color(labelColor).child(String(i + 1)))
          .child(h_flex().w(14).flex_none().items_center().justify_center().child(this.status(t, a, true)));
      }
      const parent = subs.length > 0;
      const compact = (byPriority && !a.pinned) || compactBadge;
      // Keep the full badge before the fixed columns when there is room.
      const badge = hasParents && a.status === 'blocked' && !compact;
      // A generic numeric title falls back to the agent name, never its folder.
      const name = /^\d+$/.test(label(a)) ? a.program?.name || label(a) : label(a);
      return h_flex()
        .id(`ag-${a.address}`)
        .w_full().min_w(0).pl(left).pr(right)
        .h(U.row)
        .flex_none()
        .rounded(U.radius)
        .items_center()
        .gap(hasParents ? 0 : U.gap)
        .when(a.focused, (el) => el.bg(t.selected))
        .when(linked, el => el.bg(itemHover(t, a.focused)))
        .cursor_pointer()
        .hover((s) => s.bg(itemHover(t, a.focused)))
        .on_hover((hovered) => this.agentLinkHover(a.address, hovered))
        .on_click(() => run("pane.focus", { pane: a.pane }))
        .on_mouse_down("right", (_e, cx) => { cx.stop_propagation(); this.menu(a); })
        .child(pic.id(`agent-fold-${a.address}`)
          .when(subs.length > 0, el => el.on_click((_e, cx) => {
            cx.stop_propagation();
            this.folded.has(a.address) ? this.folded.delete(a.address) : this.folded.add(a.address);
            cx.notify();
          })))
        // Let the name's gutters yield only after the name itself runs out.
        .when(hasParents, el => el.child(div().w(U.gap).min_w(0)))
        .child(div().id(`agent-name-${a.address}`).flex_1().min_w(0).truncate().text_color(labelColor).child(name))
        .when(hasParents, el => el.child(div().w(U.gap).min_w(0)))
        .when(hasParents && machine, el => el.child(sidebarMachineLabel(t,machine).min_w(0)).child(div().w(metaGap).min_w(0)))
        .child(h_flex().id(`agent-meta-${a.address}`).flex_none().gap(metaGap).items_center()
          .when(!hasParents && machine, el => el.child(sidebarMachineLabel(t,machine)))
          .when(badge, el => el.child(this.status(t, a)))
          .when(parent, el => el.child(fold(a, subs)))
          .child(sidebarNumericSlot(t, `agent-age-${a.address}`, ages.get(a.address),
            {gap: metaGap, width: columns.width, foldGap: parent ? columns.foldGap : undefined}))
          .child(badge ? div().w(U.icon).flex_none() : this.statusSlot(t, a, compact)));
    };

    // A folded group's count and one state: Needs you > Working > Done > Idle.
    const header = (g) => {
      const open = !this.groupFolds.has(g.id);
      const present = new Set(!open && !byPriority ? g.members.flatMap(a =>
        [a.status, ...descendants.get(a.address).map(s => kidStatus(s.t, this.listed))]) : []);
      const top = GROUP_PRIORITY.find(status => present.has(status));
      // A collapsed group holding a linked agent tints its header; it stays collapsed.
      const linked = !open && Boolean(this.linkedAgents?.size) && g.members.some(a => linkedRow(a, descendants.get(a.address)) || descendants.get(a.address).some(s => this.linkedAgents.has(s.t.address)));
      const toggle = (_e, cx) => {
        this.groupFolds.toggle(g.id);
        cx.notify();
      };
      return h_flex()
        .id(g.id)
        .w_full().pl(8).pr(trailingInset(U.insetControl,8))
        .rounded(U.radius)
        .h(U.row)
        .flex_none()
        .gap(U.gap)
        .items_center()
        .text_size(U.meta)
        .cursor_pointer()
        .when(linked, el => el.bg(t.hover))
        .hover((s) => s.bg(t.hover).text_color(t.foreground))
        .role('button').accessibility_label(`${open?'Collapse':'Expand'} ${g.label}, ${open?'expanded':'collapsed'}`)
        .tab_index(0).focus(s=>s.bg(subtleActionFill(t)))
        // The native button role dispatches Enter/Space as clicks; a key handler
        // here would toggle a second time even after stopping propagation.
        .on_click(toggle)
        .child(div().flex_1().min_w(0).truncate().text_color(t.muted).child(g.label))
        .child(h_flex().id(`agent-group-meta-${g.id}`).flex_none().gap(TRAILING.gap).items_center()
          // Retain the original single fixed rail and each state's compact style.
          .when(Boolean(top), el => el.child(this.statusSlot(t, { status: top }, true).id(`agent-group-status-${g.id}`)))
          .child(sidebarNumericSlot(t, `agent-count-${g.id}`, String(g.members.length), {centered:true}))
          .child(slot(chevron(t,open),U.insetControl).id(`agent-group-fold-${g.id}`)));
    };
    const rows = collapsed
      ? list.flatMap(withKids)
      : groups.flatMap((g) => [header(g), ...(this.groupFolds.has(g.id) ? [] : g.members.flatMap(withKids))]);

    return v_flex()
      .size_full()
      .min_h(0)
      .bg(t.chrome)
      .border_t(1)
      .border_color(t.border)
      .text_size(U.font)
      .child(h_flex().id("ag-header").mt(Math.max(0, headerGap - (U.section - U.control) / 2)).pl(collapsed ? 0 : 16).pr(collapsed ? 0 : trailingInset(U.control)).h(U.section).flex_none().items_center()
        .when(collapsed, el => el.justify_center())
        .when(!collapsed, el => el.justify_between().child(div().text_size(U.font).font_semibold().text_color(t.foreground).child("Agents")))
        .child(this.sortButton(t, sort)))
      .when(list.length === 0 && !collapsed, (el) =>
        el.child(emptyState(t,{id:'agents-empty',title:'No agents yet',icon:'mods/custom-settings/agent.svg'}).h(112).flex_none().tooltip('Agents appear when they report status. Older versions and agents inside tmux may not report status')),
      )
      .child(sidebarScroll(this, 'ag-list', t, rows))
      .when(hasParents, el => el.child(probe))
      // macOS hides the top toggle beneath the traffic lights in rail mode.
      // Only that platform needs a fallback; Windows/Linux use the top icon.
      .when(collapsed && window()?.platform === "macos", (el) =>
        el.child(
          h_flex()
            .h(28)
            .items_center()
            .justify_center()
            .child(
              div()
                .id("collapse")
                .text_size(13)
                .text_color(t.dim)
                .hover((s) => s.text_color(t.foreground))
                .on_click(toggleSidebar)
                .child("»"),
            ),
        ),
      );
  }
}

// Standalone account quotas from installed CLI logins and official provider APIs.
import { View, div, svg } from 'gpui-kit';
import { h_flex, v_flex, Toggle, Scrollbar, HoverCard, ScrollHandle } from 'gpui-base';
import { props, closeOverlay, openOverlay, spaces, machines, layout, settings, window as appWindow } from './host.js';
import { U, TRAILING, DIALOG_SCROLL, slot, control, button as uiButton, dialogHeader, dialogSurface, dropdown, menuSurface, itemHover, dialogScrollFrame, dialogScrollbar, dialogScrollBody, refreshButton, startRefreshFeedback, emptyState, collapsible, collapsiblePanel, raisedHover } from './ui.js';
import { machinePicker } from './machine-picker.js';
import { tag, hintTable, sidebarFooterSurface, sidebarFooterRow } from './panel-kit.js';
import { liveTheme as theme } from './look.js';
import { preferences, updatePreferences, cache, refresh, signIn, claimReset, refreshAfterReset, openPrivate } from './store.js';
import { percentage, summaryWindows, windowKey, togglePin, resetInfo, resetChoiceLabel, sidebarUsageVisible, reportDisplayable, providerBlock, loginRequired, fetchedInfo, REFRESH_INTERVAL, orderKey, orderReports, orderAccounts, nextAccountOrder, tokenView, tokenStatus, tokenValueTip, shownTokens, exactTokens, isTokenWindow } from './model.js';
import { reorder } from './reorder.js';
import { pluginIsEnabled } from './plugins.js';
import { claudeSelection, selectClaude, usageOpeningContext, claudeContext, claudeView, providerViews, accountSelection, selectAccount } from './accounts.js';
import { pickerTabs } from './settings-kit.js';
const I = name => `mods/custom-usage/${name}.svg`;
// Hover on the card (ui.js raisedHover); inside the open Resets panel, on that panel.
const cardHover = (t, base = t.surface) => raisedHover(t, base);
const resetsHover = (t, open) => cardHover(t, open ? collapsiblePanel(t) : t.surface);
const VALUE_GAP = 6; // Vertical gap within a group of usage values
const RESET_OUTCOME = 18; // failure feedback only; success adds no line or height
const RESET_BUTTON = 80, RESET_BUTTON_HEIGHT = 24; // Settings' row buttons (settings-kit KIT.action)
const RESET_NAME = 132; // the reset names column, so every expiry starts at one edge
const activeMachine = () => spaces().find(s=>s.active)?.machine??null;
function sidebarWidth(node=layout()) { if(node?.id==='sidebar') return node.size?.px??248;for(const c of node?.children??[]) {const n=sidebarWidth(c);if(n!==null)return n;}return null; }
export default class Usage extends View {
  init(_props,cx) {
    this.machine=props()?.usageMachine===undefined?activeMachine():props().usageMachine;this.hostOpen=false;this.accountOverride=null;this.providerOverrides={};
    // Capture before the overlay takes keyboard focus; then follow live labels
    // for this exact terminal, never another pane behind the dialog.
    this.opening=props()?.usageContext??usageOpeningContext();
    this.handle=cx.focus_handle();this.hostFocus=cx.focus_handle();
    // Scroll handles may only be made here: one per provider's account tab strip (edge scrolling while dragging).
    this.tabScroll=Object.fromEntries(['claude','codex','copilot'].map(provider=>[provider,ScrollHandle.new()]));
    this.pluginWasEnabled=pluginIsEnabled('usage');
    if(this.pluginWasEnabled&&!props()?.summary) this.handle.focus();
    refresh(this.machine,cx);
    cx.timer.every(REFRESH_INTERVAL,cx=>{refresh(props()?.summary?activeMachine():this.machine,cx);cx.notify();});
  }
  close() {closeOverlay(props()?.overlay);}
  refreshState(data, machine=this.machine) {
    const feedback=[...(this.refreshFeedback??[])].find(([id,value])=>value.scope===machine&&id==='usage-refresh');
    return {busy:Boolean(data.loading||feedback),id:data.loading&&data.refreshControl==='dialog'?'usage-refresh':feedback?.[0]};
  }
  // The one manual refresh: every provider and every account, hidden tabs included.
  requestRefresh(machine,cx) {
    // Check live state, not a rendered button's snapshot: another refresh can
    // start before the next paint. One action owns motion and the 600ms floor.
    if(!pluginIsEnabled('usage')||!preferences(machine).enabled||this.refreshState(cache(machine),machine).busy)return;
    if(!startRefreshFeedback(this,'usage-refresh',machine,cx))return;
    refresh(machine,cx,{force:true,refreshControl:'dialog'});
  }
  // Every click opens the browser again (a closed tab must not block a retry);
  // the card collects again once a sign-in is saved.
  startSignIn(entry,cx) {
    const machine=this.machine,id=entry.id;
    cx.spawn(async cx=>{
      const result=await signIn(machine,entry.account?.email);
      if(result.error)return;
      // Wait out a collection already running (it may predate the new tokens).
      for(let i=0;i<300&&refresh(machine,cx,{force:true,reportId:id,signedIn:true})===false;i++)await cx.sleep(500);
      cx.notify();
    });
  }
  // Card bars slide to a new value (a reset refills them): the fill is in pixels of the
  // measured track, since only pixel widths animate. Before the first measure, percent.
  progress(t,window,remaining,id=null) {
    const value=percentage(window,remaining),tone=window.tone;
    const color=tone==='danger'?t.blocked:tone==='warning'?t.ansi3:t.done;
    const share=Math.max(0,Math.min(100,value??0)),zoom=settings()?.zoom>0?settings().zoom:1,track=id?this.trackWidths?.get(id):null;
    return div().h(4).w_full().rounded_full().bg(t.border).overflow_hidden()
      .when(Boolean(id),e=>e.id(`usage-track-${id}`).on_size_change((size,cx)=>{const width=size.width/zoom;
        if(Number.isFinite(width)&&width>0&&Math.abs(width-((this.trackWidths??=new Map()).get(id)??0))>0.5){this.trackWidths.set(id,width);cx.notify();}}))
      .when(value!==null,e=>e.child(div().when(Boolean(id),e=>e.id(`usage-fill-${id}`)).h_full().bg(color).rounded_full()
        .w(track?track*share/100:`${share}%`).when(Boolean(track),e=>e.transition('width',{duration:700,easing:'ease-out'}))));
  }
  providerIcon(entry) {
    const name=String(entry.sourceLabel??'').toLowerCase();
    return name.includes('claude')?'claude':name.includes('codex')?'codex':name.includes('copilot')?'copilot':'gauge';
  }
  // The widget's hover card: one left-aligned column per field, so the separators line up.
  // It wraps the widget's content, inside the trigger: the trigger keeps its full-width hover and click.
  summaryHint(t,content,rows) {
    // A flex wrapper, so the row inside stretches to the full width (spread pins).
    return HoverCard.new('usage-summary-hint').flex().flex_1().min_w(0).h_full().anchor('bottom_left').open_delay(400).close_delay(100).trigger(content).content(hintTable(t,rows));
  }
  summaryValue(t,choice,text) {
    const presentation=this.summaryPresentation,width=presentation.labels.get(choice.key)?.width,zoom=settings()?.zoom>0?settings().zoom:1;
    return div().id(`usage-summary-value-${choice.key}`).relative().flex_none().whitespace_nowrap()
      .text_color(choice.available?t.muted:t.dim)
      .when(!choice.available&&Number.isFinite(width),el=>el.w(width).min_w(width).max_w(width))
      .on_size_change(size=>{
        // Preserve the actual font-measured width, not an oversized numeric column.
        // No notify: this only supplies geometry for a later unavailable render.
        if(choice.available&&this.summaryPresentation===presentation&&Number.isFinite(size.width)&&size.width>0)presentation.labels.get(choice.key).width=size.width/zoom;
      })
      .when(choice.available,el=>el.child(text))
      .when(!choice.available,el=>el
        .child(div().invisible().child(choice.layoutText??'00%'))
        .child(div().absolute().inset_0().child(text)));
  }
  summary(t) {
    if(!pluginIsEnabled('usage'))return div();
    const machine=activeMachine(),p=preferences(machine);
    if(!sidebarUsageVisible(p))return div();
    const data=cache(machine),scope=JSON.stringify([machine,p.pins]);
    // Per-view state keeps icons/captions and measured widths; quota values
    // come from the cache's display-only summaryHistory.
    // Missing reports retain the original compact icon/value pairs and alignment.
    if(this.summaryPresentation?.scope!==scope)this.summaryPresentation={scope,labels:new Map()};
    const selections=summaryWindows(data.reports,p,Date.now(),data).map(choice=>{
      let reportId=choice.entry?.id??choice.key,period;
      try{const pin=JSON.parse(choice.key);if(Array.isArray(pin)&&typeof pin[0]==='string'){reportId=pin[0];period=pin[1];}}catch{}
      const previous=this.summaryPresentation.labels.get(choice.key);
      const icon=choice.entry?this.providerIcon(choice.entry):previous?.icon??this.providerIcon({sourceLabel:reportId.split(':')[0]});
      // Token periods carry no caption in the widget: icon and value only.
      const tokens=isTokenWindow({id:period});
      const caption=tokens?'':choice.window?(choice.window.shortLabel??choice.window.label):previous?.caption??({weekly:'wk',session:'5h',monthly:'Monthly'}[period]??'');
      this.summaryPresentation.labels.set(choice.key,{...previous,icon,caption});
      if(tokens)return {...choice,icon,caption,tokens,layoutText:choice.window?shownTokens(choice.window.tokens,choice.window.incomplete):null};
      const known=choice.window?percentage(choice.window,p.remaining):null;
      return {...choice,icon,caption,layoutText:known===null?null:`${Math.round(known)}%`};
    });
    if(!selections.length)return div();
    // The widget is always navigation. Keep last-known numbers independently
    // of refresh health; only pins without numeric history display ---.
    const open=(_e,cx)=>{cx.stop_propagation();if(pluginIsEnabled('usage'))openOverlay({mod:'custom-usage',kind:'dialog',frame:'none',width:680,height:560,props:{usageMachine:machine,usageContext:usageOpeningContext()}});};
    const source=entry=>{const email=this.providerIcon(entry)==='claude'?entry.account?.email??entry.account?.label:null,name=typeof email==='string'?email.split('@')[0]:'';return name?` (${name})`:'';};
    const value=choice=>!choice.available?'---':choice.tokens?shownTokens(choice.window.tokens,choice.window.incomplete):`${Math.round(percentage(choice.window,p.remaining))}%`;
    const tokenPeriod={'tokens:today':'Today','tokens:7d':'Last 7 days','tokens:30d':'Last 30 days'};
    const rows=selections.map(choice=>{
      if(choice.tokens) {
        const login=choice.entry?.account?.login??choice.entry?.account?.label??choice.window?.login;
        let period;try{period=JSON.parse(choice.key)[1];}catch{}
        return ['Copilot','·',choice.window?.label??tokenPeriod[period]??'','·',choice.available?`${exactTokens(choice.window.tokens)}${choice.window.incomplete?'+':''} tokens`:'---',login?`(${login})`:''];
      }
      return [choice.entry?.sourceLabel??'Usage',choice.window?'·':'',choice.window?.label??'','·',
        `${value(choice)} ${p.remaining?'left':'used'}`,choice.entry?source(choice.entry).trim():''];
    });
    const label=rows.map(row=>row.filter(Boolean).join(' ')).join('\n');
    const selected=selections[0];
    if((sidebarWidth()??248)<160) return h_flex().size_full().items_center().justify_center()
      .child(h_flex().id('usage-summary-open').size(U.control).items_center().justify_center().rounded(U.radius).text_size(U.meta).text_color(t.muted)
        .cursor_pointer().hover(e=>e.bg(t.hover)).role('button').accessibility_label(label)
        .on_mouse_down('left',(_e,cx)=>cx.stop_propagation()).on_click(open)
        .child(this.summaryHint(t,h_flex().size_full().items_center().justify_center()
          .child(selections.some(choice=>!choice.available)?'---':svg(I(selections.length===1?selected.icon:'gauge')).size(U.smallIcon)),rows)));
    const surface=sidebarFooterSurface('usage-summary-footer').size_full();
    // pr 7 = pl 6 + the icon slot's 1px inset: the last value ends where the
    // status bar's right icon does, mirroring the first icon on the left.
    const zoom=settings()?.zoom>0?settings().zoom:1;
    const trigger=sidebarFooterRow(t,{id:'usage-summary-open',label})
      // The hover card does not hand its width to the row inside, so measure the
      // trigger and size the pins row from it: it follows the sidebar's width.
      .on_size_change((size,cx)=>{const width=size.width/zoom;if(Number.isFinite(width)&&Math.abs(width-(this.summaryWidth??0))>0.5){this.summaryWidth=width;cx?.notify();}})
      .on_mouse_down('left',(_e,cx)=>cx.stop_propagation()).on_click(open);
    if(selections.length>1) {
      // Spread across the row (four pins fit a default-width sidebar), the last
      // value flush right; tight icon-to-value pairs keep each pin readable.
      return surface.child(trigger.child(this.summaryHint(t,h_flex().id('usage-summary-groups').flex_1().w_full().min_w(0).h_full().gap(8).justify_between().items_center().overflow_hidden()
        .when(this.summaryWidth>13,e=>e.w(this.summaryWidth-13).min_w(this.summaryWidth-13))
        .children(selections.map(choice=>h_flex().id(`usage-summary-item-${choice.key}`).flex_none().gap(4).items_center()
          .child(slot(svg(I(choice.icon)).size(U.smallIcon)))
          .child(this.summaryValue(t,choice,value(choice))))),rows)));
    }
    // A single token pin has no limit to draw against: icon and value only.
    if(selected.tokens)return surface.child(trigger.child(this.summaryHint(t,h_flex().flex_1().min_w(0).h_full().gap(6).items_center()
      .child(slot(svg(I(selected.icon)).size(U.smallIcon)))
      .child(this.summaryValue(t,selected,value(selected)))
      .child(div().flex_1()),rows)));
    return surface.child(trigger.child(this.summaryHint(t,h_flex().flex_1().min_w(0).h_full().gap(6).items_center()
      .child(slot(svg(I(selected.icon)).size(U.smallIcon)))
      .child(div().flex_1().min_w(0).child(this.progress(t,selected.available?selected.window:{},p.remaining)))
      .child(this.summaryValue(t,selected,value(selected)))
      .child(div().id('usage-summary-caption').flex_none().truncate().text_color(t.dim).child(selected.caption??'')),rows)));
  }
  hostPicker(t) {
    return machinePicker(t,{id:'usage-host',selected:this.machine,open:this.hostOpen,focus:this.hostFocus,
      onOpen:(open,cx)=>{this.hostOpen=open;cx.notify();},
      onSelect:(machine,cx)=>{this.machine=machine;this.hostOpen=false;this.accountOverride=null;this.providerOverrides={};refresh(machine,cx);cx.notify();}});
  }
  tag(t,id,label) { return tag(t,id,label); }
  resetCaption(t,id,reset) {
    return h_flex().id(id).flex_wrap().gap(8).items_center().text_size(U.meta).font_normal().line_height('18px').tooltip(reset.full)
      .child(div().text_color(t.muted).child(reset.relative))
      .child(div().text_color(t.dim).child('·'))
      .child(div().text_color(t.muted).child(reset.at));
  }
  codexResets(t,entry,credits) {
    const available=credits?.available;
    const label=available==null?'Not reported':`${available} available`;
    return h_flex().id(`usage-resets-${entry.id}`).gap(U.gap).items_center()
      .child(div().flex_1().child('Resets'))
      .child(h_flex().id(`usage-resets-link-${entry.id}`).h(U.control).flex_none().items_center()
        .cursor_pointer().role('link').accessibility_label(`${label} — open ChatGPT usage settings`)
        .on_mouse_down('left',(_e,cx)=>cx.stop_propagation())
        .on_click((_e,cx)=>{cx.stop_propagation();const page='https://chatgpt.com/settings/usage?tab=overview';cx.spawn(async cx=>{if(!await openPrivate(page))cx.open_url(page);});})
        .child(div().id(`usage-resets-count-${entry.id}`).relative().child(label)
          // Both strokes share one box; hover only fills the dash gaps, never
          // switches to the font underline's different baseline or changes layout.
          .when(available>0,e=>e
            .child(div().id(`usage-resets-dashed-${entry.id}`).absolute().inset_0().border_b_1().border_dashed().border_color(t.foreground))
            .child(div().id(`usage-resets-solid-${entry.id}`).absolute().inset_0().border_b_1().border_color('#00000000')
              .hover(e=>e.border_color(t.foreground))))))
      .child(this.pinSlot(t));
  }
  // Limit resets (Claude, Codex): a row that expands into one line per reset, each with its
  // own button. A click asks once more, then uses it for exactly this account. `page` is the
  // provider's own usage page, opened privately from the count.
  resetsBlock(t,entry,resets,page) {
    const open=(this.resetsOpen??=new Set()).has(entry.id),label=`${resets.available} available`;
    const month=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
    const date=iso=>{const d=new Date(iso);if(!Number.isFinite(d.getTime()))return '';const year=d.getFullYear()!==new Date().getFullYear()?`, ${d.getFullYear()}`:'';return `${month[d.getMonth()]} ${d.getDate()}${year}`;};
    // Closing drops any row hover: the pointer never "leaves" a row that shrinks away.
    const toggle=(_e,cx)=>{cx.stop_propagation();open?this.resetsOpen.delete(entry.id):this.resetsOpen.add(entry.id);this.resetHover=null;this.resetConfirm=null;cx.notify();};
    const outcome=this.resetOutcome?.id===entry.id&&this.resetOutcome.machine===this.machine?this.resetOutcome.text:null;
    // The count links to the provider's page (a fallback); the rest of the row, chevron
    // included, expands the list. Rows are U.control tall, so the list's height is known
    // and it slides open (ui.js collapsible).
    const count=h_flex().id(`usage-claude-resets-link-${entry.id}`).w(RESET_BUTTON).h(U.control).flex_none().items_center().justify_end()
      .cursor_pointer().role('link').accessibility_label(`${label} — open ${entry.sourceLabel??'provider'} usage settings`)
      .on_mouse_down('left',(_e,cx)=>cx.stop_propagation())
      .on_click((_e,cx)=>{cx.stop_propagation();cx.spawn(async cx=>{if(!await openPrivate(page))cx.open_url(page);});})
      .child(div().id(`usage-claude-resets-count-${entry.id}`).relative().child(label)
        .child(div().id(`usage-claude-resets-dashed-${entry.id}`).absolute().inset_0().border_b_1().border_dashed().border_color(t.foreground))
        .child(div().id(`usage-claude-resets-solid-${entry.id}`).absolute().inset_0().border_b_1().border_color('#00000000').hover(e=>e.border_color(t.foreground))));
    // A cached group can hold several grants. The group’s earliest expiry and
    // preferred target cannot stand in for the individual manual buttons.
    let targets=resets.groups;
    if(entry.sourceId==='claude'&&targets.some(g=>g.grants?.length>1)) {
      const distinct=new Map();
      for(const group of targets)for(const grant of group.grants?.length>1?group.grants:[group])
        if(!distinct.has(grant.grantId))distinct.set(grant.grantId,grant);
      targets=[...distinct.values()];
    }
    const lines=targets.length,height=lines*U.control+(lines-1)*2+(outcome?2+RESET_OUTCOME:0);
    return collapsible(t,{id:`usage-claude-resets-${entry.id}`,title:'Resets',open,onToggle:toggle,chevron:'end',trailing:count,
      label:`Resets: ${label}. ${open?'Hide':'Show'} them`,on:t.surface,height:U.control,inset:U.gap,endInset:U.gap,bodyInset:0,bodyHeight:height},
      ()=>v_flex().id(`usage-claude-resets-rows-${entry.id}`).gap(2)
        .children(targets.map(g=>this.resetLine(t,entry,g,date,open)))
        .when(Boolean(outcome),e=>e.child(div().id(`usage-claude-reset-outcome-${entry.id}`).h(RESET_OUTCOME).flex_none().px(8).flex().items_center()
          .text_size(U.meta).text_color(t.muted).child(outcome))));
  }
  resetLine(t,entry,g,date,open=true) {
    const key=`${entry.id}:${g.grantId}`,busy=Boolean(this.claiming),mine=this.claiming===key,confirming=this.resetConfirm===key;
    const why=g.usable?null:g.reason==='plan'?'Not included in this plan':g.needsLimit?'Available once you hit a limit':g.cooldownUntil?`Available after ${date(g.cooldownUntil)}`:'Not available right now';
    const enabled=g.usable&&!busy,name=resetChoiceLabel(g.name,entry.sourceId,g.typeId);
    const click=(_e,cx)=>{
      if(!enabled)return;
      if(!confirming){this.resetConfirm=key;cx.notify();cx.spawn(async cx=>{await cx.sleep(4000);if(this.resetConfirm===key){this.resetConfirm=null;cx.notify();}});return;}
      this.startClaim(entry,g,key,cx);
    };
    // Settings' row button: 80 × 24, 12px medium text; Confirm is the solid (primary) one.
    const button=uiButton(t,`usage-claude-reset-${key}`,mine?'Resetting…':confirming?'Confirm':'Reset',click,{enabled,primary:confirming&&!mine})
      .w(RESET_BUTTON).min_w(RESET_BUTTON).max_w(RESET_BUTTON).h(RESET_BUTTON_HEIGHT).min_h(RESET_BUTTON_HEIGHT).max_h(RESET_BUTTON_HEIGHT).px(6).whitespace_nowrap().text_size(12)
      .accessibility_label(`${name}: ${mine?'resetting':confirming?'confirm reset':'reset for free'}`)
      .when(Boolean(why),e=>e.tooltip(why))
      .on_mouse_down('left',(_e,cx)=>cx.stop_propagation());
    // One line that highlights on hover (like Settings' repository rows); the button shows
    // only then, or while it asks to confirm or is resetting. Its slot keeps its width.
    const rid=`usage-claude-reset-line-${key}`,shown=open&&(this.resetHover===rid||confirming||mine);
    return h_flex().id(rid).h(U.control).flex_none().px(U.gap).gap(U.gap).items_center().rounded(U.radius)
      .when(shown,e=>e.bg(resetsHover(t,true)))
      .on_hover((hovered,cx)=>{if(hovered&&open)this.resetHover=rid;else if(this.resetHover===rid)this.resetHover=null;cx.notify();})
      .child(div().w(RESET_NAME).flex_none().truncate().child(g.left>1?`${name} · ${g.left}`:name))
      .child(div().flex_1().min_w(0).truncate().text_size(U.meta).text_color(t.muted)
        .child(g.endsAt?`${g.left>1?'All expire':'Expires'} ${date(g.endsAt)}`:''))
      .child(div().id(`${rid}-slot`).w(RESET_BUTTON).h(U.control).flex_none().flex().items_center().justify_end()
        .when(shown,e=>e.child(button)))
      .child(this.pinSlot(t));
  }
  // Claims, then keeps every reset button off until the card has collected again, so the
  // same reset can't be clicked twice; the bars then slide to their refilled values.
  startClaim(entry,g,key,cx) {
    const machine=this.machine;
    this.claiming=key;this.resetConfirm=null;this.resetOutcome=null;cx.notify();
    cx.spawn(async cx=>{
      const r=await claimReset(machine,{provider:this.providerIcon(entry),accountId:entry.account?.id,organizationId:entry.account?.organizationId,grantId:g.grantId});
      if(r.obsolete){this.claiming=null;cx.notify();return;}
      const text=r.error??(r.result==='reset'?null:({already_used:'That reset was already used.',not_limited:'Nothing to reset yet: use it once you hit a limit.',
        cooldown:'Resets are cooling down. Try again later.',ineligible:'This account can’t use that reset.',unavailable:'That reset isn’t available right now.',
        rate_limited:'Too many requests. Try again shortly.'}[r.result]??'The reset did not finish.'));
      this.resetOutcome=text?{id:entry.id,machine,text}:null;cx.notify();
      if(r.result)await refreshAfterReset(machine,cx,entry.id,r.epoch);
      this.claiming=null;cx.notify();
    });
  }
  // Rows without a pinnable value reserve the same space, with no hit target.
  pinSlot(t,key=null,pinned,label,tip) {
    if(key===null)return div().size(U.control).flex_none();
    return Toggle.new(`usage-pin-${key}`).id(`usage-pin-${key}`).pressed(pinned)
      .size(U.control).flex_none().flex().items_center().justify_center().rounded(U.radius).cursor_pointer()
      .border_1().border_color(pinned?t.input:'#00000000').bg(pinned?t.selected:'#00000000').text_color(pinned?t.foreground:t.dim)
      .tooltip(pinned?'Unpin from sidebar':tip).accessibility_label(`${pinned?'Unpin':'Pin'} ${label}`)
      .hover(e=>e.bg(pinned?itemHover(t,true):cardHover(t)))
      .on_change((on,cx)=>{updatePreferences(this.machine,{pins:togglePin(preferences(this.machine),key,on)});cx.notify();})
      .child(svg(I('pin')).size(U.smallIcon));
  }
  // Copilot tokens per local-time period, the account's total over the connected
  // computers: a value and its unit, a pin, no bar (nothing to compare with). Never a
  // number that cannot be tied to this account; an incomplete total says so in view.
  tokenRows(t,entry,view,p) {
    if(view.state==='unattributed')return div().id(`usage-tokens-${entry.id}`).text_size(U.meta).text_color(t.muted)
      .child(view.others.length?`Copilot tools here record calls of ${view.others.join(', ')}`:'Copilot tools can’t tie their calls to this account');
    // No line when the rows are complete and current; otherwise one short reason, no tooltip.
    const status=tokenStatus(view);
    return v_flex().id(`usage-tokens-${entry.id}`).gap(VALUE_GAP)
      .when(Boolean(status),e=>e.child(div().id(`usage-tokens-status-${entry.id}`).text_size(U.meta).text_color(status.incomplete?t.ansi3:t.muted).child(status.text)))
      .children(view.rows.map(row=>{
        const key=windowKey(entry.id,row.windowId),pinned=p.pins.includes(key),value=row.value;
        const text=value?`${shownTokens(value.tokens,value.incomplete)} tokens`:row.stale?'Not read since midnight':'Unknown';
        return h_flex().id(`usage-window-${key}`).items_center().gap(U.gap).child(div().flex_1().font_medium().child(row.label))
          .child(div().id(`usage-token-value-${key}`).text_color(value?t.foreground:t.muted).when(Boolean(value),e=>e.tooltip(tokenValueTip(row))).child(text))
          .child(this.pinSlot(t,key,pinned,`Copilot ${row.label}`,'Show these tokens in sidebar'));
      }));
  }
  premiumBreakdown(t,entry,usage) {
    const count=value=>typeof value==='number'&&Number.isFinite(value)?String(Number(value.toFixed(4))):'—';
    const cell=(value,heading=false)=>div().w(64).flex_none().text_right().text_size(U.meta).text_color(heading?t.dim:t.muted).child(value);
    return v_flex().id(`usage-premium-${entry.id}`).gap(VALUE_GAP)
      .child(h_flex().gap(U.gap).items_center().child(div().flex_1().font_medium().child('Monthly premium requests')).child(`${count(usage.used)} used`).child(this.pinSlot(t)))
      .child(h_flex().gap(U.gap).items_center().child(div().flex_1().text_size(U.meta).text_color(t.muted).child('By model')).child(cell('Used',true)).child(cell('Discounted',true)).child(cell('Billed',true)).child(this.pinSlot(t)))
      .children(usage.byModel.map(row=>h_flex().gap(U.gap).items_center()
        .child(div().flex_1().min_w(0).truncate().text_size(U.meta).text_color(t.muted).tooltip(row.model).child(row.model))
        .child(cell(count(row.used))).child(cell(count(row.discounted))).child(cell(count(row.billed))).child(this.pinSlot(t))));
  }
  // The provider's accounts as tabs under the header (shared pickerTabs, underline style),
  // one tab when there is one account, so every card reads the same. Choosing one only
  // changes what the card shows; it never switches a login. An account behind another tab
  // that needs a sign-in or a refresh keeps a dot on its tab; the shown one never does. No known account name: no strip.
  accountTabs(t,entry,data,view) {
    // Only the tabs follow the saved order: the shown account was chosen before it,
    // so a reorder never changes it or turns Automatic Claude account off.
    const key=orderKey(entry),saved=preferences(this.machine).accountOrder[key]??[];
    const accounts=orderAccounts(view?.accounts?.length?view.accounts:[entry],saved),several=accounts.length>1;
    if(!several&&!this.accountLabel(entry))return null;
    const provider=this.providerIcon(entry),name=e=>this.accountLabel(e)??`${entry.sourceLabel??'Provider'} account`;
    const options=accounts.map(e=>[e.id,name(e),{note:several&&e.id!==entry.id?this.accountNote(e,data):null}]);
    const pick=(id,cx)=>{
      if(provider==='claude'){this.accountOverride=id;selectClaude(this.machine,id);}
      else {(this.providerOverrides??={})[provider]=id;selectAccount(this.machine,provider,id);}
      cx.notify();
    };
    const ids=accounts.map(e=>e.id);
    const move=(order,cx)=>{
      const p=preferences(this.machine),next=nextAccountOrder(p.accountOrder[key]??[],ids,order);
      if(next)updatePreferences(this.machine,{accountOrder:{...p.accountOrder,[key]:next}});
      cx.notify();
    };
    const scroll=this.tabScroll?.[key]??null;
    return pickerTabs(t,`usage-accounts-${provider}`,options,entry.id,pick,true,{underline:true,reorder:several?{drag:this.tabDrag,onMove:move,scroll,scale:settings()?.zoom}:null});
  }
  // Account tabs reorder with their own shared strip drag, apart from the card drag.
  get tabDrag() { return reorder(this,'strip',{key:'tabs',platform:appWindow()?.platform}); }
  accountLabel(entry) {
    return (this.providerIcon(entry)==='copilot'?(entry.account?.login??entry.account?.label):(entry.account?.email??entry.account?.label))||null;
  }
  // What a card would say in its header for this account, short, for its tab.
  accountNote(entry,data) {
    if(reportDisplayable(entry,data))return null;
    if(providerBlock(entry.report??{}))return 'Not allowed';
    return loginRequired(entry)?'Sign-in required':'Refresh required';
  }
  // Shown only when there is something to reorder; the whole card stays the drag source,
  // so a press on the grip starts the same drag (Settings' grip, src/ui/reorder.js).
  grip(t,entry,hovered) {
    // The shared drag hand (reorder.js grabCursor): the pointing hand on Windows.
    return this.drag.cursor(div().id(`usage-grip-${entry.id}`)).size(U.control).flex_none().flex().items_center().justify_center().rounded(U.radius)
      .tooltip('Drag to reorder').accessibility_label(`Drag to reorder ${entry.sourceLabel??'provider'}`)
      .text_color(hovered?t.muted:t.dim).opacity(hovered?1:0.5)
      .child(svg(I('grip')).size(U.smallIcon));
  }
  // Drag a card to reorder the providers; the order is a Usage preference.
  get drag() { return reorder(this,'list',{platform:appWindow()?.platform}); }
  dropCard(keys,cx) {
    const next=this.drag.dropOrder(keys,cx);
    if(!next)return;
    const saved=preferences(this.machine).order;
    updatePreferences(this.machine,{order:[...next,...saved.filter(key=>!next.includes(key))]});
    cx.notify();
  }
  // The shared card reorder (reorder.js), the same as Settings › Plugins.
  draggable(t,element,key,keys) { return this.drag.card(element,key,keys,t,{id:'usage',scale:settings()?.zoom}); }
  dragPreview(t,reports) {
    const entry=reports.find(e=>orderKey(e)===this.drag.view?.id);
    return entry?this.drag.preview('usage-drag',t,{icon:svg(I(this.providerIcon(entry))).size(U.smallIcon).text_color(t.muted),label:entry.sourceLabel??'Provider'}):null;
  }
  card(t,entry,p,data,accountView=null,{reorder=false}={}) {
    const report=entry.report??{},live=reportDisplayable(entry,data),shown=report.status==='available'?report:entry.lastSuccessful?.report;
    const lastFetched=report.status==='available'?entry.fetchedAt:entry.lastSuccessful?.fetchedAt;
    const machine=this.machine,state=this.refreshState(data,machine);
    // Refresh required asks for the same global refresh as the dialog's Refresh usage.
    const refreshAll=(_e,cx)=>{cx.stop_propagation();this.requestRefresh(machine,cx);};
    const retry=report.status==='error'&&report.retryAt>Date.now()?resetInfo(report.retryAt):null;
    // The provider refuses this account outright: say so, and do not offer Refresh as a fix.
    const blocked=providerBlock(report);
    // A refused refresh token: Refresh cannot help, a browser sign-in can.
    const login=!live&&!blocked&&loginRequired(entry);
    const loginEntry=(_e,cx)=>{cx.stop_propagation();this.startSignIn(entry,cx);};
    const extra=this.providerIcon(entry)==='claude'?(shown?.details??[]).find(detail=>detail.id==='extra'):null;
    const reset=!(shown?.windows??[]).some(w=>w.resetsAt)?resetInfo(shown?.resetsAt):null;
    const provider=this.providerIcon(entry),tabs=provider==='claude'?accountView:accountView?.providers?.[provider];
    const hovered=reorder&&this.hoveredCard===entry.id,accountRow=this.accountTabs(t,entry,data,tabs);
    const tokens=tokenView(entry,data.tokenReads);
    const balances=(shown?.balances??[]).filter(balance=>!(provider==='codex'&&balance.id==='credits'));
    return v_flex().id(`usage-report-${entry.id}`).p(16).gap(12).rounded(8).border_1().border_color(t.border).bg(t.surface)
      .when(reorder,e=>e.on_hover((on,cx)=>{const next=on?entry.id:this.hoveredCard===entry.id?null:this.hoveredCard;if(next!==this.hoveredCard){this.hoveredCard=next;cx.notify();}}))
      // No right nudge: the grip ends at the card's content edge, in one column with
      // the pins and the Resets chevron below it. The header keeps one control's height.
      .child(h_flex().id(`usage-report-header-${entry.id}`).min_h(U.control).gap(8).items_center()
        .child(svg(I(this.providerIcon(entry))).size(U.icon).text_color(t.muted))
        .child(div().text_size(15).font_semibold().child(entry.sourceLabel??'Provider'))
        .when(Boolean(shown?.planLabel),e=>e.child(this.tag(t,`usage-plan-${entry.id}`,shown.planLabel)))
        .when(Boolean(extra)&&extra.value!=='Disabled',e=>e.child(this.tag(t,`usage-extra-${entry.id}`,extra.value==='Enabled'?'Extra usage':`Extra usage: ${extra.value}`).tooltip(`Extra usage: ${extra.value}`)))
        .child(div().flex_1())
        .when(!live&&Boolean(blocked),e=>e.child(div().id(`usage-blocked-${entry.id}`).h(U.control).flex().items_center().text_size(U.meta).text_color(t.muted).child('Not allowed')))
        // One button: label and icon share the hover, the icon keeps the refresh icon's spot.
        .when(login,e=>e.child(h_flex().id(`usage-login-${entry.id}`).h(U.control).pl(8).items_center().rounded(U.radius).text_size(U.meta).text_color(t.muted)
          .role('button').accessibility_label(`Login required: sign in to ${entry.sourceLabel??'provider'} in the browser`)
          .cursor_pointer().hover(e=>e.bg(t.hover).text_color(t.foreground))
          .on_mouse_down('left',(_e,cx)=>cx.stop_propagation()).on_click(loginEntry)
          .child('Login required')
          .child(div().size(U.control).flex_none().flex().items_center().justify_center().child(svg(I('login')).size(U.smallIcon)))))
        .when(!live&&!blocked&&!login,e=>e.child(div().id(`usage-refresh-required-${entry.id}`).h(U.control).flex().items_center().text_size(U.meta).text_color(t.muted)
          .role('button').accessibility_label(`Refresh required: ${entry.sourceLabel??'provider'}`).disabled(state.busy)
          .when(!state.busy,e=>e.cursor_pointer().hover(e=>e.text_color(t.foreground)))
          .on_mouse_down('left',(_e,cx)=>cx.stop_propagation()).on_click(refreshAll)
          .child(state.busy&&state.id==='usage-refresh'?'Refreshing…':'Refresh required')))
        .when(reorder,e=>e.child(this.grip(t,entry,hovered))))
      .when(Boolean(accountRow),e=>e.child(accountRow))
      .when(!live&&Boolean(blocked),e=>e.child(div().id(`usage-blocked-reason-${entry.id}`).text_size(U.meta).text_color(t.muted).child(blocked)))
      .when(Boolean(retry),e=>e.child(div().text_size(U.meta).text_color(t.muted).child(`Try again after ${retry.at.split(' at ').pop()}.`)))
      // Shaped like the reset captions below: how long ago · day at time (full date on hover).
      .when(!live&&Boolean(shown),e=>{const fetched=fetchedInfo(lastFetched);return e.child(fetched
        ?this.resetCaption(t,`usage-last-known-${entry.id}`,{...fetched,relative:`Last known usage ${fetched.relative}`})
        :div().text_size(U.meta).text_color(t.muted).child('Last known usage'));})
      .children((shown?.windows??[]).map(window=>{
        const value=percentage(window,p.remaining),key=windowKey(entry.id,window.id),pinned=p.pins.includes(key),reset=resetInfo(window.resetsAt);
        return v_flex().id(`usage-window-${key}`).gap(5)
          .child(h_flex().items_center().gap(U.gap).child(div().flex_1().font_medium().child(window.label))
            .child(value===null?'Not reported':`${Math.round(value)}% ${p.remaining?'left':'used'}`)
            .child(this.pinSlot(t,key,pinned,`${entry.sourceLabel} ${window.label}`,'Show this quota in sidebar')))
          .child(this.progress(t,window,p.remaining,key))
          .when(Boolean(reset),e=>e.child(this.resetCaption(t,`usage-reset-${key}`,reset)));
      }))
      // Balances continue the token rows, with an empty slot instead of a pin.
      .when(Boolean(tokens||balances.length),e=>e.child(v_flex().gap(VALUE_GAP)
        .when(Boolean(tokens),el=>el.child(this.tokenRows(t,entry,tokens,p)))
        .children(balances.map(balance=>h_flex().items_center().gap(U.gap)
          .child(div().flex_1().child(balance.label))
          .child(balance.remaining!=null?`${balance.remaining} left`:balance.used!=null?`${balance.used} used`:'Not reported')
          .child(this.pinSlot(t))))))
      // Codex keeps its plain count row until its reset list has been read.
      .when(this.providerIcon(entry)==='codex'&&!(shown?.codexResets?.available>0),e=>e.child(this.codexResets(t,entry,shown?.resetCredits)))
      .when(this.providerIcon(entry)==='codex'&&shown?.codexResets?.available>0,e=>e.child(this.resetsBlock(t,entry,shown.codexResets,'https://chatgpt.com/settings/usage?tab=overview')))
      .when(this.providerIcon(entry)==='claude'&&shown?.claudeResets?.available>0,e=>e.child(this.resetsBlock(t,entry,shown.claudeResets,'https://claude.ai/new#settings/usage')))
      .when(Boolean(shown?.premiumUsage?.byModel?.length),e=>e.child(this.premiumBreakdown(t,entry,shown.premiumUsage)))
      .when(Boolean(reset),e=>e.child(this.resetCaption(t,`usage-report-reset-${entry.id}`,reset)))
      .children((shown?.details??[]).filter(detail=>detail!==extra).map(detail=>div().text_size(U.meta).text_color(t.muted).child(`${detail.label}: ${detail.value}`)));
  }
  render(cx) {
    if(!pluginIsEnabled('usage')) {
      this.pluginWasEnabled=false;
      this.refreshContext=null;
      const overlay=props()?.overlay;
      if(overlay&&!this.pluginCloseQueued&&cx?.spawn) {
        this.pluginCloseQueued=true;
        cx.spawn(async cx=>{await cx.sleep(0);if(!pluginIsEnabled('usage'))closeOverlay(overlay);this.pluginCloseQueued=false;});
      }
      return div();
    }
    this.pluginWasEnabled=true;
    // The minute timer is the fallback, not the only way to resume collection.
    // Observe live host/focus/preferences here, but yield before any cache writes.
    const refreshMachine=props()?.summary?activeMachine():this.machine;
    const refreshContext=JSON.stringify([refreshMachine,Boolean(appWindow()?.active),preferences(refreshMachine).enabled]);
    if(cx?.spawn&&this.refreshContext!==refreshContext) {
      this.refreshContext=refreshContext;
      cx.spawn(async cx=>{
        await cx.sleep(0);
        if(this.refreshContext===refreshContext)refresh(refreshMachine,cx);
      });
    }
    const t=theme();if(props()?.summary)return this.summary(t);
    const machine=this.machine,p=preferences(machine),data=cache(machine),state=this.refreshState(data,machine);
    const refreshAll=(_e,cx)=>{cx.stop_propagation();this.requestRefresh(machine,cx);};
    const remembered=claudeSelection(this.machine),selection=this.accountOverride??(p.claudeAutomatic?'auto':remembered==='auto'?'manual':remembered);
    const context=claudeContext(this.opening,this.machine);
    const providerSelection=provider=>this.providerOverrides?.[provider]??accountSelection(machine,provider);
    const accounts=providerViews(claudeView(data.reports,selection,context,remembered),{codex:providerSelection('codex'),copilot:providerSelection('copilot')});
    // The session runs an account no report knows yet (a fresh /login): collect
    // once for it now instead of waiting out the cache. Once per account per
    // dialog, so an account the collector cannot see never loops.
    const missingKey=context.email&&!accounts.current&&!data.loading&&p.enabled?JSON.stringify([machine,context.email,context.id??'',context.organizationId??'']):null;
    if(missingKey&&cx?.spawn&&!(this.missingAsked??=new Set()).has(missingKey)) {
      this.missingAsked.add(missingKey);
      cx.spawn(async cx=>{await cx.sleep(0);refresh(machine,cx,{missing:true});});
    }
    const shown=orderReports(accounts.reports,p.order),keys=[...new Set(shown.map(orderKey))];
    if(this.drag.current&&!keys.includes(this.drag.current.id))this.drag.reset();
    const preview=this.dragPreview(t,shown);
    const actions=h_flex().id('usage-header-actions').gap(TRAILING.gap).items_center()
      .child(refreshButton(t,{id:'usage-refresh',icon:I('refresh'),label:'Refresh usage',onClick:refreshAll,
        enabled:p.enabled,busy:state.busy,spinning:state.id==='usage-refresh'}));
    const tools=h_flex().id('usage-header-tools').gap(12).items_center().child(this.hostPicker(t)).child(actions);
    const title=h_flex().gap(10).items_center().child(div().child('Usage'))
      .child(div().id('usage-checking').w(120).flex_none().text_size(U.meta).font_normal().text_color(t.muted).opacity(data.loading?1:0).child('Checking usage…')); 
    return dialogSurface(t,v_flex()).id('usage-dialog').h_full().track_focus(this.handle)
      // Escape during a tab drag cancels only the drag.
      .on_key_down((e,cx)=>{if(e.key!=='escape')return;cx.stop_propagation();if(this.tabDrag.current)this.tabDrag.cancel(cx);else this.close();})
      .child(dialogHeader(t,title,()=>this.close(),tools))
      .child(this.drag.surface(div().id('usage-drag-surface').relative().flex_1().min_h(0).h_full(),{release:(_id,cx)=>this.dropCard(keys,cx)})
        // While a card is dragged the hand stays off the grip too (on the frame, not the surface).
        .child(dialogScrollFrame(div()).id('usage-scroll-frame').absolute().inset_0().when(this.drag.active,e=>this.drag.cursor(e,true))
          .child(v_flex().id('usage-scroll').size_full().overflow_y_scroll().gap(0)
        .child(dialogScrollBody(v_flex()).id('usage-body').pb(0).flex_none().gap(12)
        .when(!p.enabled,e=>e.child(div().text_color(t.muted).child('Usage checking is paused for this machine. Enable it in Usage settings.')))
        .when(Boolean(data.error),e=>e.child(div().id('usage-refresh-required').text_size(U.meta).text_color(t.muted)
          .role('button').accessibility_label('Refresh required').disabled(state.busy)
          .when(!state.busy,e=>e.cursor_pointer().hover(e=>e.text_color(t.foreground)))
          .on_click(refreshAll).child(state.busy&&state.id==='usage-refresh'?'Refreshing…':'Refresh required')))
        .when(!data.loading&&!data.error&&!(data.reports??[]).length&&p.enabled,e=>e.child(emptyState(t,{id:'usage-empty',title:'No usage accounts',icon:I('gauge')}).h(160).tooltip('Sign in with Claude, Codex, Copilot or a supported CLI on this machine, then refresh')))
        .children(shown.map(entry=>this.draggable(t,this.card(t,entry,p,data,accounts,{reorder:keys.length>1}),orderKey(entry),keys))))
        // A real scroll child keeps the bottom inset reachable; padding alone
        // can be omitted from native overflow bounds at the end of the list.
        .child(div().id('usage-bottom-inset').h(DIALOG_SCROLL.inset).w_full().flex_none()))
          .child(dialogScrollbar(Scrollbar.vertical('usage-scroll'))))
        .when(Boolean(preview),e=>e.child(preview)));
  }
}

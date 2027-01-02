import assert from 'node:assert/strict';
import {realUi} from './support/panel-kit.mjs';
import { element, formsHarness, words } from './support/plugin-forms.mjs';
import { find, nodes } from './support/choice-menu.mjs';

const worker = (model,accountRef=null) => ({harness:'claude',model,accountRef,effort:'auto',floor:null,quotaFamily:null});
const list = (...profiles) => ({effort:'medium',profiles});
const global = {default:list({...worker('unlisted','ref2'),floor:37,effort:'high'},worker('opus','ref1')),roles:{},projects:{},
  rules:[{number:1,when:'Design: visuals',why:'[private]',use:list(worker('sonnet'))}],
  levels:{hard:{roles:{},projects:{demo:{roles:{ship:list(worker('special'))}}}}}};
const policy = {global,coordinators:[],coordinatorLaunch:{preferred:{harness:'claude',model:'opus',accountRef:'auto'},backups:[],effort:'high'}};
const calls = [];
const replies = {
  '--capabilities':{capability:'dispatch',explicitHome:true,actions:['read','catalog','preview','apply','restore'],coordinator:['inspect','plan','launch']},
  read:{policy,policyVersion:1,projects:['demo']},
  catalog:{accounts:['one','two'].map((suffix,i)=>({accountRef:`ref${i+1}`,availability:'saved',label:`sample@${suffix}.invalid`})),
    quota:[],models:[{harness:'claude',provider:'anthropic',model:'opus',coordinator:'supported'}],harnesses:[]},
  inspect:{running:{state:'live',harness:'claude',accountRef:'ref1'}},
  plan:{mode:'managed',candidates:[],next:null,blocked:{code:'claude-account-required'}},
};
let during, offline = false, absent = false;
const h = await formsHarness({exec:async (name,args,options)=>{
  const command = args.slice(args.indexOf('--')+1), verb = command[0]==='coordinator'?command[1]:command[2];
  calls.push({verb,command,machine:options.on});
  during?.(verb);
  if (offline) throw Error('private transport error');
  if (absent) return {code:67};
  return {code:0,stdout:JSON.stringify({root:'/fake/home',reply:{version:1,ok:true,revision:'r1',...replies[verb]}})};
}},null,{'ui.js':'src/ui/ui.js','gpui-kit':{div:element,image:name=>element().bitmap(name),svg:name=>element().asset(name)}});
const {ui,registry,view,cx,flush}=h, plugin=registry.pluginById('crew');
const installed=[['claude','Claude Code'],['a1','a1'],['pi','Pi'],['codex','Codex'],['opencode','OpenCode'],['copilot','Copilot']];
const icons=new Map([['claude',{icon:'crab.png',tint:false}],['codex',{icon:'badge.png',tint:false}],
  ['pi',{icon:'pi.svg',tint:true}],['opencode',{icon:'open.svg',tint:true}]]);
const profileService={installed:async()=>({entries:installed,icons})};
ui.provideProfiles(profileService);
function profileGlyph(tree,expected){
  const glyphs=nodes(tree.kids[0]).flatMap(n=>n.attrs.bitmap??n.attrs.asset??[]);
  assert.deepEqual(glyphs,expected?[expected]:[]);
  if(expected)assert.ok(nodes(tree.kids[0]).some(n=>n.attrs.size?.[0]===16 &&
    (expected.endsWith('.png')?n.attrs.bitmap:n.attrs.asset&&n.attrs.text_color)));
}
registry.setPluginEnabled(plugin,true);
view.section='intelligence';ui.initPlugins(view,cx);
const render=()=>ui.pluginTextPage(view,{},cx), show=()=>words(render());
const open=()=>ui.openModelSection(view,cx,{plugin:'crew',id:'intelligence'});
assert.ok(!find(h.render(),'st-plugin-crew-models'));
registry.setPluginEnabled(plugin,false);open();assert.equal(view.modelPage,null);
registry.setPluginEnabled(plugin,true);
ui.openModelSection(view,cx,{plugin:'missing',id:'intelligence'});assert.equal(view.modelPage,null);
const writes=h.writes.length;
assert.equal(calls.length,0);
open();
const cold=element().child(render());
assert.ok(find(cold,'model-coordinator')&&words(cold).includes('Workers'));
function stableStart(body){
  assert.ok(!find(body,'model-refreshing'));
  assert.doesNotMatch(words(body).join(' '),/Refreshing…|Loading models…/);
  assert.deepEqual(words(body.kids[1]),['Coordinator']);
  assert.equal(body.kids[2],find(body,'model-coordinator'));
}
function quietFrame(body){
  stableStart(body);
  assert.deepEqual(words(body.kids[3]),['Workers'],'No notice or spacer between Coordinator and Workers');
  assert.doesNotMatch(words(body).join(' '),/Checking installed profiles/);
}
quietFrame(cold.kids[0]);assert.ok(view.modelPage.busy);
function onlyFields(tree){
  const card=find(tree,'model-coordinator');
  assert.deepEqual(card.kids.flatMap(line=>line.kids.map(field=>words(field)[0])),['Model','Account','Effort','Profile']);
  assert.ok(!find(tree,'model-order')&&!words(card).includes('Fallback order'));
}
onlyFields(cold);profileGlyph(find(cold,'model-profile'),null);
assert.deepEqual(words(find(cold,'model-unused').kids[0]),['Not in use']);
for(const id of ['model-primary','model-login','model-reason','model-profile','model-reset',...['0','1','2','3'].map(i=>`group-${i}-add`)]){
  assert.equal(find(cold,id).attrs.disabled[0],true,id);
}
function disabledGrips(root){
  for(const key of ['normal','simple','hard','on-demand','unused']){
    const grip=find(root,`model-grip-${key}`);
    assert.ok(grip.attrs.disabled[0]&&grip.attrs.opacity[0]<0.5);
    assert.ok(!grip.attrs.cursor_grab&&!grip.attrs.cursor_pointer&&!grip.attrs.tooltip);
  }
}
disabledGrips(cold);
assert.equal(ui.pluginTextChanged(view),false);assert.equal(calls.length,0);
await flush();assert.equal(find(render(),'model-primary').attrs.disabled[0],false);
stableStart(render());assert.ok(!view.modelPage.busy);
assert.deepEqual(calls.map(c=>c.verb),['--capabilities','read','catalog','inspect','plan']);
assert.ok(calls.slice(1).every(c=>c.command.includes('/fake/home')&&!c.command.includes('--refresh')));
assert.ok(show().includes('Pick a Claude account for the coordinator'));
assert.doesNotMatch(show().join(' '),/Running:|Model unknown|Next start:/);
assert.match(show().join(' '),/Unlisted.*sample \(2\).*Claude Opus.*sample \(1\).*Design/);
const session=view.modelPage.session;
assert.equal(session.content.next,'Pick a Claude account for the coordinator');
assert.doesNotMatch(show().join(' '),/@|ref1|ref2/);
assert.deepEqual(Array.from(session.content.groups,g=>g.label),['On demand','Hard','Normal','Design','Simple']);
assert.equal(session.changes.length,0);
assert.deepEqual(Array.from(session.content.groups[2].rows,r=>r[0]),['unlisted','opus']);
assert.deepEqual([...session.content.columns],['Model','Account','Effort','Floor']);
assert.deepEqual([...session.content.groups[2].rows[0]],['unlisted','sample (2)','High','37%']);
function checkAccount(cell,label){
  assert.deepEqual(words(cell),[label]);
  assert.ok(cell.attrs.justify_start);assert.equal(cell.attrs.px[0],0);
}
function checkHeading(tree){
  const inset=find(h.render(),'st-plugins-page').attrs.pr[0];
  assert.equal(tree.attrs.pl[0],inset);
  assert.equal(tree.attrs.pr[0],inset+16,'Plugins inset plus shared scrollbar gutter');
  for(const child of tree.kids.slice(1,4))assert.ok(child.attrs.w_full);
  for(const gi of [0,1,4]){
    const empty=find(tree,`model-group-${gi}`);
    assert.equal(empty.kids.length,1);
    assert.ok(find(empty,`group-${gi}-add`)&&find(empty,`group-${gi}-effort`));
    assert.ok(empty.attrs.on_mouse_up&&empty.attrs.on_mouse_move);
  }
  assert.doesNotMatch(words(tree).join(' '),/Uses inherited choices|No saved picks|Only when explicitly requested|Complex or open-ended work|Default for regular work|Small, well-defined edits/);
  const coordinatorLine=find(tree,'model-coordinator').kids[view.modelPage.narrow?1:0];
  const columnGap=coordinatorLine.attrs.gap[0];
  const rail=find(tree,'model-2-0-edit').attrs.size[0]+columnGap;
  if(!view.modelPage.narrow)assert.equal(coordinatorLine.kids[0].attrs.mr?.[0]??0,0,'No Coordinator pencil gutter');
  for(const [gi,g] of session.content.groups.entries()){
    const bar=find(tree,`model-group-${gi}`).kids[0];
    assert.ok(words(bar).includes(g.label));assert.ok(!words(bar).includes(''));
    const add=find(bar,`group-${gi}-add`),effort=find(bar,`group-${gi}-effort`);
    assert.ok(bar.attrs.items_center&&bar.attrs.justify_end&&add.attrs.border_1&&!add.attrs.border_0);
    for(const attr of ['border_color','bg','rounded','h','text_size','px'])assert.deepEqual(add.attrs[attr],effort.attrs[attr]);
    const controls=bar.kids.at(-1);
    assert.equal(bar.attrs.gap[0],columnGap);assert.equal(controls.attrs.gap[0],columnGap);
    assert.ok(controls.attrs.flex_none&&controls.attrs.items_center&&bar.attrs.flex_wrap);
    assert.ok(!bar.attrs.pl&&!bar.kids[0].attrs.justify_end,'No inset before the tier or rule icon');
    assert.deepEqual(words(bar.kids[0].kids[1].kids[0]),[g.label]);
    if(g.number)assert.ok(find(bar,`rule-${gi}`)&&!words(bar).includes(`Rule ${g.number}`));
    assert.equal(controls.kids.at(-1),find(bar,`model-grip-${g.key||'normal'}`));
    assert.equal(controls.kids.at(-2),add);assert.equal(controls.kids.at(-1).attrs.size[0]+columnGap,rail);
  }
  const row=find(tree,'model-2-0');
  assert.doesNotMatch(words(row).join(' '),/claude|Next ·|Unknown/);
  assert.ok(!words(tree).includes('Quota left'));
  checkAccount(find(row,'model-2-0-login'),'sample (2)');
  assert.deepEqual(words(find(row,'model-2-0-floor')),['37%']);
  assert.deepEqual(words(find(row,'model-2-0-effort')),['High']);
  const [,coordinator,content]=tree.kids, workers=tree.kids.find(node=>words(node)[0]==='Workers');
  const cards=tree.kids.filter(n=>n.attrs.id?.[0].startsWith('model-card-'));
  for(const [heading,name] of [[coordinator,'Coordinator'],[workers,'Workers']]){
    assert.equal(heading.kids.length,1);
    assert.deepEqual(words(heading),[name]);
    assert.equal(heading.kids[0].attrs.accessibility_label[0],name);
    assert.ok(heading.kids[0].attrs.font_semibold);
  }
  assert.deepEqual(coordinator.attrs,workers.attrs);
  assert.equal(content,find(tree,'model-coordinator'));
  assert.ok(tree.attrs.gap[0]>0);assert.equal(find(cards[0],'model-group-0'),cards[0].kids[0]);
  const tier=find(tree,'model-group-0');
  for(const attr of ['border_1','border_color','bg','p','rounded','gap','w_full'])assert.deepEqual(content.attrs[attr],tier.attrs[attr]);
  assert.ok(content.attrs.border_1&&content.attrs.p[0]>0);
  onlyFields(tree);
  const fields=content.kids.flatMap(line=>line.kids);
  const reference=find(row,'model-2-0-effort');
  assert.ok(reference.attrs.px[0]>0);
  for(const id of ['model-2-0-model','model-3-0-model','group-3-add'])assert.deepEqual(find(tree,id).attrs.px,reference.attrs.px);
  const gap=fields[0].attrs.gap[0];
  assert.equal(gap,4);
  assert.equal(find(tree,'model-unused').kids[1].attrs.gap[0],gap);
  for(const gi of [2,3]){
    const table=find(tree,`model-group-${gi}`).kids[1];
    if(view.modelPage.narrow)assert.equal(table.kids.length,1);
    else {
      const rows=table.kids[1].kids;
      assert.equal(table.attrs.gap[0]+(rows[0].attrs.h[0]-reference.attrs.h[0])/2,gap);
      for(const r of rows)assert.ok(r.attrs.h[0]===32&&r.attrs.on_mouse_up);
    }
  }
  for(const [i,id] of ['model-primary','model-login','model-reason','model-profile'].entries()){
    const label=['Model','Account','Effort','Profile'][i], trigger=find(fields[i].kids[1],id);
    assert.equal(fields[i].attrs.gap[0],gap);
    assert.deepEqual(words(fields[i].kids[0]),[label]);
    assert.equal(trigger.attrs.accessibility_label[0],label);
    for(const attr of ['h','px','gap','text_size'])assert.deepEqual(trigger.attrs[attr],reference.attrs[attr]);
    assert.deepEqual(trigger.kids.at(-1).attrs.size,reference.kids.at(-1).attrs.size);
  }
  assert.deepEqual(cards.map(n=>n.attrs.id[0]),['on-demand','hard','normal','rule-1','simple','unused'].map(k=>'model-card-'+k));
  assert.ok(find(cards[3],'model-group-3'));assert.ok(find(cards[5],'model-unused'));
  assert.doesNotMatch(words(tree).join(' '),/New workers only|How Crew picks/);
  // Help was removed from Intelligence; it has no dialog entry point.
  assert.ok(!find(tree,'model-next')&&!find(tree,'model-help'));
  assert.ok(!words(tree).some(v=>v==='Next start'||v.startsWith('How it works')));
}
checkHeading(render());
const marked=ui.pluginTextPage(view,{muted:'quiet',ansi5:'purple',border:'line'},cx);
const markOf=card=>card.kids[0].kids[0].kids[0];
const hardMark=markOf(find(marked,'model-group-1'));
for(const [id,asset] of [['model-group-0','pointer'],['model-group-3','star-filled'],['model-unused','archive']]){
  const mark=markOf(find(marked,id));
  assert.deepEqual(mark.attrs,hardMark.attrs);
  assert.ok(mark.attrs.items_center&&mark.attrs.justify_center);
  assert.ok(mark.kids[0].attrs.asset[0].endsWith(`/${asset}.svg`));
  assert.equal(mark.kids[0].attrs.text_color[0],asset==='archive'?'quiet':'purple');
}
const unusedTitle=find(marked,'model-unused').kids[0].kids[0].kids[1];
assert.deepEqual(words(unusedTitle),['Not in use','0 models']);
assert.equal(unusedTitle.kids[1].attrs.text_color[0],'quiet');
assert.equal(unusedTitle.kids[1].attrs.text_size[0],realUi(element).U.meta);
assert.ok(!unusedTitle.kids[1].attrs.font_semibold);
render().attrs.on_size_change[0]({width:410},cx);assert.equal(view.modelPage.narrow,true);
checkHeading(render());
assert.ok(show().includes('Claude Unlisted'));
const page=view.modelPage, s=page.session;
const click=(tree,id)=>find(tree,id).attrs.on_click[0]({},cx);
for(const id of ['model-accounts','model-scope','model-jump','model-remove-scope'])assert.ok(!find(render(),id));
assert.ok(!show().includes('special'));
const menu=(tree,id)=>find(tree,id+'-popup').attrs.on_open_change[0](true,cx);
const options=(tree,id)=>find(tree,id+'-popup').attrs.content[0];
const overlay=()=>page.overlay({});
// Mount the page and its modal together through the ownership-checking fake,
// with the production controls (including native trigger/content slots).
const renderFrame=()=>element().child(render())
  .when(ui.pluginTextChanged(view),el=>el.child(ui.pluginTextActions(view,{})))
  .when(Boolean(view.modelPage.dialog),el=>el.child(view.modelPage.overlay({})));
const dialog=()=>find(renderFrame(),'model-dialog');
function checkPickerSelection(ids){
  const theme={selected:'#444444',foreground:'#ffffff',accent:'#ffffff',hover:'#333333',muted:'#999999'};
  const tree=view.modelPage.overlay(theme), {itemHover}=realUi(element);
  for(const row of find(tree,'model-editor-body').kids){
    const id=row.attrs.id?.[0];
    if(!/^model-(pick|pinned)-/.test(id))continue;
    const selected=ids.includes(id);
    assert.equal(row.attrs.accessibility_label[0].endsWith(', selected'),selected,id);
    assert.equal(row.attrs.bg?.[0],selected?theme.selected:undefined,id);
    assert.ok(!row.attrs.border_1,`${id} has no selection outline`);
    assert.equal(row.attrs.border_l[0],2);
    assert.equal(row.attrs.border_color[0],'#00000000');
    const hover=row.attrs.hover[0](element());
    assert.equal(hover.attrs.bg[0],selected?theme.selected:theme.hover);
    assert.ok(!hover.attrs.border_color,'Hover alone never paints a focus mark');
    const focus=row.attrs.focus[0](element());
    assert.equal(focus.attrs.bg[0],itemHover(theme,selected));
    assert.notEqual(focus.attrs.bg[0],row.attrs.bg?.[0]);
    assert.equal(focus.attrs.border_color[0],theme.muted);
    const combined=row.attrs.hover[0](focus);
    assert.equal(combined.attrs.border_color[0],theme.muted,'Focus stays visible under the pointer');
    assert.ok(!combined.attrs.border_1);
  }
  for(const id of ids)assert.ok(find(tree,id),`${id} is visible`);
}
const expectDialog=(title,...ids)=>{
  const tree=dialog();
  assert.deepEqual(words(find(tree,'dialog-title')),[title]);
  assert.ok(find(tree,'model-editor-body').attrs.overflow_y_scroll);
  for(const id of ids)assert.ok(find(tree,id),`${title} renders ${id}`);
  return tree;
};
for(const width of [900,410]){
  render().attrs.on_size_change[0]({width},cx);
  const title=find(renderFrame(),'model-group-3').kids[0].kids[0].kids[1];
  assert.deepEqual(words(title.kids[0]),['Design']);assert.ok(!title.kids[0].attrs.flex_1);
  assert.equal(title.kids[1],find(title,'rule-3'));assert.equal(title.attrs.gap[0],4);
  click(renderFrame(),'rule-3');
  const first=expectDialog('Edit rule','model-input','model-save','model-remove');
  const styled=find(page.overlay({surface:'secondary',solid:'primary',ansi1:'red'}),'model-dialog');
  const [del,space,cancel,apply]=styled.kids.at(-1).kids;
  assert.deepEqual(words(styled.kids.at(-1)),['Delete','Cancel','Apply']);
  // Cancel and Apply share one width: each lays the other's label out unseen. Delete stays apart.
  const unseen=control=>nodes(control).filter(n=>n.attrs.invisible).flatMap(n=>n.kids.flatMap(line=>line.kids));
  assert.deepEqual([del,cancel,apply].map(unseen),[[],['Apply'],['Cancel']]);
  for(const control of [cancel,apply])assert.ok(!control.attrs.w&&!control.attrs.max_w);
  assert.equal(del.attrs.bg[0],'secondary');assert.equal(del.attrs.text_color[0],'red');
  assert.ok(space.attrs.flex_1);assert.equal(cancel.attrs.bg[0],'secondary');assert.equal(apply.attrs.bg[0],'primary');
  assert.equal(page.dialog.input.value(),'Design: visuals');
  page.dialog.input.set_value('A draft rule');
  const second=expectDialog('Edit rule','model-input','model-save','model-remove');
  assert.notEqual(find(first,'model-input'),find(second,'model-input'));
  click(second,'model-remove');
  click(expectDialog('Remove rule?','model-save'),'model-cancel');
  assert.equal(page.dialog,null);
  assert.equal(s.content.scope.rules[0].when,'Design: visuals');
  assert.equal(s.changes.length,0);
}
function checkGrid(page,rowFrame,width){
  const data=page.session.content??page.session.pending;
  assert.equal(!!page.narrow,width<660);
  // Resolve equal flexible tracks from the actual strict render, not UI constants.
  function tracks(card,line){
    const outer=rowFrame.kids[0].attrs, inset=card.attrs.p[0]+1, gap=line.attrs.gap[0];
    let x=outer.pl[0]+inset+(line.attrs.pl?.[0]??0);
    const end=width-outer.pr[0]-inset-(line.attrs.pr?.[0]??0);
    const sizes=line.kids.map(({attrs:a})=>a.flex_1?null:a.w?.[0]??a.size?.[0]);
    const margins=line.kids.map(cell=>cell.attrs.mr?.[0]??0);
    const count=sizes.filter(w=>w===null).length;
    assert.ok(count>0);
    const flexible=(end-x-gap*(sizes.length-1)-sizes.reduce((sum,w,i)=>sum+(w??0)+margins[i],0))/count;
    assert.ok(flexible>0);
    return sizes.map((w,i)=>{const cell={x,width:w??flexible};x+=cell.width+gap+margins[i];return cell;});
  }
  const card=find(rowFrame,'model-coordinator'), line=card.kids[page.narrow?1:0];
  const modelTracks=tracks(card,card.kids[0]), accountTracks=tracks(card,line);
  const coordinatorModel=modelTracks[0], [account,effort]=accountTracks.slice(page.narrow?0:1);
  const profile=page.narrow?tracks(card,card.kids[2])[0]:accountTracks[3];
  assert.equal(accountTracks.length,page.narrow?2:4);
  assert.equal(card.kids.length,page.narrow?3:1,'Profile wraps only in narrow mode');
  assert.equal(account.x+account.width+line.attrs.gap[0],effort.x,'Only the shared gap before Effort');
  const left=rowFrame.kids[0].attrs.pl[0]+card.attrs.p[0]+1;
  const right=width-rowFrame.kids[0].attrs.pr[0]-card.attrs.p[0]-1;
  assert.equal(coordinatorModel.x,left);
  assert.equal(profile.x+profile.width,right);
  assert.equal(profile.x,page.narrow?left:effort.x+effort.width+line.attrs.gap[0]);
  if(page.narrow){
    assert.equal(account.x,left);
    assert.equal(account.width,effort.width,'Account and Effort split the narrow row equally');
    assert.equal(coordinatorModel.x+coordinatorModel.width,right);
    assert.equal(effort.x+effort.width,right);
  }else{
    assert.equal(account.x-(coordinatorModel.x+coordinatorModel.width),effort.x-(account.x+account.width),
      `Model and Account have the same trailing gap at ${width}px`);
  }
  for(const id of ['model-primary','model-login','model-reason','model-profile']){
    const trigger=find(card,id);
    assert.ok(trigger.attrs.w_full&&trigger.attrs.max_w_full,`${id} fills its track at ${width}px`);
  }
  for(const [gi,g] of data.groups.entries())for(const i of g.rows.keys()){
    const id=`model-${gi}-${i}`, group=find(rowFrame,`model-group-${gi}`);
    const row=find(group,id), cells=page.narrow?row.kids[1].kids:row.kids;
    const pencil=find(row,id+'-edit'),rule=find(rowFrame,'rule-3');
    const [login,reason,floor]=cells.slice(page.narrow?0:2);
    assert.ok(find(reason,id+'-effort'));
    const modelLine=page.narrow?row.kids[0]:row, tools=page.narrow?row.kids[1]:row;
    const gap=tools.attrs.gap[0],chip=modelLine.kids[0];
    assert.ok(gap>0&&chip.attrs.overflow_hidden&&chip.attrs.min_w[0]===0);
    assert.equal(chip.kids.at(-1),find(row,id+'-remove'));
    assert.equal(login,find(row,id+'-login'));
    assert.equal(floor,find(row,id+'-floor'));
    assert.ok(floor.attrs.justify_end,'Floor text ends at its column edge');
    assert.ok(chip.kids[0].kids[0].attrs.truncate);
    assert.deepEqual(chip.kids[0].attrs.px,find(reason,id+'-effort').attrs.px);
    const columns=tracks(group,tools), main=tracks(group,modelLine), modelCell=main[0];
    assert.equal(main.length,page.narrow?3:6,'Only Model, optional fields and two actions');
    assert.equal(modelLine.kids[1],pencil);
    assert.equal(modelLine.kids.at(-1),find(row,id+'-move'));
    const bar=group.kids[0], lead=bar.kids[0], mark=lead.kids[0];
    const cardGrip=find(bar,`model-grip-${g.key||'normal'}`), size=cardGrip.attrs.size[0];
    const controls=bar.kids.at(-1), headerGap=controls.attrs.gap[0];
    const [defaults,add,handle]=controls.kids.slice(-3);
    assert.equal(handle,cardGrip);
    assert.equal(add,find(bar,`group-${gi}-add`));
    assert.ok(find(defaults,`group-${gi}-effort`).attrs.w_full);
    assert.ok(defaults.attrs.flex_none&&add.attrs.flex_none&&handle.attrs.flex_none);
    const addX=right-size-headerGap-add.attrs.w[0];
    const defaultX=addX-headerGap-defaults.attrs.w[0];
    assert.deepEqual(columns[page.narrow?1:3],{x:defaultX,width:defaults.attrs.w[0]},`${id} Effort aligns with Default effort at ${width}px`);
    assert.deepEqual(columns[page.narrow?2:4],{x:addX,width:add.attrs.w[0]},`${id} Floor sits under Add model`);
    assert.deepEqual(main.at(-1),{x:right-size,width:size},`${id} grip aligns with card grip`);
    assert.deepEqual(main[1],{x:modelCell.x+modelCell.width+gap,width:size},`${id} pencil follows Model`);
    const markX=rowFrame.kids[0].attrs.pl[0]+group.attrs.p[0]+1+(bar.attrs.pl?.[0]??0)+(lead.attrs.pl?.[0]??0)+(mark.attrs.ml?.[0]??0);
    assert.equal(markX,left);assert.equal(modelCell.x,left);
    assert.equal(columns[0].x,left);
    assert.ok(find(row,id+'-effort').attrs.w_full);
    if(page.narrow){
      assert.equal(columns.length,3,'Only Account, Effort and Floor wrap');
      assert.ok(login.attrs.flex_1);
      assert.equal(columns[0].x,modelCell.x,'Wrapped Account starts at Model');
      assert.ok(columns[0].width>=90,'Room for a typical account prefix at 410px');
    }else{
      assert.equal(login.attrs.w[0],156);
      assert.equal(coordinatorModel.x+coordinatorModel.width,main[1].x+main[1].width,`${id} Coordinator Model spans the pencil at ${width}px`);
      assert.equal(profile.x,columns[4].x,`${id} Profile starts above Floor at ${width}px`);
      assert.deepEqual(columns[2],account,`${id} Account at ${width}px`);
      assert.deepEqual(columns[3],effort,`${id} Effort at ${width}px`);
      const header=group.kids[1].kids[0];
      assert.deepEqual(words(header),['Model','Account','Effort','Floor']);
      assert.equal(header.attrs.gap[0],gap);
      assert.deepEqual(tracks(group,header),columns,`${id} column labels align`);
    }
    assert.equal(row.attrs.gap[0],gap);assert.equal(modelLine.attrs.gap[0],gap);
    if(page.narrow)assert.equal(modelLine.attrs.h[0],chip.attrs.h[0]);
    assert.equal(pencil.attrs.accessibility_label[0],'Edit model');
    assert.deepEqual(pencil.attrs.size,rule.attrs.size);
    assert.deepEqual(pencil.kids[0].attrs,rule.kids[0].attrs);
    for(const field of ['-login','-floor'])assert.ok(!find(row,id+field).attrs.on_click);
  }
}
for(const [width,zoom] of [[900,1],[410,1],[660,1.3],[510,1.3]]){
  page.zoom=zoom;
  render().attrs.on_size_change[0]({width:width*zoom},cx);
  const rowFrame=renderFrame(), model=find(rowFrame,'model-2-1-model');
  checkGrid(page,rowFrame,width);
  const pointer={position:{x:1,y:1}};
  assert.match(words(model).join(' '),/Opus/i);
  model.mouse.left(pointer,cx);
  find(rowFrame,'model-2-1').attrs.on_mouse_up[1](pointer,cx);
  model.attrs.on_click[0](pointer,cx);
  const current=expectDialog('Add model','model-search','model-pick-0');
  checkPickerSelection(['model-pick-0']);
  assert.ok(find(current,'model-accept').attrs.disabled[0]);click(current,'model-cancel');
  click(renderFrame(),'model-2-1-edit');
  const first=dialog(), second=dialog();
  for(const tree of [first,second]){
    assert.deepEqual(words(find(tree,'dialog-title')),['Edit model']);
    // The reported pair: Cancel and Done fit the same two labels, so they are equally wide.
    const fits=id=>{const control=find(tree,id);assert.ok(!control.attrs.w&&!control.attrs.max_w);
      return [...words(control),...nodes(control).filter(n=>n.attrs.invisible).flatMap(n=>n.kids.flatMap(line=>line.kids))].sort();};
    assert.deepEqual(fits('model-cancel'),['Cancel','Done']);assert.deepEqual(fits('model-save'),['Cancel','Done']);
    assert.deepEqual(words(find(tree,'model-cancel')),['Cancel']);assert.deepEqual(words(find(tree,'model-save')),['Done']);
    const viewport=find(tree,'model-editor-body');
    assert.ok(viewport.attrs.overflow_y_scroll);
    assert.ok(find(viewport,'model-account')&&find(viewport,'model-effort')&&find(viewport,'model-input'));
    assert.equal(find(viewport,'model-effort').attrs.px[0],10,'Noncompact selectors retain standard padding');
    assert.ok(find(tree,'model-save'));
  }
  assert.notEqual(find(first,'model-editor-body'),find(second,'model-editor-body'));
  for(const id of ['model-account','model-effort']){
    menu(dialog(),id);assert.ok(words(options(dialog(),id)).includes('Auto'));
  }
  click(dialog(),'model-cancel');assert.equal(page.dialog,null);
  assert.equal(s.changes.length,0);
}
page.zoom=1;
for(const id of ['model-reason','group-2-effort','model-2-1-effort']){
  menu(renderFrame(),id);
  assert.ok(find(options(renderFrame(),id),`${id}-0`),`${id} opens its option rows`);
}
menu(renderFrame(),'model-login');
assert.equal(find(render(),'model-login').kids.length,2,'Text-only trigger has only label and chevron');
assert.equal(find(render(),'model-login-0').kids.length,1,'No empty icon slot for text options');
const loginWords=words(options(renderFrame(),'model-login'));
assert.ok(!loginWords.includes('Auto'));assert.ok(loginWords.includes('sample (1)'));
click(render(),'model-login-0');assert.equal(s.launch.preferred.accountRef,'ref1');
onlyFields(renderFrame());
assert.ok(!words(renderFrame()).includes('Apply to update the next start.'));
assert.ok(find(renderFrame(),'models-apply')&&find(renderFrame(),'models-discard'));
assert.equal(page.leave(cx,()=>assert.fail('Cancel must not leave the page')),true);
click(expectDialog('Discard changes?','model-save'),'model-cancel');
assert.equal(s.launch.preferred.accountRef,'ref1');
click(render(),'model-2-0-edit');menu(overlay(),'model-account');assert.ok(words(options(overlay(),'model-account')).includes('Auto'));
click(overlay(),'model-account-0');page.dialog.input.set_value('0');click(overlay(),'model-save');
assert.equal(s.content.groups[2].list.profiles[0].floor,0);assert.equal(s.content.groups[2].list.profiles[0].accountRef,null);
const grip=find(render(),'model-2-0-move');grip.attrs.on_key_down[0]({key:'down',modifiers:{alt:true}},cx);
assert.equal(s.content.groups[2].rows[1][0],'unlisted');
const press=find(render(),'model-2-1-move').attrs.on_mouse_down[1];press({position:{x:1,y:1}},cx);
const target=find(render(),'model-group-1'), over={pressed_button:'left',position:{x:1,y:20},modifiers:{alt:true}};
target.attrs.on_mouse_move[0](over,cx);target.attrs.on_mouse_up[1](over,cx);
assert.equal(s.content.groups[2].rows.length,2);assert.equal(s.content.groups[1].rows[0][0],'unlisted');
assert.match(s.move(2,1,1,1),/already/);assert.equal(s.content.groups[2].rows.length,2);
s.effort(1,'low');assert.equal(s.content.groups[2].effort,'Medium');
s.move(1,0,4,0);assert.equal(s.content.groups[1].list,undefined);assert.equal(s.content.groups[4].rows.length,1);
click(renderFrame(),'group-0-add');page.dialog.input.set_value('no result');
function noMatches(modal){
  const body=find(modal,'model-editor-body');
  assert.deepEqual(words(body),['No matching models']);
  assert.ok(!find(body,'model-custom')&&!find(body,'model-pick-0')&&!body.kids.at(-1).attrs.on_click);
  assert.ok(find(modal,'model-accept').attrs.disabled[0]);
}
noMatches(expectDialog('Add model','model-search','model-accept'));
page.dialog.input.set_value('opus');page.dialog.input.events.change({},cx);click(dialog(),'model-pick-0');
page.dialog.input.set_value('provider/custom');page.dialog.input.events.change({},cx);
assert.deepEqual(words(find(dialog(),'model-accept')),['Accept (1)']);
assert.deepEqual(words(find(dialog(),'model-editor-body').kids.at(-1)),['No matching models']);
click(dialog(),'model-pinned-0');noMatches(dialog());
page.dialog.input.set_value('opus');page.dialog.input.events.change({},cx);
click(dialog(),'model-pick-0');click(dialog(),'model-accept');assert.equal(page.dialog,null);
assert.equal(s.content.groups[0].rows[0][0],'opus');
assert.equal(s.changes.find(c=>c.scope?.level==='on-demand').list.profiles[0].model,'opus');
checkAccount(find(render(),'model-0-0-login'),'Auto');
assert.equal(s.content.groups[2].list.profiles[1].harness,'claude');
assert.ok(!find(render(),'model-new-rule'));assert.ok(!show().includes('+ Add rule'));
click(render(),'rule-3');assert.ok(words(overlay()).includes('Edit rule'));
page.dialog.input.set_value('Changed');click(overlay(),'model-save');
assert.deepEqual(Object.keys(s.changes.find(c=>c.op==='set-rule').rule),['when']);
assert.ok(s.changes.every(c=>!c.coordinatorRef && !c.scope?.project && !c.scope?.role));
assert.equal(s.facts.saved.policy.global.levels.hard.projects.demo.roles.ship.profiles[0].model,'special');
assert.equal(calls.length,5,'No edit or search requests');
const observation=(model,accountRef,status,remaining)=>({harness:'claude',model,accountRef,provider:'anthropic',observedAt:new Date().toISOString(),status,remaining});
replies.catalog.quota=[observation('opus','ref1','ok',15),observation('unlisted','ref2','exhausted',0)];
s.edit(2,0,{...s.content.groups[2].list.profiles[0],floor:20});
await s.refresh();assert.ok(calls.every(c=>!c.command.includes('--refresh')));
assert.equal(s.content.groups[2].effective.sequence.join(','),'1,0','Auto does not borrow a pinned account quota');
assert.ok(words(find(render(),'model-group-2')).includes('Below-floor choices go last: Claude Unlisted, then Claude Opus.'));
s.edit(2,-1,worker('opus','ref2'));
assert.ok(words(find(render(),'model-group-2')).includes(
  'Below-floor choices go last: Claude Unlisted, then Claude Opus · sample (2), then Claude Opus · sample (1).'));
s.edit(2,2,null);
for(const state of ['exhausted','unavailable','signed-out']){
  replies.catalog.quota=[observation('opus','ref1',state,null)];await s.refresh();assert.equal(s.content.groups[2].effective.sequence.join(','),'1');
}
replies.catalog.quota=[{...observation('opus','ref1','exhausted',0),observedAt:new Date(Date.now()-121000).toISOString()}];
await s.refresh();assert.equal(s.content.groups[2].effective.sequence.join(','),'0,1','Expired evidence is ignored');
click(renderFrame(),'model-reset');
click(expectDialog('Reset to starting levels?','model-save'),'model-save');
assert.equal(s.facts.saved.policy.global.levels.hard.projects.demo.roles.ship.profiles[0].model,'special');
assert.ok(!s.changes.some(c=>c.op==='set-list'||c.op==='set-rule'));
assert.equal(h.writes.length,writes);
view.settingsMachine='other';view.modelPage.switchMachine(cx);
assert.ok(!show().includes('Claude Unlisted'),'No loading data from another machine');await flush();
assert.equal(calls.at(-1).machine,'other');
assert.ok(show().includes('sample (1)'));assert.doesNotMatch(show().join(' '),/@|ref1|ref2/);
const close=()=>ui.closePluginTextPage(view);
close();assert.equal(ui.pluginTextOpen(view),false);
global.levels.hard.default=list(worker('hard-only'));
open();const warm=renderFrame(), loading=view.modelPage;
quietFrame(warm.kids[0]);assert.ok(loading.busy&&find(warm,'model-2-0-model'));
profileGlyph(find(warm,'model-profile'),'crab.png');
checkGrid(loading,warm,900);
assert.ok(!words(warm).includes('Claude Hard Only'));
assert.ok(!find(warm,'models-apply')&&!loading.session.facts);
onlyFields(warm);disabledGrips(warm);assert.ok(!find(warm,'model-2-0-move').attrs.cursor_grab);
for(const id of ['model-2-0-model','model-2-0-edit','model-2-0-remove','model-2-0-effort','model-2-0-move','rule-3','group-2-add']){
  assert.equal(find(warm,id).attrs.disabled[0],true,id);
}
const staleEvents=()=>{
  click(warm,'model-2-0-remove');click(warm,'model-2-0-edit');click(warm,'group-2-add');
  find(warm,'model-2-0-model').attrs.on_key_down[0]({key:'enter'},cx);
  find(warm,'model-2-0-move').attrs.on_key_down[0]({key:'down',modifiers:{alt:true}},cx);
  assert.ok(!loading.dialog&&!loading.drag.current);assert.equal(loading.session.changes.length,0);
};
staleEvents();const readStart=calls.length;await loading.session.publish();assert.equal(calls.length,readStart);
await flush();staleEvents();stableStart(render());assert.ok(!loading.busy);
assert.ok(words(renderFrame()).includes('Claude Hard Only'));
assert.equal(find(renderFrame(),'model-2-0-remove').attrs.disabled[0],false);
const moving=view.modelPage;
find(render(),'model-1-0-move').attrs.on_key_down[0]({key:'enter'},cx);
assert.deepEqual(words(find(expectDialog('Move or copy','model-copy','model-save'),'model-target')),['Normal']);
menu(dialog(),'model-target');assert.ok(find(options(dialog(),'model-target'),'model-target-0'));
click(dialog(),'model-save');
const moves=moving.session.changes.filter(c=>c.op==='set-list');
assert.equal(moves.length,2);
assert.equal(moves.find(c=>c.scope.level==='hard').list,null);
assert.equal(moves.find(c=>!c.scope.level).list.profiles.at(-1).model,'hard-only');
assert.ok(!moves.some(c=>c.scope.level==='on-demand'));
close();delete global.levels.hard.default;
open();const prior=renderFrame();
assert.deepEqual(words(find(prior,'model-1-0-model')),['Claude Hard Only'],'A pending move never moves the cached row');
replies.plan.revision='other';await flush();assert.match(show().join(' '),/changed/);
assert.equal(view.modelPage.busy,false);
assert.ok(!find(renderFrame(),'group-2-add')&&!ui.pluginTextChanged(view));
assert.equal(view.modelPage.session.facts,undefined);close();delete replies.plan.revision;
const blockedPlan=replies.plan, storedLaunch=policy.coordinatorLaunch;
policy.coordinatorLaunch={preferred:{harness:'gone',model:'opus'},backups:[],effort:'auto'};
open();await flush();
assert.deepEqual(words(find(render(),'model-profile')),['gone']);
profileGlyph(find(render(),'model-profile'),'icons/shell.svg');
assert.ok(!view.modelPage.session.profiles.some(([id])=>id==='gone'));close();
policy.coordinatorLaunch={preferred:'auto',backups:[storedLaunch.preferred],effort:'auto'};
replies.plan={...blockedPlan,candidates:[{...storedLaunch.preferred,status:'skipped',reason:'Pick a Claude account for the coordinator'}]};
open();await flush();assert.ok(find(render(),'model-login').attrs.disabled[0]);
assert.ok(show().includes('Choose a coordinator model.'));assert.doesNotMatch(show().join(' '),/Pick a Claude account/);close();
policy.coordinatorLaunch=storedLaunch;
replies.plan={...blockedPlan,blocked:null};open();await flush();
assert.ok(show().includes('No usable choice. Review the coordinator choices.'));close();
const preferred={harness:'claude',model:'opus',accountRef:'ref1'}, backup={...preferred,accountRef:'ref2'};
for(const launch of [{preferred,effort:'auto'},{preferred,backups:[{...backup,accountRef:'missing'}],effort:'auto'}]){
  policy.coordinatorLaunch=launch;open();await flush();onlyFields(render());
  const legacy=view.modelPage.session;
  legacy.effort(2,'high');assert.equal(legacy.invalid,null);
  assert.ok(!legacy.changes.some(c=>c.op==='set-coordinator-launch'));
  legacy.setLaunch({effort:'high'});
  assert.equal(legacy.invalid,null,'Hidden accounts never disable visible edits');
  legacy.discard();assert.equal(legacy.changes.length,0);close();
}
policy.coordinatorLaunch={preferred,backups:[backup],effort:'auto'};
// The two jobs can finish in either order. The previous display had a blocked
// choice; neither that notice nor profile detection belongs on a healthy entry.
replies.plan={mode:'managed',blocked:null,next:0,candidates:[{...preferred,status:'next'}]};
for(const detectionFirst of [false,true]){
  let finish;
  ui.provideProfiles({installed:()=>new Promise(resolve=>{finish=()=>resolve({entries:installed,icons});})});
  const machine=view.settingsMachine;
  for(const target of [`cold-${detectionFirst}`,machine]){
    view.settingsMachine=target;open();
    for(const manual of [false,true]){
      if(manual)view.modelPage.refresh(cx);
      quietFrame(render());
      const [read,detect]=h.jobs.splice(0,2);
      const detection=detect(cx);
      if(detectionFirst){
        finish();await detection;quietFrame(render());await read(cx);
      }else{
        await read(cx);assert.ok(view.modelPage.session.discovering);quietFrame(render());finish();await detection;
      }
      quietFrame(render());
    }
    close();
  }
}
// Policy can resolve long before detection, including across repeated reopens.
// A different saved CLI must not inherit the cached glyph or replace the cache
// with an unconfirmed display when the page closes before discovery returns.
ui.provideProfiles({installed:()=>new Promise(()=>{})});
for(const harness of ['claude','codex','claude']){
  policy.coordinatorLaunch.preferred={...preferred,harness};
  open();
  const cachedField=find(render(),'model-profile');
  assert.deepEqual(words(cachedField),['Claude Code']);profileGlyph(cachedField,'crab.png');
  const [read,detect]=h.jobs.splice(0,2);void detect(cx);await read(cx);
  quietFrame(render());
  const field=find(render(),'model-profile');
  assert.deepEqual(words(field),[harness==='claude'?'Claude Code':'codex']);
  profileGlyph(field,harness==='claude'?'crab.png':'icons/shell.svg');
  assert.equal(view.modelPage.session.profiles,null,'Cached appearance cannot qualify a CLI');
  assert.ok(field.attrs.disabled[0]);close();
}
policy.coordinatorLaunch.preferred=preferred;
ui.provideProfiles(profileService);
replies.catalog.models.push(
  {harness:'a1',provider:'openai-codex',model:'gpt-6.2-sol',coordinator:'supported'},
  {harness:'claude',provider:'anthropic',model:'claude-opus-4-7',coordinator:'supported'},
  {harness:'pi',provider:'openai-codex',model:'gpt-6.2-sol',coordinator:'supported'},
  {harness:'pi',provider:'github-copilot',model:'claude-haiku-5-5',coordinator:'unsupported'});
replies.plan={mode:'managed',blocked:null,next:1,candidates:[{...preferred,status:'skipped',reason:'signed-out'},{...backup,status:'next'}]};
open();await flush();
for(const width of [900,410]){
  render().attrs.on_size_change[0]({width},cx);
  const card=render().kids[2];
  assert.ok(find(card.kids[0],'model-primary'),'Fields immediately follow the heading, without a running row');
  const nodes=n=>n?.kids?[n,...n.kids.flatMap(nodes)]:[];
  assert.ok(!nodes(card).some(n=>n.attrs.rounded_full&&n.attrs.size?.[0]===7),'No live dot');
  onlyFields(render());assert.match(show().join(' '),/signed out/);
  assert.doesNotMatch(words(card).join(' '),/signed out/);
  assert.doesNotMatch(words(card).join(' '),/Running:|Next start:/);
}
const picker=dialog, draft=view.modelPage.session;
const pickModel=()=>click(render(),'model-primary');
pickModel();assert.ok(words(picker()).includes('Add model'));
assert.ok(find(picker(),'model-search')&&find(picker(),'model-editor-body').attrs.overflow_y_scroll);
assert.ok(!words(picker()).includes('Enter model ID'));
assert.equal(find(picker(),'model-accept').attrs.disabled[0],true);
assert.deepEqual(words(find(picker(),'model-pick-0')),['Codex','GPT-6.2 Sol','not in use']);
assert.deepEqual(words(find(picker(),'model-pick-1')),['Claude','Opus 4.7','not in use']);
assert.ok(!find(picker(),'model-pick-2'),'No alias or runner duplicates');
click(picker(),'model-pick-0');checkPickerSelection(['model-pick-0']);
assert.equal(find(picker(),'model-accept').attrs.disabled[0],false);assert.equal(draft.changes.length,0);
const staleAccept=picker();click(picker(),'model-cancel');click(staleAccept,'model-accept');assert.equal(draft.changes.length,0);
pickModel();view.modelPage.dialog.input.set_value('github-copilot/claude-haiku-5-5');
assert.ok(!find(picker(),'model-custom'));assert.ok(find(picker(),'model-accept').attrs.disabled[0]);
noMatches(picker());click(picker(),'model-cancel');
const key=(root,id,key)=>find(root,id).attrs.on_key_down[0]({key},cx);
// GPUI dispatches a click on key release, including after a rerender.
function pressRow(id,value){
  const prior=view.modelPage.dialog;
  key(picker(),id,value);
  if(view.modelPage.dialog===prior)click(picker(),id);
}
for(const trigger of ['model-primary','group-1-add']){
  for(const cancel of ['enter','space']){
    click(render(),trigger);view.modelPage.dialog.input.set_value('anthropic/opus');
    assert.deepEqual(words(find(picker(),'model-pick-0')).slice(0,2),['Claude','Opus 4.7']);
    assert.ok(!find(picker(),'model-pick-1')&&!find(picker(),'model-custom'));
    click(picker(),'model-pick-0');assert.equal(find(picker(),'model-cancel').attrs.tab_index[0],0);
    key(picker(),'model-cancel',cancel);assert.equal(view.modelPage.dialog,null);assert.equal(draft.changes.length,0);
  }
}
let focused;
const previousFocus=cx.focus_handle;
cx.focus_handle=()=>({focus(){focused=this;}});
key(render(),'model-primary','enter');
assert.ok(!find(picker(),'model-profile')&&!find(picker(),'model-auto'));
for(const id of ['model-pick-0','model-pick-1']){
  const row=find(picker(),id);assert.equal(row.attrs.tab_index[0],0);assert.ok(row.attrs.focus);
}
key(picker(),'model-search','down');assert.equal(focused,find(picker(),'model-pick-0').attrs.track_focus[0]);
assert.equal(draft.changes.length,0);
key(picker(),'model-pick-0','enter');assert.equal(view.modelPage.dialog,null);
cx.focus_handle=previousFocus;
assert.equal(draft.launch.preferred.model,'gpt-6.2-sol');assert.equal(draft.launch.backups.length,1);
for(const width of [900,410]){
  render().attrs.on_size_change[0]({width},cx);
  for(const trigger of ['model-primary','group-4-add']){
    key(renderFrame(),trigger,'enter');
    const modal=expectDialog('Add model','model-search','model-accept');
    const viewport=find(modal,'model-editor-body');
    assert.ok(!find(viewport,'model-search'),'Search stays fixed above scrolling results');
    assert.ok(viewport.kids.includes(find(viewport,'model-pick-0')));
    view.modelPage.dialog.input.set_value('anthropic/claude-opus-4-7');
    assert.ok(words(find(picker(),'model-pick-0')).some(v=>v.includes('Opus 4.7')),`${trigger} at ${width}px`);
    assert.ok(!find(picker(),'model-pick-1'));assert.ok(!find(picker(),'model-custom'));
    pressRow('model-pick-0','space');pressRow('model-pick-0','enter');
    assert.equal(view.modelPage.dialog,null);
    if(trigger==='model-primary'){
      assert.deepEqual({...draft.launch.preferred},{harness:'claude',model:'claude-opus-4-7',accountRef:null});
    }else{
      assert.equal(draft.content.groups[4].list.profiles[0].model,'claude-opus-4-7');
      assert.ok(draft.invalid);draft.edit(4,0,null);
    }
  }
}
key(render(),'model-primary','enter');
view.modelPage.dialog.input.set_value('openai-codex/gpt-6.2-sol');
assert.ok(words(find(picker(),'model-pick-0')).some(v=>v.includes('GPT-6.2 Sol')));
key(picker(),'model-search','down');key(picker(),'model-pick-0','enter');
assert.deepEqual({...draft.launch.preferred},{harness:null,provider:'openai-codex',model:'gpt-6.2-sol'});
assert.equal(draft.invalid,'Choose a profile.');
profileGlyph(find(render(),'model-profile'),null);
key(render(),'model-profile','enter');
const profileMenu=options(render(),'model-profile');
assert.deepEqual(words(profileMenu),installed.map(([,label])=>label));
for(const [i,[id,label]] of installed.entries()){
  const row=find(profileMenu,`model-profile-${i}`);
  assert.equal(row.attrs.accessibility_label[0],label);
  profileGlyph(row,icons.get(id)?.icon??'icons/shell.svg');
}
key(render(),'model-profile-options','down');key(render(),'model-profile-options','down');key(render(),'model-profile-options','enter');
assert.equal(draft.launch.preferred.harness,'pi');assert.equal(draft.invalid,null);
profileGlyph(find(render(),'model-profile'),'pi.svg');
menu(renderFrame(),'model-profile');
assert.match(find(render(),'model-profile-2').kids.at(-1).attrs.asset[0],/\/check.svg$/);
click(render(),'model-profile-1');assert.equal(draft.launch.preferred.harness,'a1');
profileGlyph(find(render(),'model-profile'),'icons/shell.svg');
pickModel();view.modelPage.dialog.input.set_value('provider/custom/v1');noMatches(picker());click(picker(),'model-cancel');
assert.deepEqual(Array.from(draft.changes,c=>c.op),['set-coordinator-launch']);
key(render(),'group-1-add','enter');view.modelPage.dialog.input.set_value('pi');
key(picker(),'model-search','down');pressRow('model-pick-0','space');pressRow('model-pick-0','enter');
assert.equal(draft.content.groups[1].list.profiles[0].harness,'a1','Searching for pi cannot change the preferred runner');
key(render(),'group-1-add','enter');assert.ok(words(find(picker(),'model-pick-0')).includes('hard tasks'));
const beforeDuplicate=draft.content;
click(picker(),'model-pick-0');click(picker(),'model-accept');assert.equal(view.modelPage.dialog,null);
assert.equal(draft.content,beforeDuplicate,'An all-duplicate add is a no-op');
assert.equal(draft.changes.find(c=>c.scope?.level==='hard').list.profiles[0].model,'openai-codex/gpt-6.2-sol');
for(const trigger of ['model-primary','group-4-add','model-2-0-model']){
  click(render(),trigger);
  const input=view.modelPage.dialog.input, before=draft.content;
  input.set_value('openai-codex/gpt-6.2');
  const list=find(picker(),'model-editor-body');
  assert.ok(words(find(list,'model-pick-0')).includes('GPT-6.2 Sol'));
  assert.equal(list.kids.length,1);assert.ok(!find(list,'model-custom'));
  click(picker(),'model-pick-0');const stale=picker();
  if(trigger==='group-4-add')click(picker(),'model-pick-0');
  for(const query of ['notlisted','example/Mixed/Case','unknown/provider']){
    input.set_value(query);input.events.change({},cx);noMatches(picker());
    key(picker(),'model-search','enter');assert.ok(view.modelPage.dialog);
  }
  click(stale,'model-accept');assert.equal(draft.content,before);click(picker(),'model-cancel');
}
close();
for(const launch of [null,{preferred:'auto',backups:[backup],effort:'high'}]){
  policy.coordinatorLaunch=launch;open();await flush();
  const caption=launch?'Auto':'Profile settings';
  profileGlyph(find(render(),'model-profile'),null);
  if(launch){assert.deepEqual(words(find(renderFrame(),'model-login')),['Automatic']);assert.deepEqual(words(find(renderFrame(),'model-profile')),['From plan']);}
  assert.deepEqual(words(find(renderFrame(),'model-primary')),[caption]);
  pickModel();assert.ok(!words(picker()).includes(caption));
  click(picker(),'model-pick-0');click(picker(),'model-cancel');
  assert.deepEqual(JSON.parse(JSON.stringify(view.modelPage.session.launch)),launch);
  assert.equal(view.modelPage.session.changes.length,0);close();
}
const catalogBefore=replies.catalog.models;
const astra=Array.from({length:4},(_,i)=>({harness:'a1',provider:'openai-codex',model:`astra-${i}`,coordinator:'supported'}));
const listedWorkers=['low-only','other-claude','more'].map(model=>({model,provider:'anthropic',harness:'claude'}));
replies.catalog.models=[...catalogBefore,...astra,...listedWorkers];
open();await flush();
for(const trigger of ['model-primary','group-1-add']){
  click(renderFrame(),trigger);const input=view.modelPage.dialog.input;
  assert.ok(!find(picker(),'model-custom'));
  input.set_value('astra');assert.ok(find(picker(),'model-pick-3'));
  assert.ok(!find(picker(),'model-pick-4')&&!find(picker(),'model-custom'));
  input.set_value('astra-1');assert.ok(!find(picker(),'model-custom'));
  input.set_value('other-model');noMatches(picker());click(picker(),'model-cancel');
  assert.equal(view.modelPage.session.changes.length,0);
}
close();
// Replacement shares the picker and its single-use builders, not the row editor.
open();await flush();
const replacing=view.modelPage.session, profiles=gi=>replacing.content.groups[gi].list.profiles;
const search=query=>view.modelPage.dialog.input.set_value(query);
const chooseId=id=>{search(id);click(picker(),'model-pick-0');};
const replaceAt=(gi,i)=>click(renderFrame(),`model-${gi}-${i}-model`);
const rowBefore=JSON.stringify(profiles(2));
replacing.edit(2,0,worker('long-'.repeat(50)));
for(const width of [660,410]){
  render().attrs.on_size_change[0]({width},cx);
  const label=find(renderFrame(),'model-2-0-model');
  assert.ok(label.attrs.flex_1&&label.attrs.min_w[0]===0&&label.kids[0].attrs.truncate);
}
replacing.discard();
const countChecks=n=>{
  const button=find(picker(),'model-accept');
  assert.deepEqual(words(button),[`Accept (${n})`]);assert.equal(button.attrs.disabled[0],n===0);
};
const filter=value=>{search(value);view.modelPage.dialog.input.events.change({},cx);};
for(const gi of [2,3]){
  const before=JSON.stringify(profiles(gi)), reads=calls.length;
  click(renderFrame(),`group-${gi}-add`);countChecks(0);filter('astra');
  key(picker(),'model-search','down');pressRow('model-pick-0','enter');countChecks(0);
  const box=()=>find(picker(),'model-check-pick-2').kids[0];
  assert.ok(box().attrs.border_1);assert.equal(box().attrs.size[0],14);assert.equal(box().kids.length,0);
  pressRow('model-pick-2','space');countChecks(1);assert.equal(box().kids[0].attrs.size[0],10);
  pressRow('model-pick-2','space');countChecks(0);assert.equal(box().kids.length,0);
  pressRow('model-pick-2','space');countChecks(1);
  const checkbox=find(picker(),'model-check-pick-0');assert.equal(checkbox.attrs.checked[0],false);
  checkbox.attrs.on_change[0](true,cx);countChecks(2);
  checkPickerSelection(['model-pick-0','model-pick-2']);
  filter('');filter('opus');assert.ok(find(picker(),'model-check-pinned-0').attrs.checked[0]);
  assert.ok(find(picker(),'model-check-pinned-1').attrs.checked[0]);
  click(picker(),'model-pick-0');countChecks(3);
  checkPickerSelection(['model-pinned-0','model-pinned-1','model-pick-0']);
  click(picker(),'model-pinned-1');countChecks(2);filter('astra');
  assert.equal(find(picker(),'model-check-pick-0').attrs.checked[0],false);
  assert.equal(find(picker(),'model-check-pick-2').attrs.checked[0],true);
  click(picker(),'model-pick-0');countChecks(3);
  filter('bad id');countChecks(3);assert.equal(JSON.stringify(profiles(gi)),before);
  filter('custom/name');countChecks(3);assert.ok(!find(picker(),'model-custom'));
  assert.ok(find(picker(),'model-check-pinned-2').attrs.checked[0]);
  assert.deepEqual(words(find(picker(),'model-editor-body').kids.at(-1)),['No matching models']);
  assert.equal(replacing.changes.length,0);key(picker(),'model-search','enter');
  assert.equal(replacing.changes.length,1);assert.equal(calls.length,reads);
  const added=profiles(gi).slice(JSON.parse(before).length);
  assert.deepEqual(Array.from(added,r=>r.model),['openai-codex/astra-2','claude-opus-4-7','openai-codex/astra-0']);
  assert.ok(added.every(r=>r.effort==='auto'&&r.floor===null&&r.accountRef===null));
  assert.equal(replacing.content.groups[gi].list.effort,'medium');
  click(renderFrame(),`group-${gi}-add`);filter('astra');click(picker(),'model-pick-0');click(picker(),'model-pick-1');
  click(picker(),'model-accept');assert.equal(profiles(gi).length,JSON.parse(before).length+4);
  assert.equal(profiles(gi).at(-1).model,'openai-codex/astra-1');replacing.discard();
}
pickModel();assert.ok(!find(picker(),'model-check-pick-0'));click(picker(),'model-cancel');
assert.deepEqual(words(find(renderFrame(),'model-2-0-model')),['Claude Unlisted']);
click(renderFrame(),'model-2-0-remove');assert.equal(profiles(2).length,1);replacing.discard();
replaceAt(2,0);
assert.ok(!words(picker()).includes('Unlisted'));checkPickerSelection([]);
assert.ok(!find(picker(),'model-check-pick-0'));
key(picker(),'model-search','enter');assert.ok(view.modelPage.dialog);
filter('unlisted');noMatches(picker());
filter('anthropic/unlisted');noMatches(picker());
search('astra');click(picker(),'model-pick-0');const canceled=picker();
click(canceled,'model-cancel');click(canceled,'model-accept');assert.equal(JSON.stringify(profiles(2)),rowBefore);
replaceAt(2,0);search('claude-opus-4-7');click(picker(),'model-pick-0');click(picker(),'model-accept');
assert.deepEqual({...profiles(2)[0]},{harness:'claude',model:'claude-opus-4-7',floor:37,effort:'high',accountRef:'ref2'});
assert.deepEqual({...profiles(2)[1]},JSON.parse(rowBefore)[1]);
assert.deepEqual([...replacing.content.uses.get(replacing.modelLabel(profiles(2)[0]).key)],['normal tasks']);
replaceAt(2,0);search('astra');key(picker(),'model-search','down');key(picker(),'model-pick-0','enter');
assert.deepEqual({...profiles(2)[0]},{harness:'a1',model:'openai-codex/astra-0',floor:37,effort:'high',accountRef:null});
replacing.facts.catalog.harnesses=[{harness:'claude',efforts:['auto','low']}];
replacing.edit(3,0,{...profiles(3)[0],effort:'high'});
replaceAt(3,0);chooseId('low-only');click(picker(),'model-accept');
assert.equal(profiles(3)[0].effort,'auto','Unsupported effort inherits the list default');
replaceAt(2,1);search('astra');click(picker(),'model-pick-0');click(picker(),'model-accept');
assert.match(view.modelPage.dialog.error,/already/);assert.equal(profiles(2)[1].model,'opus');click(picker(),'model-cancel');
replacing.edit(3,0,{...profiles(3)[0],accountRef:'unavailable',floor:0});
key(renderFrame(),'model-3-0-model','enter');chooseId('other-claude');click(picker(),'model-accept');
assert.deepEqual({...profiles(3)[0]},{harness:'claude',model:'other-claude',floor:0,effort:'auto',accountRef:null});
replaceAt(3,0);chooseId('more');const obsolete=picker();replacing.effort(2,'low');
click(obsolete,'model-accept');assert.equal(profiles(3)[0].model,'other-claude');view.modelPage.escape(cx);close();
replies.catalog.models=catalogBefore.filter(m=>m.harness!=='pi');
for(const [binding,query,id] of [
  [{harness:'pi',provider:'openai-codex',model:'gpt-6.2-sol'},'openai-codex/gpt-6.2-sol','model-pick-0'],
  [{harness:'claude',accountRef:'ref1',model:'my-literal'},'my-literal',null]
]){
  policy.coordinatorLaunch={preferred:binding,backups:[backup],effort:'auto'};
  open();await flush();const retained=view.modelPage.session;
  retained.effort(2,'high');const previous=JSON.stringify(retained.changes);
  if(!id)assert.deepEqual(words(find(renderFrame(),'model-primary')),['Claude My Literal']);
  pickModel();view.modelPage.dialog.input.set_value(query);
  if(id){click(picker(),id);click(picker(),'model-accept');}
  else {noMatches(picker());click(picker(),'model-cancel');}
  assert.deepEqual({...retained.launch.preferred},binding);assert.equal(JSON.stringify(retained.changes),previous);
  assert.equal(retained.invalid,null);close();
}
replies.catalog.models=catalogBefore;replies.plan=blockedPlan;policy.coordinatorLaunch=storedLaunch;
for (const retire of [close,()=>registry.setPluginEnabled(plugin,false),()=>{view.settingsMachine='third';view.modelPage.switchMachine(cx);}]) {
  registry.setPluginEnabled(plugin,true);
  const before=calls.length;
  during=verb=>{if(verb==='read'){during=null;retire();}};
  open();await flush();
  assert.deepEqual(calls.slice(before,before+3).map(c=>c.verb),retire===close || !registry.pluginEnabled(plugin)?['--capabilities','read']:['--capabilities','read','--capabilities']);
  close();
}
const cap=replies['--capabilities'];replies['--capabilities']={version:2};open();await flush();
assert.deepEqual(show(),['Crew needs an update.']);close();replies['--capabilities']=cap;
offline=true;open();await flush();assert.deepEqual(show(),['This machine is unavailable.']);close();offline=false;
const fresh=calls.length;
absent=true;open();await flush();assert.deepEqual(show(),['Set up the Crew home first.']);close();absent=false;
assert.deepEqual(calls.slice(fresh).map(c=>c.verb),['--capabilities']);
const saved=replies.read;
replies.read={ok:false,error:{code:'invalid-home',message:'raw private message'}};open();await flush();assert.match(show().join(''),/^Check the Crew home/);close();
for(const version of ['missing','legacy']) {
  replies.read={policyVersion:version,revision:version==='missing'?null:'r1',policy:{global:{...global,default:null,rules:[],levels:{}},coordinators:[],coordinatorLaunch:null}};
  for(const key of ['catalog','inspect','plan'])replies[key].revision=replies.read.revision;
  replies.plan.mode='legacy';open();await flush();assert.ok(show().includes('Profile settings'));assert.ok(!show().includes('opus'));assert.doesNotMatch(show().join(' '),/Next start:/);close();
}
replies.read=saved;
// Incomplete stored rules and empty lists do not invalidate unrelated edits.
global.rules=[{number:1,when:'Design',why:'',use:null},{number:2,when:'',why:'Hint',use:list()}];
global.levels.hard.default={effort:'high',profiles:[]};
global.default=list();
open();await flush();const sparse=view.modelPage.session;
assert.ok(show().includes('Design'));assert.ok(show().includes('Rule 2'));
assert.equal(find(render(),'model-group-2').kids.length,1);
assert.ok(show().includes('Add a model to keep this rule.'));
assert.ok(!find(render(),'model-original'));assert.ok(find(render(),'model-reset'));
assert.equal(sparse.changes.length,0);assert.equal(sparse.invalid,null);
sparse.effort(1,'low');assert.equal(sparse.changes.length,1);assert.equal(sparse.invalid,null);
assert.equal(sparse.changes[0].list.effort,'low');assert.equal(sparse.changes[0].list.profiles.length,0);
click(renderFrame(),'rule-3');assert.ok(!find(dialog(),'model-remove'));click(dialog(),'model-cancel');
assert.match(sparse.rule(1,null),/last/);
sparse.rule(2,null);sparse.edit(3,-1,worker('opus'));assert.equal(sparse.invalid,null);
assert.equal(sparse.changes.find(c=>c.number===1).rule.use.profiles[0].model,'opus');
sparse.rule(1,null);assert.equal(sparse.changes.find(c=>c.number===1).rule,null);close();
open();const cachedEmpty=renderFrame();
for(const gi of [3,4]){
  const inert=find(cachedEmpty,`group-${gi}-empty`);
  assert.deepEqual(words(inert),['Add a model to keep this rule.']);assert.ok(inert.attrs.disabled[0]);
}
await flush();assert.equal(find(renderFrame(),'group-3-empty').attrs.disabled[0],false);close();
global.rules=Array.from({length:100},(_,i)=>({number:i+1,when:`Design ${i}`,use:list(...Array.from({length:16},(_,j)=>worker(`row-${i}-${j}`)))}));
global.rules[2].when='Design: buttons';
global.rules[3].when='Design: spacing';
global.rules[4].when='   : no title';
global.rules[5].when=': no prefix';
global.default.profiles=Array.from({length:128},(_,i)=>worker(`test-${i}`));
replies.catalog.models=Array.from({length:500},(_,i)=>({harness:'claude',provider:'anthropic',model:`m-${i}`}));
open();await flush();close();open();
const loadingLong=renderFrame();disabledGrips(loadingLong);
assert.ok(find(loadingLong,'model-grip-rule-100').attrs.disabled[0]);
for(const id of ['rule-show-5','model-more-unused','next-2']){
  assert.equal(find(loadingLong,id).attrs.disabled[0],true);click(loadingLong,id);
}
assert.ok(!view.modelPage.openRule&&!view.modelPage.pool&&!view.modelPage.start[2]);
await flush();const before=calls.length;
for(const id of ['rule-show-5','model-more-unused','next-2'])assert.equal(find(renderFrame(),id).attrs.disabled[0],false);
assert.ok(find(renderFrame(),'model-2-0-move').attrs.cursor_grab);
const start=performance.now();const tree=render();const elapsed=performance.now()-start;
assert.ok(elapsed<50);assert.equal(words(tree).filter(x=>x.startsWith('Claude Test ')).length,16);
assert.equal(words(tree).filter(x=>x.startsWith('Claude Row ')).length,32);
const longPage=view.modelPage;
const unused=find(tree,'model-unused'),tier=find(tree,'model-group-0');
for(const key of ['p','gap','rounded','border_1','border_color','bg'])assert.deepEqual(unused.attrs[key],tier.attrs[key]);
assert.deepEqual(unused.kids[0].attrs,tier.kids[0].attrs);
assert.deepEqual(words(unused.kids[0]),['Not in use','500 models']);
for(const width of [410,900]){
  render().attrs.on_size_change[0]({width},cx);
  const page=render(),pool=find(page,'model-unused').kids[1];
  assert.ok(find(pool.kids[1],'unused-0'));
  const table=find(page,'model-group-2').kids[1];
  for(const attr of ['border_t','border_color','pt'])assert.deepEqual(pool.attrs[attr],table.attrs[attr]);
  assert.equal(pool.attrs.border_t[0],1);assert.ok(!table.kids[0].attrs.border_t);
  assert.equal(pool.attrs.gap[0],page.kids[2].kids[0].kids[0].attrs.gap[0]);
}
click(unused,'model-more-unused');click(render(),'unused-0');
assert.equal(longPage.dialog.gi,2);assert.equal(longPage.dialog.row.model,'m-16');
assert.deepEqual(words(find(expectDialog('Add model','model-target','model-input'),'model-target')),['Normal']);
longPage.escape(cx);
longPage.session.edit(2,0,worker('m-401'));replaceAt(2,0);
const initial=picker();checkPickerSelection(['model-pick-0']);
assert.ok(words(find(initial,'model-pick-0')).includes('M 401'));
assert.equal(words(initial).filter(x=>x==='M 401').length,1);assert.ok(!find(initial,'model-pick-24'));
click(initial,'model-cancel');
longPage.scroll={offset:185};
click(tree,'group-0-add');
const modal=longPage.overlay({}), viewport=find(modal,'model-editor-body');
const frame=find(modal,'model-dialog').kids.find(child=>child.kids.includes(viewport));
assert.ok(viewport.attrs.overflow_y_scroll&&viewport.attrs.h_full&&viewport.kids[0].attrs.flex_none);
const panel=find(modal,'model-dialog');
assert.ok(panel.attrs.max_h_full&&panel.attrs.max_w_full&&frame.attrs.flex_1);
assert.ok(modal.attrs.p[0]>0);assert.ok(panel.kids[0].attrs.flex_none&&panel.kids.at(-1).attrs.flex_none);
assert.ok(!find(viewport,'model-search')&&!find(viewport,'model-accept'));
for(const [width,height,zoom] of [[900,620,1],[440,400,1.3]]){
  const margin=modal.attrs.p[0]*zoom;
  assert.ok(Math.min(panel.attrs.h[0]*zoom,height-2*margin)<height);
  assert.ok(Math.min(panel.attrs.w[0]*zoom,width-2*margin)<width);
}
assert.ok(find(viewport,'model-pick-23'));
assert.equal(find(viewport,'model-more').attrs.tab_index[0],0);
key(modal,'model-more','enter');assert.ok(find(longPage.overlay({}),'model-pick-24'));
click(picker(),'model-pick-24');filter('m-1');countChecks(1);
assert.ok(find(picker(),'model-check-pinned-0').attrs.checked[0]);filter('');
key(picker(),'model-more','enter');assert.ok(!find(picker(),'model-pinned-0'));
assert.ok(find(picker(),'model-check-pick-24').attrs.checked[0]);
const rail=frame.kids.find(child=>child.attrs.target?.[0]==='model-editor-body');
assert.equal(rail.attrs.mode[0],'always');
assert.equal(viewport.attrs.on_scroll_wheel,undefined,'The native list handles the wheel first');
// Windowless host: wheel bubbles from the hit row. Native overflow consumes
// movement within its limits; an unhandled edge event reaches the page.
const listScroll={offset:0,max:600};
function wheel(target,delta){
  function path(node){
    if(node===target)return [node];
    for(const child of node.kids??[]){const hit=path(child);if(hit)return [...hit,node];}
  }
  for(const node of path(modal)){
    if(node.attrs.overflow_y_scroll){
      const next=Math.max(0,Math.min(listScroll.max,listScroll.offset+delta));
      if(next!==listScroll.offset){listScroll.offset=next;return;}
    }
    let stopped=false;
    node.attrs.on_scroll_wheel?.[0]({delta},{stop_propagation(){stopped=true;}});
    if(stopped)return;
  }
  longPage.scroll.offset+=delta;
}
const hit=find(viewport,'model-pick-0');
for(const [target,delta,expected] of [[hit,-40,0],[hit,40,40],[modal,40,40],[hit,600,600],[hit,40,600],[hit,-40,560],[modal,-40,560]]){
  wheel(target,delta);
  assert.equal(listScroll.offset,expected);
  assert.equal(longPage.scroll.offset,185,'Modal wheel must never reach the page');
}
click(modal,'model-cancel');assert.equal(longPage.dialog,null);assert.equal(longPage.scroll.offset,185);
for(const [gi,title] of [[5,'Rule 3 · Design'],[6,'Rule 4 · Design'],[7,'Rule 5'],[8,'Rule 6'],[102,'Rule 100 · Design 99']]){
  const collapsed=find(tree,`model-group-${gi}`);
  assert.deepEqual(words(collapsed),[title,'Show models (16) ›']);
  assert.equal(collapsed.kids[0].kids[0].kids[1].kids[0].attrs.tooltip[0],global.rules[gi-3].when);
  assert.equal(markOf(collapsed).kids[0].attrs.asset[0],'mods/custom-workspace-chrome/star-filled.svg');
  assert.ok(find(collapsed,`model-grip-rule-${gi-2}`).attrs.cursor_grab);
}
click(tree,'rule-show-102');assert.ok(show().includes('Claude Row 99.15'));
assert.ok(!words(find(render(),'model-group-102')).includes('Rule 100'));
click(render(),'rule-show-5');assert.equal(show().filter(x=>x.startsWith('Claude Row ')).length,48);assert.ok(!show().includes('Claude Row 99.15'));
assert.equal(calls.length,before);close();await flush();assert.equal(calls.length,before);
// Card order is a per-machine view, never an index into the editor's scopes.
view.settingsMachine=null;
global.default=list(worker('regular'));global.rules=[{number:1,when:'Creative work',use:list(worker('design'))},{number:2,when:'Review',use:list(worker('review'))}];
for(const level of ['hard','simple','on-demand'])global.levels[level]={default:list(worker(level))};
open();await flush();
const cards=view.modelPage, ordered=cards.session, orderKey='custom.crew.local.modelCardOrder';
const shown=()=>render().kids.filter(n=>n.attrs.id?.[0].startsWith('model-card-')).map(n=>n.attrs.id[0].slice('model-card-'.length));
function bubble(root,target,event,data){
  function path(node){
    if(node===target)return [node];
    for(const child of [...(node.kids??[]),...(node.attrs?.trigger??[])]){
      const result=path(child);if(result)return [...result,node];
    }
  }
  let stopped=false;
  for(const node of path(root,target)){
    node.attrs[event]?.at(-1)(data,{...cx,stop_propagation(){stopped=true;}});
    if(stopped)break;
  }
}
const down={position:{x:1,y:2}};
function dragCard(from,to,allowed=true){
  const tree=render(), source=find(tree,`model-card-${from}`), target=find(tree,`model-card-${to}`);
  assert.ok(find(source,`model-grip-${from}`).attrs.cursor_grab);
  const surface=cards.cardSurface({},element().child(tree));
  bubble(surface,find(source,`model-grip-${from}`),'on_mouse_down',down);assert.equal(cards.cards.current.id,from);
  const event={pressed_button:'left',position:{x:1,y:60},local_position:{x:1,y:60},bounds:{height:400}};
  bubble(surface,target,'on_mouse_move',event);
  assert.equal(find(render(),`model-card-${from}`).attrs.opacity[0],0.5);
  assert.ok(find(cards.cardSurface({},element()),'model-card-preview'));
  if(from!==to)assert.equal(!!find(render(),`model-card-drop-line-${to}`),allowed);
  return ()=>bubble(surface,target,'on_mouse_up',{});
}
const originalOrder=['on-demand','hard','normal','rule-1','rule-2','simple','unused'];
assert.deepEqual(shown(),originalOrder);
for(const width of [410,900]){
  render().attrs.on_size_change[0]({width},cx);
  checkGrid(cards,renderFrame(),width);
}
// Only the grip drags a card, and a press there without movement is a click.
for(const column of [0,2]){
  const tree=render(), source=find(tree,'model-card-hard'), origin=source.kids[0].kids[1].kids[0].kids[column];
  assert.deepEqual(words(origin),[column===0?'Model':'Account']);
  bubble(cards.cardSurface({},element().child(tree)),origin,'on_mouse_down',down);assert.equal(cards.cards.current,null);
}
{
  const tree=render(), surface=cards.cardSurface({},element().child(tree)), grip=find(tree,'model-grip-hard');
  bubble(surface,grip,'on_mouse_down',down);bubble(surface,grip,'on_mouse_up',{});
  assert.equal(cards.cards.current,null);assert.equal(cards.cards.view,null);
}
dragCard('hard','hard')();
const beforeBlocked=h.writes.length;
dragCard('rule-1','rule-2',false)();dragCard('rule-2','normal',false)();
assert.equal(h.writes.length,beforeBlocked);assert.deepEqual(shown(),originalOrder);
dragCard('rule-2','simple')();assert.equal(shown().indexOf('rule-2'),5);
ordered.rule(2,null);assert.ok(!shown().includes('rule-2'));
dragCard('hard','on-demand')();assert.equal(h.shared[orderKey][5],'rule-2');
ordered.discard();assert.deepEqual(shown(),['hard','on-demand','normal','rule-1','simple','rule-2','unused']);
dragCard('rule-1','hard')();assert.equal(shown()[0],'rule-1');
assert.equal(ordered.changes.length,0);assert.equal(ordered.content.groups[3].label,'Creative work');
await ordered.refresh();assert.equal(shown()[0],'rule-1');
ordered.effort(1,'high');const pending=JSON.stringify(ordered.changes), count=calls.length;
dragCard('normal','unused')();
const reordered=['rule-1','hard','on-demand','simple','rule-2','unused','normal'];
assert.deepEqual(shown(),reordered);assert.deepEqual([...h.shared[orderKey]],reordered);
assert.equal(JSON.stringify(ordered.changes),pending);assert.equal(calls.length,count);
assert.ok(!find(find(render(),'model-card-normal'),'model-group-3'));
assert.ok(find(find(render(),'model-card-rule-1'),'model-group-3'));
assert.equal(ordered.content.groups[1].list.profiles[0].model,'hard');
for(const id of ['rule-3','group-3-add','group-3-effort','group-1-effort','group-1-add','model-1-0-effort','model-1-0-login','model-1-0-move','model-1-0-model','model-1-0-edit','unused-0']){
  const root=cards.cardSurface({},element().child(render())),control=find(root,id);
  bubble(root,control,'on_mouse_down',down);
  assert.equal(cards.cards.current,null,`${id} must not arm a card`);
  if(['model-1-0-move','unused-0'].includes(id))assert.ok(cards.drag.current);
  bubble(root,control,'on_mouse_up',{});assert.equal(cards.drag.current,null);
}
// As in the host, a click takes the release: nothing above the control sees it.
const hover={position:{x:1,y:60},local_position:{x:1,y:60},bounds:{height:400}};
const rowDimmed=()=>find(render(),'model-1-0').attrs.opacity[0]!==1;
const grab=id=>{const root=cards.cardSurface({},element().child(render()));bubble(root,find(root,id),'on_mouse_down',down);return root;};
const move=(root,event)=>bubble(root,find(root,'model-1-0'),'on_mouse_move',event);
let root=grab('model-1-0-model');assert.equal(cards.drag.current,null,'The Model field is not a drag source');
find(root,'model-1-0-model').attrs.on_click[0]({},cx);assert.equal(cards.dialog.kind,'add','The click opens the picker');cards.escape(cx);
move(root,{...hover,pressed_button:'left'});assert.ok(!cards.drag.active&&!rowDimmed());
root=grab('model-1-0-move');find(root,'model-1-0-move').attrs.on_click[0]({},cx);cards.escape(cx);
move(root,hover);assert.equal(cards.drag.current,null);assert.ok(!rowDimmed(),'A grip click leaves no drag behind');
root=grab('model-1-0-move');bubble(root,find(root,'model-1-0-move'),'on_mouse_up',{});
assert.equal(cards.drag.current,null);assert.ok(!rowDimmed(),'Press and release without movement never drags');
root=grab('model-1-0-move');move(root,{...hover,pressed_button:'left'});
assert.ok(cards.drag.active&&rowDimmed(),'A held grip drag beyond the threshold starts');
move(root,hover);assert.equal(cards.drag.current,null);assert.ok(!rowDimmed(),'A release lost during a drag cancels it');
click(render(),'model-1-0-move');assert.deepEqual(words(find(cards.overlay({}),'model-target')),['Normal']);cards.escape(cx);
click(render(),'model-1-0-edit');cards.dialog.input.set_value('21');click(cards.overlay({}),'model-save');
const scopes=ordered.changes.filter(c=>c.op==='set-list');
assert.deepEqual(Array.from(scopes,c=>c.scope.level),['hard']);assert.equal(scopes[0].list.profiles[0].floor,21);
assert.equal(ordered.content.groups[0].list.profiles[0].floor,null);
click(render(),'unused-0');assert.equal(cards.dialog.gi,ordered.content.normal);cards.escape(cx);
const savedWrites=h.writes.length;
dragCard('hard','hard')();assert.equal(h.writes.length,savedWrites);
const cancel=dragCard('simple','normal');cards.cards.reset();cancel();assert.equal(h.writes.length,savedWrites);
const stale=dragCard('unused','hard');view.settingsMachine='other-machine';cards.switchMachine(cx);stale();await flush();
assert.equal(h.writes.length,savedWrites);assert.deepEqual(shown(),originalOrder);
close();view.settingsMachine=null;open();await flush();assert.deepEqual(shown(),reordered);close();
h.shared[orderKey]=['unused','unknown','unused',3];open();await flush();
assert.deepEqual(shown(),['unused','on-demand','hard','normal','rule-1','rule-2','simple']);assert.equal(h.writes.length,savedWrites);close();
h.shared[orderKey]=['simple','rule-2','normal','rule-1','unused','hard','on-demand'];open();await flush();
assert.deepEqual(shown(),['simple','normal','rule-1','rule-2','unused','hard','on-demand']);assert.equal(h.writes.length,savedWrites);close();
global.rules.pop();
assert.deepEqual(words(realUi(element).tag({},'plain','max')),['Max']);
const variant={harness:'pi',provider:'github-copilot',model:'claude-haiku-5-5'};
replies.catalog.models=[variant,{...variant,harness:'a1'},{harness:'claude',provider:'anthropic',model:'claude-opus-5-6'}];
open();await flush();const poolPage=view.modelPage;
const chips=()=>find(render(),'model-unused').kids[1].kids[1];
assert.ok(chips().attrs.flex_wrap);assert.equal(chips().kids.length,2);
assert.deepEqual(words(chips()),['Copilot','Claude Haiku 5.5','Claude','Opus 5.6']);
assert.equal(find(chips(),'unused-0').attrs.accessibility_label[0],'Copilot Claude Haiku 5.5');
key(render(),'unused-0','enter');assert.equal(poolPage.dialog.gi,2);poolPage.escape(cx);
function dropChip(target){
  find(chips(),'unused-0').attrs.on_mouse_down[1]({position:{x:1,y:1}},cx);
  const node=find(render(),target);node.attrs.on_mouse_move[0](over,cx);node.attrs.on_mouse_up[1](over,cx);
  assert.equal(poolPage.cards.current,null);assert.equal(poolPage.dialog.gi,1);
  click(poolPage.overlay({}),'model-save');assert.equal(chips().kids.length,1);
  assert.equal(poolPage.session.content.groups[1].list.profiles[0].model,'github-copilot/claude-haiku-5-5');
}
dropChip('model-1-0');assert.deepEqual(words(find(render(),'model-unused').kids[0]),['Not in use','1 model']);
click(render(),'model-1-0-remove');assert.equal(chips().kids.length,2);
click(render(),'model-1-0-remove');dropChip('model-group-1');
poolPage.session.edit(2,-1,{...poolPage.session.workerModel(variant),harness:'a1'});
click(render(),'model-1-0-remove');assert.equal(chips().kids.length,1);
click(render(),'model-2-1-remove');assert.equal(chips().kids.length,2);close();
// Use only current machine report identities, never a selected Usage tab or another host.
const providerRow=model=>({...worker(model),harness:'a1'});
global.default=list(providerRow('openai-codex/gpt-6.2-sol'),worker('opus'),worker('opus','ref1'));
global.rules[0].use=list(providerRow('github-copilot/claude-haiku-5-5'));
view.settingsMachine='peer';open();await flush();const readCount=calls.length;
const usage=registry.pluginById('usage'), cacheKey='custom.usage.remote:peer.cache';
const report=(sourceId,account)=>({sourceId,account,checkedAt:Date.now(),report:{status:'available'}});
const codex=report('codex',{label:'fixture.dev@example.invalid'}), copilot=report('copilot',{login:'fixture-git'});
const cached={version:5,reports:[codex,copilot]};
function accountRows(codexName='Provider login',copilotName='Provider login'){
  const tree=renderFrame();
  for(const [id,label] of [['2-0',codexName],['3-0',copilotName],['2-1','Auto'],['2-2','sample (1)']]){
    const cell=find(tree,`model-${id}-login`);checkAccount(cell,label);assert.equal(cell.attrs.tooltip[0],label);
  }
  assert.doesNotMatch(words(tree).join(' '),/@/);assert.equal(calls.length,readCount);
  assert.equal(view.modelPage.session.changes.length,0);
}
h.shared['custom.usage.local.cache']=cached;accountRows();
h.shared[cacheKey]=cached;accountRows('fixture.dev','fixture-git');
registry.setPluginEnabled(usage,false);accountRows();registry.setPluginEnabled(usage,true);
h.shared[cacheKey]={...cached,reports:cached.reports.map(r=>({...r,checkedAt:Date.now()-601000}))};accountRows();
h.shared[cacheKey]={...cached,reports:[codex,copilot,report('codex',{email:'second@example.invalid'})]};accountRows(undefined,'fixture-git');
h.shared[cacheKey]={...cached,reports:[report('codex',{email:'other@example.invalid'}),report('copilot',{login:'not@valid'})]};accountRows('other');close();
// The same catalog labels identify choices in every single- and multi-choice surface.
const names=[
  ['openai-codex','gpt-6-astra-mini','Codex GPT-6 Astra Mini'],
  ['anthropic','claude-fable-5-2','Claude Fable 5.2'],
  ['anthropic','claude-opus-5-6','Claude Opus 5.6'],
  ['openai-codex','gpt-6.1','Codex GPT-6.1'],
  ['github-copilot','gpt-6.1','Copilot GPT-6.1'],
  ['openai-codex','gpt-6-astra','Codex GPT-6 Astra'],
  ['github-copilot','gpt-6-astra','Copilot GPT-6 Astra'],
  ['openai-codex','model-with-display-name','Codex Named Choice','Named Choice'],
  ['anthropic','claude-haiku-4-5-20251001','Claude Haiku 4.5'],
  ['openai-codex','gpt-6.1-2026-01-15','Codex GPT-6.1 (2026-01-15)'],
  ['anthropic','claude-opus-4','Claude Opus 4'],
  ['anthropic','claude-opus-4-20250514','Claude Opus 4 (2025-05-14)'],
  ['anthropic','claude-opus-4-20250601','Claude Opus 4 (2025-06-01)'],
  ['github-copilot','claude-opus-4-20250514','Copilot Claude Opus 4'],
];
replies.catalog.models=names.map(([provider,model,,displayName])=>({provider,model,displayName,
  harness:provider==='anthropic'?'claude':'a1',coordinator:'supported'}));
policy.coordinatorLaunch={preferred:replies.catalog.models[0],backups:replies.catalog.models.slice(3,7),effort:'auto'};
global.default=list(...replies.catalog.models.map(m=>m.harness==='claude'?worker(m.model):providerRow(`${m.provider}/${m.model}`)));
// Another runner for the same dated ID must not create a collision.
replies.catalog.models.push({...replies.catalog.models[13],harness:'pi'});
open();await flush();const named=renderFrame();
for(const [i,[,,caption]] of names.entries())assert.deepEqual(words(find(named,`model-2-${i}-model`)),[caption]);
assert.deepEqual(words(find(named,'model-primary')),[names[0][2]]);
onlyFields(named);
click(renderFrame(),'model-2-0-edit');
const providerEditor=expectDialog('Edit model','model-effort','model-input');
assert.ok(!find(providerEditor,'model-account')&&!words(providerEditor).includes('Uses the provider login.'));
const providerFields=find(providerEditor,'model-editor-body').kids[0].kids;
assert.deepEqual(words(providerFields[0]),[names[0][2]]);
assert.ok(find(providerFields[1],'model-effort'),'Reasoning effort immediately follows the model name');
click(providerEditor,'model-cancel');
click(renderFrame(),'model-2-1-edit');assert.ok(words(picker()).includes('Claude Fable 5.2'));click(picker(),'model-cancel');
pickModel();const grouped=[0,3,5,7,9,1,2,8,10,11,12,4,6,13]; // first-seen provider, then catalog order
for(const [i,index] of grouped.entries())assert.equal(words(find(picker(),`model-pick-${i}`)).slice(0,2).join(' '),names[index][2]);
filter('gpt-6-astra-mini');assert.ok(!find(picker(),'model-pick-1'));
filter('claude-haiku-4-5-20251001');assert.deepEqual(words(find(picker(),'model-pick-0')).slice(0,2),['Claude','Haiku 4.5']);
filter('anthropic/claude-opus-4-20250514');assert.deepEqual(words(find(picker(),'model-pick-0')).slice(0,2),['Claude','Opus 4 (2025-05-14)']);
click(picker(),'model-cancel');
click(renderFrame(),'model-2-0-remove');assert.deepEqual(words(find(renderFrame(),'unused-0')),['Codex','GPT-6 Astra Mini']);close();
// The coordinator catalog is independent of workers. Do not lose same-model
// routes, provider-specific IDs, bare aliases or rows awaiting Crew verification.
{
  const workers=JSON.stringify(replies.catalog.models);
  const cli=(harness,model,provider='github-copilot')=>({harness,provider,model,coordinator:'supported'});
  replies.catalog.coordinatorModels=[{...cli('copilot','claude-opus-5.5'),displayName:'Copilot Named',efforts:['auto','minimal']},cli('claude','claude-opus-5-5','anthropic'),
    cli('claude','opus','anthropic'),cli('opencode','claude-opus-5.5'),{...cli('future','new'),coordinator:'signed-out',saved:true}];
  replies.catalog.coordinatorHarnesses=['claude','copilot','opencode','future'].map(harness=>({harness,efforts:['auto']}));
  replies.catalog.coordinatorHarnesses[1].available=true;
  ui.provideProfiles({installed:async()=>({entries:[['future','Future'],...installed.filter(([id])=>id!=='copilot')],
    icons:new Map([...icons,['copilot',{icon:'copilot.svg',tint:true}]])})});
  replies.catalog.coordinatorHarnesses[2].effortReason='No effort option.';
  replies.catalog.coordinatorReasons={'signed-out':'it is not signed in for this provider.'};
  replies.catalog.coordinatorOmitted={};
  replies['--capabilities'].coordinatorHarnesses=['copilot','codex','opencode'];
  open();await flush();const s=view.modelPage.session;
  assert.deepEqual(Array.from(s.coordinatorChoices.filter(c=>replies.catalog.coordinatorModels.some(m=>c.entry.model===m.model)),c=>c.entry.model),['claude-opus-5.5','new','claude-opus-5-5','opus']);
  assert.deepEqual(Array.from(s.coordinatorChoices[0].variants,r=>r.harness),['copilot','opencode']);
  assert.equal(s.profiles[0][0],'future');
  s.setLaunch({preferred:cli('opencode','claude-opus-5.5'),effort:'auto'});
  menu(renderFrame(),'model-reason');
  assert.deepEqual(words(options(renderFrame(),'model-reason')),['Auto'],'Coordinator dropdown uses coordinator-only efforts');
  assert.ok(show().includes('No effort option.'));view.modelPage.escape(cx);
  s.setProfile('copilot');
  profileGlyph(find(render(),'model-profile'),'copilot.svg');
  menu(renderFrame(),'model-profile');
  profileGlyph(find(render(),`model-profile-${s.profiles.findIndex(([id])=>id==='copilot')}`),'copilot.svg');
  view.modelPage.escape(cx);menu(renderFrame(),'model-reason');
  assert.deepEqual(words(options(renderFrame(),'model-reason')),['Auto','Minimal']);
  assert.deepEqual(words(find(render(),'model-primary')),['Copilot Named']);view.modelPage.escape(cx);
  s.acceptModel(true,null,s.coordinatorChoices.find(c=>c.entry.harness==='future'));
  assert.match(s.invalid,/No compatible profile/);s.setProfile('future');assert.match(await s.publish(),/not signed in for this provider/);
  assert.doesNotMatch(show().join(' '),/omitted some/);
  s.discard();
  replies.catalog.coordinatorRefresh={opencode:'unavailable'};
  replies.catalog.coordinatorOmitted={copilot:12,opencode:3};
  view.modelPage.refresh(cx);await flush();assert.ok(calls.some(c=>c.verb==='catalog'&&c.command.includes('--refresh')));
  assert.match(show().join(' '),/Could not refresh models for OpenCode/);
  assert.match(show().join(' '),/omitted some coordinator models/);
  const confirmed=show();
  view.modelPage.refresh(cx);
  const [reread,recheck]=h.jobs.splice(0,2);
  await reread(cx);assert.deepEqual(show(),confirmed,'Manual Refresh retains confirmed notices until both reads settle');
  await recheck(cx);assert.deepEqual(show(),confirmed);
  replies.catalog.coordinatorModels=[{...cli('codex','model-a','openai'),efforts:['auto','high']},cli('copilot','model-b'),
    {...cli('opencode','model-c'),coordinator:'model-list-unavailable',saved:true}];
  replies.catalog.coordinatorHarnesses=['codex','copilot','opencode'].map(harness=>({harness,efforts:['auto','low']}));
  replies.catalog.coordinatorReasons={'model-list-unavailable':'its model list could not be read; refresh models.'};
  await s.refresh();
  for(const [i,effort] of [[0,'high'],[1,'low']]){
    const row=replies.catalog.coordinatorModels[i];assert.deepEqual(Array.from(s.efforts(row.harness,true,row),e=>e[0]),['auto',effort]);
  }
  s.setLaunch({preferred:cli('opencode','model-c'),effort:'auto'});assert.match(await s.publish(),/its model list could not be read/);s.discard();
  assert.equal(JSON.stringify(s.facts.catalog.models),workers);assert.ok(!s.workerChoices.some(c=>c.entry.harness==='future'));
  for(const rows of [[],null,[{}]]){
    replies.catalog.coordinatorModels=rows;await s.refresh();
    assert.equal(s.coordinatorChoices.length>0,Array.isArray(rows)&&!rows.length,'Empty additions retain existing CLI routes, malformed data grants nothing');assert.ok(s.workerChoices.length);
  }
  delete replies.catalog.coordinatorModels;await s.refresh();assert.equal(s.coordinatorChoices.length,0);
  delete replies.catalog.coordinatorHarnesses;await s.refresh();assert.ok(s.coordinatorChoices.length);assert.ok(s.content.omitted);close();
  let reject;ui.provideProfiles({installed:()=>new Promise((_r,no)=>{reject=no;})});
  open();const read=h.jobs.shift()(cx), detection=h.jobs.shift()(cx);await read;
  assert.ok(!view.modelPage.busy&&!find(render(),'model-primary').attrs.disabled[0]);
  quietFrame(render());
  const checking=view.modelPage.session;
  checking.setLaunch({effort:checking.launch.effort==='auto'?'high':'auto'});
  assert.ok(checking.changes.some(c=>c.op==='set-coordinator-launch'));
  const before=calls.length;await checking.publish();
  assert.equal(calls.length,before,'Pending profile detection cannot preview or publish a Coordinator edit');
  reject(Error('private'));await detection;
  assert.match(show().join(' '),/Could not check installed profiles/);
  assert.match(show().join(' '),/omitted some coordinator models/);
  assert.doesNotMatch(show().join(' '),/isn’t installed|private/);close();
}
console.log(`PASS: passive, machine-scoped models; private labels, retirement and bounded VM render (${elapsed.toFixed(1)} ms)`);

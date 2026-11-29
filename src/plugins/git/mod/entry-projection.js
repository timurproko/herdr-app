// Pure admission presentation. Inputs are value facts, not readers, providers,
// mutable controllers or native handles. This never reserves or starts work.
import {isSnapshotValue} from './snapshot-values.js';
const EMPTY=Object.freeze([]);
const folder=place=>JSON.stringify([place?.cwd,place?.on]);
const inView=(pr,view)=>(view==='open'?['open','draft']:['closed','merged']).includes(String(pr?.state).toLowerCase());
function value(input,seen=new WeakMap()) {
  if(input===null||typeof input!=='object') {
    if(typeof input==='function')throw Error('Entry projections contain values only');
    return input;
  }
  if(isSnapshotValue(input))return input;
  if(!Array.isArray(input)&&Object.prototype.toString.call(input)!=='[object Object]')throw Error('Entry projections contain value records only');
  if(seen.has(input))return seen.get(input);
  const copy=Array.isArray(input)?input.slice():{...input};seen.set(input,copy);
  for(const key of Object.keys(copy))copy[key]=value(copy[key],seen);
  return Object.freeze(copy);
}
export function projectRepositoryEntry({target,view,current,context,saved,association,previous,related,handoff=null,absentScope=null,online=true,folded=false,catchingUp=true}) {
  const scope=folder(target),sameFolder=context===scope;
  const source=target.cwd?(sameFolder||handoff?current:saved):null;
  const repo=source?.repo?.name?source.repo:null;
  const all=[...(source?.pulls?.[view]??EMPTY),...(source?.pulls?.[view==='open'?'closed':'open']??EMPTY)];
  const scopedRelated=sameFolder?related:null;
  const explicit=association?.number??target?.pullNumber;
  const number=explicit??all.find(pr=>association?.branch&&pr.headRefName===association.branch)?.number;
  const selectedKnown=Boolean(association?.known);
  const associated=scopedRelated?.number===number?scopedRelated:all.find(pr=>pr.number===number);
  const rows=(source?.pulls?.[view]??EMPTY)
    .filter(pr=>!scopedRelated||pr.number!==scopedRelated.number||inView(scopedRelated,view))
    .map(pr=>associated&&inView(associated,view)&&pr.number===associated.number?associated:pr);
  const knownNumber=number==null||Boolean(associated);
  const absent=Boolean(repo&&absentScope===JSON.stringify([scope,repo.name,number]));
  const pending=!selectedKnown||!knownNumber&&!absent;
  const error=!target.cwd?null:(sameFolder?(source?.errors?.root??source?.errors?.pulls?.[view]??association?.error):null)
    ??(target.cwd&&target.on&&!online&&pending?'Repository machine unavailable; reconnect or refresh to retry':null);
  const retain=Boolean(target.cwd&&(handoff?.motion||repo&&sameFolder&&pending&&previous?.context===scope&&previous?.repo===repo.name
    &&previous.state===view&&previous.generation===current?.generation&&previous.rows?.length&&current?.committed));
  const retained=handoff?.motion?handoff:previous;
  let shownRows=retain?retained.rows:rows;
  if(!retain&&associated&&!shownRows.some(pr=>pr.number===associated.number)&&inView(associated,view))shownRows=[...shownRows,associated];
  const pinned=retain?retained.pinned??null:error&&pending?null:shownRows.find(pr=>number!=null?pr.number===number:Boolean(association?.branch&&pr.headRefName===association.branch))??null;
  // A quiet root refusal is uncertainty, not loss of a qualified warm cache.
  // Match the established recovery path while leaving association unresolved.
  const deferredRoot=Boolean(sameFolder&&source?.committed&&source?.deferrals?.root&&source?.pulls?.[view]!==null);
  const cold=Boolean(target.cwd)&&!error&&!retain&&(!repo||pending&&!deferredRoot||!shownRows.length&&(source?.pulls?.[view]===null||!source?.root));
  const bootstrap=source&&['open','closed'].every(state=>source.pulls?.[state]===null);
  const quiet=Boolean(!bootstrap&&!error&&repo&&folded&&source?.pulls?.[view]===null&&selectedKnown&&knownNumber&&!inView(associated,view));
  const visible=quiet?EMPTY:cold?EMPTY:shownRows;
  const repository=repo?{
    ...source,displayOnly:catchingUp,on:target.on??null,context:scope,
    root:source.root??null,repo,branch:sameFolder?source.branch??null:association?.branch??null,
    seed:Boolean(source.seed),seedTabs:source.seedTabs??{open:Boolean(source.seed),closed:Boolean(source.seed)},
    errors:sameFolder?source.errors??{root:null,pulls:{open:null,closed:null},page:null}:{root:null,pulls:{open:null,closed:null},page:null},
  }:null;
  return value({context:scope,identity:{...target},repository,rows:visible,pinned:visible.length&&!(deferredRoot&&pending&&!retain)?pinned:null,
    retained:retain,motion:Boolean(handoff?.motion),catchingUp,cold:cold&&!quiet,mask:Boolean(target.cwd&&pending&&!retain&&!error&&!deferredRoot),quiet,
    selectedNumber:selectedKnown&&associated&&inView(associated,view)?associated.number:null,associationResolved:selectedKnown,
    busy:Boolean(catchingUp||current?.work?.root||current?.work?.page),error,rootError:sameFolder?source?.errors?.root??null:null,
    // A mere same-folder association wake does not invent server activity.
    lineActive:Boolean(target.cwd&&online&&(!sameFolder||current?.work?.root||current?.work?.page||current?.work?.related||current?.work?.fallback||catchingUp&&selectedKnown&&!knownNumber&&!absent)),
    feedback:quiet||visible.length?null:error??(!target.cwd?'No folder':cold?'Loading…':`No ${view} pull requests`),
    section: Boolean(target.space&&repo),
    refresh:{visible:catchingUp?Boolean(target.cwd)&&error!=='Not a git repository':Boolean(source?.root||repo||sameFolder&&source?.work?.root||sameFolder&&source?.deferrals?.root||sameFolder&&source?.errors?.root&&source.errors.root!=='Not a git repository'),busy:Boolean(catchingUp||current?.work?.root||current?.work?.page),disabled:Boolean(catchingUp||current?.work?.root||current?.work?.page)},
  });
}

// Passive cross-mod identities only. Native sessionStorage is isolated by mod context.
// Broker capabilities, transcripts and drafts must NEVER enter this projection.
export const REVIEWS='custom.lavish.tabs';
const PENDING='custom.lavish.pending';
let read=key=>{try{return JSON.parse(sessionStorage.getItem(key)||'null');}catch{return null;}},write=(key,value)=>sessionStorage.setItem(key,JSON.stringify(value)),since=0;
export function configureReviews(get,set,started=Date.now()){read=get;write=set;since=started;}
function object(key){try{const value=read(key);return value&&typeof value==='object'&&!Array.isArray(value)?value:{};}catch{return {};}}
export function reviews(now=Date.now()){return Object.values(object(REVIEWS)).filter(r=>r&&typeof r.pane==='string'&&/^[a-f0-9]{16}$/.test(r.key)&&r.expires>now).slice(0,64);}
export function rememberReview(record){
  try{
    const now=Date.now(),key=record.key??record.url?.match(/\/session\/([a-f0-9]{16})/)?.[1];
    if(!key||!record.pane)return false;
    const value={pane:record.pane,tab:record.tab??null,nonce:record.nonce,key,machine:record.machine??null,generation:record.generation,epoch:record.epoch??0,ready:record.ready===true};
    const old=reviews().find(r=>r.pane===record.pane);
    if(old&&old.expires>now+10000&&Object.keys(value).every(k=>old[k]===value[k]))return true;
    const all=Object.fromEntries(reviews().filter(r=>r.pane!==record.pane).slice(-63).map(r=>[r.pane,r]));
    all[record.pane]={...value,witnessedAt:now,expires:now+15000};write(REVIEWS,all);return true;
  }catch{return false;}
}
export function forgetReview(pane,nonce){try{const all=object(REVIEWS);if(!all[pane]||all[pane].nonce!==nonce)return;const next={...all};delete next[pane];write(REVIEWS,next);}catch{}}
export function reviewFor(pane,generation){const r=reviews().find(r=>r.pane===pane&&r.generation===generation&&r.ready===true&&r.witnessedAt>=since&&typeof r.nonce==='string'&&r.nonce.length<=128&&Number.isSafeInteger(r.epoch));// `token` is a non-secret UI binding ID, NOT the worker's broker capability.
  return r?{...r,binding:JSON.stringify([r.pane,r.nonce,r.epoch,r.generation]),token:JSON.stringify([r.pane,r.nonce,r.epoch,r.generation])} :null;}
export function sessionURL(value){return typeof value==='string'&&/^http:\/\/(?:127\.0\.0\.1|localhost|\[::1\]):4387\/session\/[a-f0-9]{16}(?:\?layout_gate=(?:0|false|off))?$/.test(value)?value:null;}
export const routeKey=r=>JSON.stringify([r.machine??null,r.key??r.url?.match(/\/session\/([a-f0-9]{16})/)?.[1]]);
export function claimReviewOpen(key){try{
  if(typeof key!=='string'||key.length>1024)throw Error('Invalid review route');
  const all=Object.fromEntries(Object.entries(object(PENDING)).filter(([,until])=>Number.isFinite(until)&&until>Date.now()));
  if(all[key])return false;if(Object.keys(all).length>=64)throw Error('Too many reviews');
  all[key]=Date.now()+60000;write(PENDING,all);return true;
}catch{throw Error('Review opening state unavailable');}}
export function acknowledgeReviewOpen(key){try{const all={...object(PENDING)};delete all[key];write(PENDING,all);}catch{}}

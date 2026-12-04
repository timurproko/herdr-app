import {shared,setShared,panes,spaces,run,checking,notify} from '../api.js';
import {reviews,rememberReview,forgetReview,reviewFor,sessionURL,routeKey,claimReviewOpen,acknowledgeReviewOpen,configureReviews} from './state.js';
configureReviews(shared,setShared);
const generation=()=>Number(shared('custom.lavish.generation'))||0;
const browserEnabled=()=>shared('custom.plugins')?.browser?.enabled===true;
function current(pane){return browserEnabled()&&reviewFor(pane,generation());}
function requestedRoute(value){
  const url=sessionURL(value?.url);
  return url&&([null,undefined].includes(value.machine)||typeof value.machine==='string'&&/^[^\s/\x00-\x1f]{1,256}$/.test(value.machine))?{url,machine:value.machine??null}:null;
}
function provisional(owner,route){
  owner.reviewActive=false;owner.reviewNeedsDetach=false;owner.reviewBinding=null;owner.reviewAttempt=0;
  owner.reviewRoute=route;owner.reviewNonce=`${Date.now()}-${Math.random()}`;owner.reviewURL=owner.url??route.url;
  rememberReview({pane:owner.pane,nonce:owner.reviewNonce,...route,generation:generation(),ready:false});
  acknowledgeReviewOpen(routeKey(route));
}
function openReview({link,machine,space}){
  const url=sessionURL(link?.url);if(!url||!browserEnabled())return false;
  if(!space||!spaces().some(s=>s.id===space))throw Error('The review source space is unavailable.');
  const route={url,machine:machine??null},key=routeKey(route),all=panes();
  const found=reviews().find(r=>routeKey(r)===key&&all.some(p=>p.pane===r.pane&&p.mod==='custom-browser'));
  if(found){acknowledgeReviewOpen(key);run('pane.focus',{pane:found.pane});return true;}
  if(!claimReviewOpen(key))return true;
  try{run('tab.new',{space,mod:'custom-browser',props:{url,lavish:route,key:`lavish-${Date.now()}-${Math.random()}`}});}catch(e){acknowledgeReviewOpen(key);throw e;}
  return true;
}
function open(context){
  if(!sessionURL(context.link?.url)||!browserEnabled())return false;
  try{return openReview(context);}catch{notify({title:'Could not open Lavish review',body:'The source space is unavailable or the tab could not be created. Try the link again.',level:'error'});return true;}
}
async function restoreReview(b){
  const ws=b.ws,gen=b.gen,epoch=b.loadEpoch,nonce=b.reviewNonce;
  const same=()=>b.ws===ws&&b.gen===gen&&b.loadEpoch===epoch&&b.reviewNonce===nonce;
  b.reviewNeedsDetach=true;
  try{await b.send('lavishDetach');if(same()){b.reviewActive=false;b.reviewNeedsDetach=false;b.reviewBinding=null;b.reviewError=null;}}
  catch{if(same())b.reviewError='Could not restore the full Lavish editor. Reload the page to recover.';}
}
function browserTick({owner:b,cx,enabled}){
  if(checking()||!b.reviewRoute||!b.pane)return;
  const owned=enabled&&browserEnabled()&&b.current()&&b.ws&&b.state==='ready'&&b.url===b.reviewURL;
  const routed=owned||enabled&&browserEnabled()&&b.current()&&b.state==='starting'&&b.url===b.reviewURL;
  const active=owned&&!b.reviewFullEditor;
  const bound=active&&!b.pageLoading&&b.reviewBinding?.epoch===b.loadEpoch&&b.reviewBinding?.generation===generation();
  if(routed)rememberReview(bound?{...b.reviewBinding,ready:true}:{pane:b.pane,tab:panes().find(p=>p.pane===b.pane)?.tab,nonce:b.reviewNonce,...b.reviewRoute,generation:generation(),ready:false});
  if(!active||b.pageLoading||b.reviewNeedsDetach){
    if(!routed)forgetReview(b.pane,b.reviewNonce);
    if(b.url!==b.reviewURL){b.reviewActive=false;b.reviewError=null;b.reviewBinding=null;}
    if(b.reviewActive&&(b.reviewNeedsDetach||!enabled||b.reviewFullEditor)&&!b.reviewFlight){
      b.reviewFlight=true;restoreReview(b).finally(()=>{b.reviewFlight=false;cx.notify();});
    }
    return;
  }
  if(b.reviewFlight)return;
  if(bound)return;
  // Compatibility probes are reads, but never start unbounded rapid retries on an unknown page.
  if((b.reviewAttempt??0)>Date.now())return;b.reviewAttempt=Date.now()+5000;
  const epoch=b.loadEpoch,gen=b.gen,g=generation(),ws=b.ws;b.reviewFlight=true;
  b.send('lavishAttach',{nonce:b.reviewNonce}).then(async result=>{
    // A successful attach has already hidden the vendor UI. A superseded lease
    // must restore that exact retained document, never a replacement socket/page.
    if(b.gen!==gen||b.ws!==ws||b.loadEpoch!==epoch||b.url!==b.reviewURL)return;
    b.reviewActive=true;
    if(!b.current(gen)||b.state!=='ready'||b.pageLoading||generation()!==g||!enabled||!browserEnabled()||shared('custom.plugins')?.lavish?.enabled!==true||b.reviewFullEditor){
      forgetReview(b.pane,b.reviewNonce);await restoreReview(b);return;
    }
    if(result.key!==b.reviewRoute.url.match(/\/session\/([a-f0-9]+)/)?.[1])throw Error('Wrong review');
    b.reviewActive=true;b.reviewError=null;
    b.reviewBinding={pane:b.pane,tab:panes().find(p=>p.pane===b.pane)?.tab,nonce:b.reviewNonce,url:b.reviewRoute.url,machine:b.reviewRoute.machine,generation:g,epoch,key:result.key};
    rememberReview({...b.reviewBinding,ready:true});globalThis.window?.refresh?.();
  }).catch(()=>{if(b.current(gen)){b.reviewError='Native Lavish integration unavailable. This version or page is not supported; the full editor remains available in this tab.';}}).finally(()=>{b.reviewFlight=false;cx.notify();});
}
export default {
  id:'lavish',name:'Lavish',category:'Tools',version:'1.0.0',defaultEnabled:false,
  icon:'mods/custom-lavish/lavish.svg',description:'Review Lavish artifacts in Browser tabs with a native Conversation panel. Requires Browser.',
  sidebar:{id:'conversation',name:'Conversation',mod:'custom-lavish',icon:'mods/custom-lavish/lavish.svg',context:{priority:100,matches:({pane})=>Boolean(pane?.mod==='custom-browser'&&current(pane.pane)),session:({pane})=>pane?.mod==='custom-browser'?(current(pane.pane)?.binding??null):null}},
  paneRole:({pane})=>pane?.mod==='custom-browser'&&current(pane.pane)?'Lavish':null,
  onEnabledChange(){setShared('custom.lavish.generation',generation()+1);},
  prerequisites:[{id:'browser',label:'Browser plugin',about:'Enable Browser separately in Settings → Plugins. Lavish does not install or launch its own browser.',check:()=>browserEnabled()?{status:'ready'}:{status:'missing',detail:'Enable Browser to review inside Herdr. Links still open externally while Browser is off.'}}],
  hooks:{'previews.open':open,'browser.acquire':({owner,args,props})=>{
    const requested=requestedRoute(props?.lavish);
    const restoring=requested&&owner.reviewRoute?.url===requested.url&&owner.reviewRoute?.machine===requested.machine&&args.url===owner.reviewURL;
    const route=requested&&(args.url===requested.url||restoring)?requested:null;
    if(!route||!browserEnabled()){owner.reviewRoute=null;owner.reviewURL=null;owner.reviewBinding=null;owner.reviewActive=false;owner.reviewError=null;return false;}
    // Reconstruct from the original source, never a remembered forwarded localhost port.
    args.url=route.url;args.lavish=route;provisional(owner,route);return true;
  }},
  events:{
    'browser.pane':({owner,props})=>{const route=requestedRoute(props?.lavish);if(route&&browserEnabled()&&owner.url===route.url)provisional(owner,route);},
    'browser.acquired':({owner,result})=>{if(owner.reviewRoute)owner.reviewURL=result.url;}
  },
  lifecycle:{'browser.tick':browserTick,'browser.close':({owner})=>forgetReview(owner.pane,owner.reviewNonce)},
};

// Frame instrumentation only. No repository/selection work or read admission.
// Keep the native-abort marker and bounded retry independent of domain owners.
export function framePart(owner,component,build) {
  const previous=owner.renderComponent;owner.renderComponent=component;
  try { return build(); }
  catch(error) {
    if(owner.reportedRenderError!==error) {
      owner.reportedRenderError=error;
      console.error('[custom-changes] render failed',JSON.stringify({component,view:owner.view,error:String(error?.message??error),stack:error?.stack??null}));
    }
    throw error;
  } finally { owner.renderComponent=previous; }
}

const retryDelays=[1000,2000,4000];
const newRecovery=at=>({nextAt:at+retryDelays[0],retries:0});
const sameScope=(left,right)=>!left||!right||left.key===right.key&&(!left.folder||!right.folder||left.folder===right.folder);

function identifyAttempt(attempt,scope) {
  if(!sameScope(attempt.scope,scope))attempt.recovery=newRecovery(attempt.at);
  attempt.scope=scope;attempt.identified=true;
}
export function identifyFrame(owner,scope) {identifyAttempt(owner.renderAttempt,scope);}

export function retryFrame(owner,cx,now=Date.now()) {
  const attempt=owner.renderAttempt??owner.failedFrame;
  if(!attempt?.recovery||now<attempt.recovery.nextAt&&attempt.identified)return;
  if(owner.renderClosed||!owner.shown()){
    owner.renderAttempt=null;owner.failedFrame=null;return;
  }
  const scope=owner.frameRecoveryScope?.();
  // An early abort can miss identifyFrame (including on the first attempt in
  // a new scope). Resolve that scope once from the lifecycle, not every tick.
  if(!attempt.identified)identifyAttempt(attempt,scope);
  else if(!sameScope(attempt.scope,scope)){
    owner.renderAttempt=null;owner.failedFrame=null;return;
  }
  const recovery=attempt.recovery;
  if(now<recovery.nextAt)return;
  // The existing lifecycle pulse is the timer. No timer is created by a
  // render or its receipt, and arbitrary failed paints cannot reset its clock.
  const delay=retryDelays[++recovery.retries];recovery.nextAt=delay===undefined?Infinity:now+delay;
  cx.notify();
}

export function recoverFrame(owner,build) {
  // QuickJS deadline interruption bypasses catch/finally. The surviving marker
  // is evidence of an incomplete attempt, never read or action authority.
  if(owner.renderAttempt)console.error('[custom-changes] previous render did not complete',JSON.stringify({component:owner.renderComponent??'panel',view:owner.view,error:'Native interruption or aborted render; consult the host error banner/log for the exact error'}));
  const prior=owner.renderAttempt??owner.failedFrame,at=Date.now();
  const attempt={at,scope:prior?.scope,recovery:prior?.recovery??newRecovery(at)};
  owner.renderAttempt=attempt;owner.failedFrame=null;owner.reportedRenderError=null;
  try {
    const tree=build();
    owner.renderAttempt=null;
    return tree;
  } catch(error) {owner.renderAttempt=null;owner.failedFrame=attempt;throw error;}
}

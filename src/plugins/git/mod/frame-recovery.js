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

export function retryFrame(owner,cx,now=Date.now()) {
  const attempt=owner.renderAttempt??owner.failedFrame;
  if(!attempt||attempt.retry||attempt.woken||now<attempt.at+64||owner.renderClosed||!owner.shown())return;
  attempt.woken=true;owner.renderRetryPending=true;cx.notify();
}

export function recoverFrame(owner,build) {
  // QuickJS deadline interruption bypasses catch/finally. The surviving marker
  // is evidence of an incomplete attempt, never read or action authority.
  if(owner.renderAttempt)console.error('[custom-changes] previous render did not complete',JSON.stringify({component:owner.renderComponent??'panel',view:owner.view,error:'Native interruption or aborted render; consult the host error banner/log for the exact error'}));
  const attempt={retry:Boolean(owner.renderRetryPending),at:Date.now()};
  owner.renderRetryPending=false;owner.renderAttempt=attempt;owner.failedFrame=null;owner.reportedRenderError=null;
  try {
    const tree=build();
    owner.renderAttempt=null;
    return tree;
  } catch(error) {owner.renderAttempt=null;owner.failedFrame=attempt;throw error;}
}

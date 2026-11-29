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

export function recoverFrame(owner,cx,build) {
  // QuickJS deadline interruption bypasses catch/finally. The surviving marker
  // is evidence of an incomplete attempt, never read or action authority.
  if(owner.renderAttempt)console.error('[custom-changes] previous render did not complete',JSON.stringify({component:owner.renderComponent??'panel',view:owner.view,error:'Native interruption or aborted render; consult the host error banner/log for the exact error'}));
  const attempt={retry:Boolean(owner.renderRetryPending)};
  owner.renderRetryPending=false;owner.renderAttempt=attempt;owner.reportedRenderError=null;
  if(!attempt.retry)cx.spawn?.(async view=>{
    await Promise.resolve();
    if(owner.renderClosed||owner.renderAttempt!==attempt||!owner.shown())return;
    view.timer?.after(64,next=>{
      if(owner.renderClosed||owner.renderAttempt!==attempt||!owner.shown())return;
      owner.renderRetryPending=true;next.notify();
    });
  });
  try {
    const tree=build();
    owner.renderAttempt=null;
    return tree;
  } catch(error) {owner.renderAttempt=null;throw error;}
}

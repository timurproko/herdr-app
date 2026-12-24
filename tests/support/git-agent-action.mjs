// Exercise the real captured menu callback in older focus/motion fixtures.
// This is not a rendered button: row assertions separately require no icon/slot.
// reviewer:true exercises the row menu's Open reviewer action instead.
export function agentAction(panel,pr,{rowContext,ghost=false,reviewer=false}={}) {
  if(ghost)return undefined;
  const press={number:pr.number,at:0};
  const action=reviewer?panel.reviewerAction(pr,rowContext,press):panel.relatedAgentAction(pr,rowContext,press);
  if(!action)return undefined;
  return {attrs:{on_mouse_down:['right',(event,cx)=>{
    cx.stop_propagation?.();Object.assign(press,event,{at:Date.now()});
    // Legacy fixtures measured the removed 24px icon at row top + 4px.
    if(event.bounds)press.bounds={...event.bounds,y:event.bounds.y-4*panel.renderZoom()};
  }],on_click:[(_event,cx)=>{cx.stop_propagation?.();action(cx);}]}};
}

// One native loading-line/motion policy for sidebar panels. No animation polling.
import {div,PathBuilder,Background} from 'gpui-kit';
import {h_flex} from 'gpui-base';
export const BREATHE_MS=2400,LINE_FADE_MS=140;
export function syncMotionPreference(owner,cx,{explicit,shown,closed,platform,exec}){
  if(typeof explicit==='boolean'){owner.motionReduced=explicit;return;}
  if(!shown()){owner.motionObserved=false;return;}
  if(owner.motionObserved||(owner.motionTask?.is_done&&!owner.motionTask.is_done()))return;owner.motionObserved=true;
  if(!platform){owner.motionReduced=false;return;}
  owner.motionReduced=true;
  // Admission can outlive the frame that requested this read. Recheck the
  // live plugin switch and panel visibility at dispatch and on delivery.
  const current=()=>!closed()&&owner.motionObserved&&shown();
  owner.motionTask=cx.spawn(async view=>{
    await Promise.resolve();if(!current())return;
    const command=platform==='windows'?'powershell.exe':platform==='macos'?'defaults':'gsettings';
    const args=platform==='windows'?['-NoProfile','-NonInteractive','-Command',
      `Add-Type '[System.Runtime.InteropServices.DllImport("user32.dll")]public static extern bool SystemParametersInfo(uint a,uint b,out int c,uint d);' -Name GitMotion -Namespace Native;$enabled=0;if(![Native.GitMotion]::SystemParametersInfo(0x1042,0,[ref]$enabled,0)){exit 1};if($enabled -eq 0){'true'}else{'false'}`]
      :platform==='macos'?['read','com.apple.universalaccess','reduceMotion']:['get','org.gnome.desktop.interface','enable-animations'];
    try{const result=await exec(command,args,{timeout:5000,read:true,current});
      if(!current())return;
      const value=result?.stdout?.trim();if(result?.code===0&&['true','false','0','1'].includes(value))owner.motionReduced=platform==='linux'?value==='false':['true','1'].includes(value);
    }catch{}finally{if(!closed()&&shown())view.notify();}
  });
}
export function clearLoadingLine(owner){owner.loadingLineState?.task?.cancel?.();owner.loadingLineState=null;}
export function syncLoadingLine(owner,active,cx,{scope,shown,closed,initial}){
  const key=initial?.scope??scope(),visible=initial?.shown??shown();
  if(!visible||owner.loadingLineScope!==key||owner.motionReduced){clearLoadingLine(owner);owner.loadingLineScope=key;}
  if(!visible)return false;if(owner.motionReduced)return active;
  let line=owner.loadingLineState;
  const current=()=>!closed()&&shown()&&owner.loadingLineState===line&&scope()===key;
  if(active){if(!line){line=owner.loadingLineState={phase:'hidden',exit:null,scope:key};line.task=cx.timer?.after(16,arm=>{if(!current())return;line.phase='armed';arm.notify();});}
    else if(line.exit){line.task?.cancel?.();line.exit=null;}return true;}
  if(!line)return false;if(line.phase!=='visible'){clearLoadingLine(owner);return false;}
  if(!line.exit){const exit=line.exit={};line.task=cx.timer?.after(LINE_FADE_MS,next=>{if(!current()||line.exit!==exit)return;owner.loadingLineState=null;next.notify();});}return true;
}
export function loadingLine(owner,t,cx,{scope,shown,closed,id,pulseId,label}){
  const line=owner.loadingLineState,reduced=owner.motionReduced;
  owner.loadingLineShape??=PathBuilder.fill().move_to(0,0).line_to('100%',0).line_to('100%','100%').line_to(0,'100%').close().build();
  if(!owner.loadingLineBackgrounds||owner.loadingLineColor!==t.accent){const transparent=/^#[0-9a-f]{6}$/i.test(t.accent??'')?`${t.accent}00`:'#00000000';owner.loadingLineBackgrounds=[Background.linear_gradient(90,transparent,t.accent).color_space('srgb'),Background.linear_gradient(90,t.accent,transparent).color_space('srgb')];owner.loadingLineColor=t.accent;}
  const element=div().id(id).absolute().left(0).right(0).top(0).h(1).overflow_hidden()
    .opacity(reduced?0.35:line?.phase==='visible'&&!line.exit?1:0)
    .when(!reduced&&line?.phase!=='hidden',el=>el.transition('opacity',{duration:LINE_FADE_MS,easing:'ease-in-out'}))
    .when(!line?.exit,el=>el.role('status').accessibility_label(label))
    .child(h_flex().id(pulseId).size_full().opacity(reduced?1:0)
      .when(!reduced,el=>el.loop('opacity',{from:0.65,to:0,period:BREATHE_MS,easing:'ease-in-out'}))
      .children(owner.loadingLineBackgrounds.map(background=>globalThis.window.paint_path(owner.loadingLineShape,background).w(0).flex_1().min_w(0).h_full())));
  if(!reduced&&line?.phase==='armed'&&!line.revealQueued&&cx?.timer){line.revealQueued=true;line.task=cx.timer.after(16,reveal=>{if(closed()||!shown()||owner.loadingLineState!==line||scope()!==line.scope)return;line.phase='visible';reveal.notify();});}
  return element;
}

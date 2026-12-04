'use strict';
const {spawnSync}=require('node:child_process');
const QUALITY=Object.freeze({low:{scale:.5,format:'jpeg',jpegQuality:60},medium:{scale:1,format:'jpeg',jpegQuality:100},high:{scale:1,format:'png'},max:{scale:1,format:'png',refine:2}});
const ZOOMS=[.5,.75,1,1.25,1.5,1.75,2];
function capturePlan({width,height,zoom=1,quality='medium'},displayScale=1,screenScale=displayScale){
 if(![width,height].every(n=>Number.isFinite(n)&&n>=1&&n<=4096)||!ZOOMS.includes(zoom)||!Object.hasOwn(QUALITY,quality))throw Error('Invalid display settings');
 const q=QUALITY[quality],w=Math.max(1,Math.floor(width/zoom)),h=Math.max(1,Math.floor(height/zoom)),density=Math.max(1,Math.min(4,displayScale))*zoom;
 const refine=q.refine?Math.min(q.refine,4096/(w*density),4096/(h*density)):1;
 // A real emulated view transform, not just DSF: the latter alone does not
 // change the screencast surface. Keep the larger Max view stable during input;
 // its idle refinement changes capture caps only, never hit-test geometry.
 const renderDensity=Math.min(density*Math.max(1,refine),4096/w,4096/h),viewScale=renderDensity/screenScale;
 const surfaceWidth=Math.max(1,Math.ceil(w*viewScale)),surfaceHeight=Math.max(1,Math.ceil(h*viewScale));
 const inputWidth=surfaceWidth/viewScale,inputHeight=surfaceHeight/viewScale,nativeWidth=Math.round(inputWidth*density),nativeHeight=Math.round(inputHeight*density);
 const factor=Math.min(q.scale,4096/nativeWidth,4096/nativeHeight),maxWidth=Math.max(1,Math.round(nativeWidth*factor)),maxHeight=Math.max(1,Math.round(nativeHeight*factor));
 const refinementScale=q.refine?Math.max(1,Math.min(q.refine,4096/maxWidth,4096/maxHeight)):1;
 return {width:w,height:h,inputWidth,inputHeight,surfaceWidth,surfaceHeight,viewScale,nativeWidth,nativeHeight,effectiveScale:Math.min(maxWidth/nativeWidth,maxHeight/nativeHeight),deviceScaleFactor:renderDensity,quality,zoom,format:q.format,jpegQuality:q.jpegQuality??100,maxWidth,maxHeight,refinementScale,refinementWidth:Math.min(4096,Math.round(maxWidth*refinementScale)),refinementHeight:Math.min(4096,Math.round(maxHeight*refinementScale))};
}
function displayScale(){
 if(process.platform==='win32')try{
  const script=`Add-Type -TypeDefinition 'using System;using System.Runtime.InteropServices;public class D{[DllImport("user32.dll")]public static extern bool SetProcessDPIAware();[DllImport("user32.dll")]public static extern uint GetDpiForSystem();}';[void][D]::SetProcessDPIAware();[D]::GetDpiForSystem()/96.0`;
  const result=spawnSync('powershell.exe',['-NoProfile','-NonInteractive','-Command',script],{encoding:'utf8',timeout:5000,windowsHide:true}),value=Number(result.stdout?.trim());if(result.status===0&&value>=1&&value<=4)return value;
 }catch{}
 return 2;
}
module.exports={QUALITY,ZOOMS,capturePlan,displayScale};

const {spawnSync}=require('node:child_process');
const QUALITY=Object.freeze({low:{scale:.5,jpeg:60},medium:{scale:.75,jpeg:80},high:{scale:1,jpeg:90},max:{scale:1,jpeg:100}});
function capturePlan({width,height,zoom=1,quality='high'},displayScale=1){
  if(![width,height].every(n=>Number.isInteger(n)&&n>=1&&n<=4096)||![.5,.75,1,1.25,1.5,1.75,2].includes(zoom)||!Object.hasOwn(QUALITY,quality))throw Error('Invalid capture settings');
  const cssWidth=Math.max(1,Math.round(width/zoom)),cssHeight=Math.max(1,Math.round(height/zoom));
  const scale=Math.min(Math.max(1,Math.min(4,displayScale))*zoom*QUALITY[quality].scale,4096/cssWidth,4096/cssHeight);
  return {width:cssWidth,height:cssHeight,deviceScaleFactor:scale,quality,zoom,format:'jpeg',jpegQuality:QUALITY[quality].jpeg,maxWidth:Math.round(cssWidth*scale),maxHeight:Math.round(cssHeight*scale)};
}
function displayScale(){
  if(process.platform==='win32')try{
    const script=`Add-Type -TypeDefinition 'using System;using System.Runtime.InteropServices;public class D{[DllImport("user32.dll")]public static extern bool SetProcessDPIAware();[DllImport("user32.dll")]public static extern uint GetDpiForSystem();}';[void][D]::SetProcessDPIAware();[D]::GetDpiForSystem()/96.0`;
    const r=spawnSync('powershell.exe',['-NoProfile','-NonInteractive','-Command',script],{encoding:'utf8',timeout:5000,windowsHide:true});
    const value=Number(r.stdout?.trim());if(r.status===0&&value>=1&&value<=4)return value;
  }catch{}
  // Conservative sharp fallback where the public SDK cannot expose monitor DPI.
  return 2;
}
module.exports={QUALITY,capturePlan,displayScale};

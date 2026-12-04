// Read-only GUI monitor resolution. Never guesses from the foreground window.
const {execFile}=require('node:child_process');
async function monitor(bounds,{platform=process.platform,run=execFile}={}){
  const fallback={exact:false,reason:'Monitor mapping unavailable'};
  if(!bounds||!['x','y','width','height'].every(k=>Number.isFinite(bounds[k])&&Math.abs(bounds[k])<=100000)||bounds.width<1||bounds.height<1)throw Error('Invalid host bounds');
  if(platform!=='win32')return fallback;
  const script=`Add-Type @'
using System;using System.Collections.Generic;using System.Diagnostics;using System.Runtime.InteropServices;
public class BrowserMonitor{
 public delegate bool E(IntPtr h,IntPtr p);
 [DllImport("user32.dll")]public static extern bool SetProcessDpiAwarenessContext(IntPtr c);
 [DllImport("user32.dll")]static extern bool EnumWindows(E e,IntPtr p);
 [DllImport("user32.dll")]static extern uint GetWindowThreadProcessId(IntPtr h,out uint p);
 [DllImport("user32.dll")]static extern bool GetWindowRect(IntPtr h,out R r);
 [DllImport("dwmapi.dll")]static extern int DwmGetWindowAttribute(IntPtr h,int a,out R r,int n);
 [DllImport("user32.dll")]static extern uint GetDpiForWindow(IntPtr h);
 [DllImport("user32.dll")]static extern IntPtr MonitorFromWindow(IntPtr h,uint f);
 public struct R{public int l,t,r,b;}
 public static string Find(double x,double y,double w,double h){var values=new HashSet<string>();EnumWindows((window,p)=>{try{uint pid;GetWindowThreadProcessId(window,out pid);if(Process.GetProcessById((int)pid).ProcessName!="herdr-app")return true;R r;if(!GetWindowRect(window,out r))return true;R visual;if(DwmGetWindowAttribute(window,9,out visual,16)==0)r=visual;double d=GetDpiForWindow(window)/96.0;if(d<1||d>4)return true;if(Math.Abs(r.l/d-x)<=2&&Math.Abs(r.t/d-y)<=2&&Math.Abs((r.r-r.l)/d-w)<=2&&Math.Abs((r.b-r.t)/d-h)<=2)values.Add(d.ToString(System.Globalization.CultureInfo.InvariantCulture)+"|"+MonitorFromWindow(window,2).ToInt64());}catch{}return true;},IntPtr.Zero);return values.Count==1?new List<string>(values)[0]:"";}
}
'@
[void][BrowserMonitor]::SetProcessDpiAwarenessContext([IntPtr](-4));$value=[BrowserMonitor]::Find(${bounds.x},${bounds.y},${bounds.width},${bounds.height});if($value){$parts=$value.Split('|');@{scale=[double]::Parse($parts[0],[Globalization.CultureInfo]::InvariantCulture);monitor=$parts[1];exact=$true}|ConvertTo-Json -Compress}else{'{"exact":false,"reason":"Ambiguous GUI window bounds"}'}`;
  return new Promise(resolve=>run('powershell.exe',['-NoProfile','-NonInteractive','-Command',script],{windowsHide:true,timeout:5000,maxBuffer:65536,encoding:'utf8'},(error,stdout)=>{
    try{if(error)return resolve(fallback);const value=JSON.parse(stdout);resolve(value.exact&&value.scale>=1&&value.scale<=4?value:{...fallback,reason:value.reason??fallback.reason});}catch{resolve(fallback);}
  }));
}
module.exports={monitor};

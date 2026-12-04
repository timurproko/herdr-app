# Read-only default-desktop observer. No styling, hiding, desktop switching or hooks.
param([Parameter(Mandatory=$true)][string]$Root)
$ErrorActionPreference='Stop'
Add-Type -AssemblyName UIAutomationClient
Add-Type -AssemblyName UIAutomationTypes
Add-Type @'
using System;using System.Collections.Generic;using System.Runtime.InteropServices;using System.Text;using System.Threading;using System.Diagnostics;
public class BrowserDesktopObserver {
 public delegate bool Callback(IntPtr h,IntPtr p);
 [DllImport("user32.dll")]static extern bool EnumWindows(Callback callback,IntPtr p);
 [DllImport("user32.dll")]static extern int GetClassName(IntPtr h,StringBuilder name,int count);
 [DllImport("user32.dll")]static extern bool IsWindowVisible(IntPtr h);
 [DllImport("user32.dll")]static extern uint GetWindowThreadProcessId(IntPtr h,out uint pid);
 [DllImport("user32.dll")]static extern IntPtr GetForegroundWindow();
 public class Window {public long handle;public uint pid;public string className;public bool visible,foreground;}
 public class Event {public long atMs;public Window window;}
 static object gate=new object();static List<Event> events=new List<Event>();static HashSet<uint> pids=new HashSet<uint>();
 static Dictionary<long,string> baseline=new Dictionary<long,string>(),states=new Dictionary<long,string>();
 static Thread worker;static volatile bool stop;static Stopwatch watch=new Stopwatch();public static long Samples,MaxGap,Dropped;public static string Error;
 public static string Class(IntPtr h){var b=new StringBuilder(256);GetClassName(h,b,256);return b.ToString();}
 static string Signature(Window w){return w.pid+"|"+w.className+"|"+w.visible+"|"+w.foreground;}
 static List<Window> Sample(){var rows=new List<Window>();var foreground=GetForegroundWindow();if(!EnumWindows((h,p)=>{uint pid;GetWindowThreadProcessId(h,out pid);rows.Add(new Window{handle=h.ToInt64(),pid=pid,className=Class(h),visible=IsWindowVisible(h),foreground=h==foreground});return true;},IntPtr.Zero))throw new Exception("EnumWindows refused");return rows;}
 public static void Start(){foreach(var w in Sample())baseline[w.handle]=Signature(w);watch.Start();worker=new Thread(Run);worker.IsBackground=true;worker.Start();}
 static void Run(){long last=0;try{while(!stop){long at=watch.ElapsedMilliseconds;if(last>0)MaxGap=Math.Max(MaxGap,at-last);last=at;Samples++;
   var present=new HashSet<long>();foreach(var w in Sample()){present.Add(w.handle);string signature=Signature(w),old;
    if(baseline.TryGetValue(w.handle,out old)&&old==signature)continue;
    if(states.TryGetValue(w.handle,out old)&&old==signature)continue;
    states[w.handle]=signature;lock(gate){pids.Add(w.pid);if(events.Count<2048)events.Add(new Event{atMs=at,window=w});else Dropped++;}
   }
   var gone=new List<long>();foreach(var h in baseline.Keys)if(!present.Contains(h))gone.Add(h);foreach(var h in gone)baseline.Remove(h);
   Thread.Sleep(10);
  }}catch(Exception e){Error=e.Message;}}
 public static uint[] Pids(){lock(gate){var a=new uint[pids.Count];pids.CopyTo(a);return a;}}
 public static Event[] Stop(){stop=true;if(!worker.Join(5000))throw new Exception("Observer did not stop");lock(gate){return events.ToArray();}}
}
'@
function TaskbarPeers {
 $condition=New-Object Windows.Automation.PropertyCondition([Windows.Automation.AutomationElement]::ClassNameProperty,'Shell_TrayWnd')
 $bar=[Windows.Automation.AutomationElement]::RootElement.FindFirst([Windows.Automation.TreeScope]::Children,$condition)
 if(!$bar){return @()}
 $all=$bar.FindAll([Windows.Automation.TreeScope]::Descendants,[Windows.Automation.Condition]::TrueCondition)
 @($all|Where-Object {$_.Current.ClassName -eq 'Taskbar.TaskListButtonAutomationPeer' -and !$_.Current.IsOffscreen}|ForEach-Object {$_.Current.Name})
}
$peers=@(TaskbarPeers);$taskbarEvents=[Collections.Generic.List[object]]::new();$processes=@{}
$watch=[Diagnostics.Stopwatch]::StartNew();$last=0;$maxTaskbarGap=0
[BrowserDesktopObserver]::Start()
Set-Content -Encoding UTF8 (Join-Path $Root 'observer-ready') 'ready'
try {
 while($watch.ElapsedMilliseconds -lt 1800000 -and !(Test-Path (Join-Path $Root 'observer-stop'))){
  # Slow WMI/UIA work never blocks the independent native HWND sampler thread.
  foreach($id in [BrowserDesktopObserver]::Pids()){
   if(!$processes.ContainsKey([string]$id)){$processes[[string]$id]=Get-CimInstance Win32_Process -Filter "ProcessId=$id"|Select-Object ProcessId,ParentProcessId,Name,CommandLine}
  }
  $at=$watch.ElapsedMilliseconds;if($last){$maxTaskbarGap=[Math]::Max($maxTaskbarGap,$at-$last)};$last=$at
  foreach($peer in TaskbarPeers){if($peer -notin $peers -and $peer -match 'Google Chrome|Microsoft Edge' -and $taskbarEvents.Count -lt 512){$taskbarEvents.Add(@{atMs=$at;peer=$peer})}}
  Start-Sleep -Milliseconds 100
 }
} finally {
 $all=@([BrowserDesktopObserver]::Stop());$events=[Collections.Generic.List[object]]::new();$otherVisible=[Collections.Generic.List[object]]::new()
 foreach($event in $all){
  $window=$event.window;$process=$processes[[string]$window.pid];$browserRelated=$window.className.StartsWith('Chrome_') -or $process.Name -in @('chrome.exe','msedge.exe','desktop-launcher.exe')
  $ancestor=$process
  for($depth=0;!$browserRelated -and $ancestor -and $depth -lt 8;$depth++){
   $parentKey=[string]$ancestor.ParentProcessId
   if(!$processes.ContainsKey($parentKey)){$processes[$parentKey]=Get-CimInstance Win32_Process -Filter "ProcessId=$parentKey"|Select-Object ProcessId,ParentProcessId,Name,CommandLine}
   $ancestor=$processes[$parentKey];if($ancestor.Name -in @('chrome.exe','msedge.exe','desktop-launcher.exe')){$browserRelated=$true}
  }
  if($browserRelated){$events.Add($event)}elseif($window.visible){$otherVisible.Add($event)}
 }
 @{samples=[BrowserDesktopObserver]::Samples;maxSampleGapMs=[BrowserDesktopObserver]::MaxGap;maxTaskbarGapMs=$maxTaskbarGap;dropped=[BrowserDesktopObserver]::Dropped;error=[BrowserDesktopObserver]::Error;windows=$events;otherVisibleWindows=$otherVisible;processes=$processes;taskbar=$taskbarEvents;stopped=$true}|ConvertTo-Json -Depth 8|Set-Content -Encoding UTF8 (Join-Path $Root 'desktop-observation.json')
}

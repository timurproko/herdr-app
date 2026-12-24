# Pointer input and cursor readout for ONE disposable Herdr window, by window messages only.
# It never moves the person's real mouse (no SetCursorPos, no SendInput) and only addresses
# the main window of the process -AppPid. Coordinates are physical client pixels.
#   -Action move|down|up|cursor|rect   (cursor: WM_SETCURSOR, then read the app thread's cursor)
param([int]$AppPid,[int]$X=0,[int]$Y=0,[string]$Action='move',[int]$Held=0)
$ErrorActionPreference='Stop'
Add-Type @'
using System;using System.Runtime.InteropServices;
public class DragPointer{
 [DllImport("user32.dll")]public static extern bool SetProcessDPIAware();
 [StructLayout(LayoutKind.Sequential)]public struct R{public int L,T,Rt,B;}
 [DllImport("user32.dll")]public static extern bool GetClientRect(IntPtr h,out R r);
 [DllImport("user32.dll")]public static extern uint GetDpiForWindow(IntPtr h);
 [DllImport("user32.dll")]public static extern bool PostMessage(IntPtr h,uint m,IntPtr w,IntPtr l);
 [DllImport("user32.dll")]public static extern IntPtr SendMessage(IntPtr h,uint m,IntPtr w,IntPtr l);
 [DllImport("user32.dll")]public static extern uint GetWindowThreadProcessId(IntPtr h,out uint pid);
 [DllImport("kernel32.dll")]public static extern uint GetCurrentThreadId();
 [DllImport("user32.dll")]public static extern bool AttachThreadInput(uint a,uint b,bool on);
 [DllImport("user32.dll")]public static extern IntPtr GetCursor();
 [DllImport("user32.dll")]public static extern IntPtr LoadCursor(IntPtr i,IntPtr id);
}
'@
[void][DragPointer]::SetProcessDPIAware()
$w=(Get-Process -Id $AppPid).MainWindowHandle
if(!$w){throw 'Disposable window missing'}
$lp=[IntPtr](($Y -shl 16) -bor ($X -band 65535))
$mk=[IntPtr]$(if($Held){1}else{0})
switch($Action){
 'rect'{$r=New-Object DragPointer+R;[void][DragPointer]::GetClientRect($w,[ref]$r);@{width=$r.Rt;height=$r.B;dpi=[DragPointer]::GetDpiForWindow($w);hwnd=[int64]$w}|ConvertTo-Json -Compress}
 'move'{[void][DragPointer]::PostMessage($w,0x0200,$mk,$lp);@{x=$X;y=$Y;held=$Held}|ConvertTo-Json -Compress}
 'down'{[void][DragPointer]::PostMessage($w,0x0200,[IntPtr]0,$lp);[void][DragPointer]::PostMessage($w,0x0201,[IntPtr]1,$lp);@{x=$X;y=$Y;down=$true}|ConvertTo-Json -Compress}
 'up'{[void][DragPointer]::PostMessage($w,0x0202,[IntPtr]0,$lp);@{x=$X;y=$Y;up=$true}|ConvertTo-Json -Compress}
 'cursor'{
  # The app answers WM_SETCURSOR (HTCLIENT, WM_MOUSEMOVE) with SetCursor(its current cursor);
  # sharing its input state for the read gives that thread's cursor, not the real mouse's.
  [uint32]$p=0;$tid=[DragPointer]::GetWindowThreadProcessId($w,[ref]$p);$me=[DragPointer]::GetCurrentThreadId()
  if($p -ne $AppPid){throw 'Window belongs to another process'}
  [void][DragPointer]::PostMessage($w,0x0200,$mk,$lp);Start-Sleep -Milliseconds 400
  $attached=[DragPointer]::AttachThreadInput($me,$tid,$true)
  try{
   [void][DragPointer]::SendMessage($w,0x0020,$w,[IntPtr](1 -bor (0x0200 -shl 16)))
   $c=[DragPointer]::GetCursor()
  }finally{if($attached){[void][DragPointer]::AttachThreadInput($me,$tid,$false)}}
  $hand=[DragPointer]::LoadCursor([IntPtr]::Zero,[IntPtr]32649);$arrow=[DragPointer]::LoadCursor([IntPtr]::Zero,[IntPtr]32512)
  $name=if($c -eq $hand){'IDC_HAND'}elseif($c -eq $arrow){'IDC_ARROW'}else{'other'}
  @{x=$X;y=$Y;attached=$attached;cursor=('0x{0:X}' -f [int64]$c);hand=('0x{0:X}' -f [int64]$hand);arrow=('0x{0:X}' -f [int64]$arrow);name=$name}|ConvertTo-Json -Compress
 }
}

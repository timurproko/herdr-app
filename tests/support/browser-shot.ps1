param([int]$AppPid,[string]$Output)
$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.Drawing
Add-Type @'
using System;using System.Runtime.InteropServices;public class CaptureWindow{
 public struct R{public int left,top,right,bottom;}public struct P{public int x,y;}
 [DllImport("user32.dll")]public static extern bool ClientToScreen(IntPtr h,ref P p);
 [DllImport("user32.dll")]public static extern bool SetProcessDPIAware();
 [DllImport("user32.dll")]public static extern IntPtr GetForegroundWindow();
 [DllImport("dwmapi.dll")]public static extern int DwmGetWindowAttribute(IntPtr h,int a,out R r,int n);
}
'@
[void][CaptureWindow]::SetProcessDPIAware()
$handle=(Get-Process -Id $AppPid).MainWindowHandle
if($handle -eq 0 -or [CaptureWindow]::GetForegroundWindow() -ne $handle){throw 'Owned fixture must be foreground; refusing a desktop/background screenshot'}
$rect=New-Object CaptureWindow+R
if([CaptureWindow]::DwmGetWindowAttribute($handle,9,[ref]$rect,16) -ne 0){throw 'No owned fixture bounds'}
$client=New-Object CaptureWindow+P;[void][CaptureWindow]::ClientToScreen($handle,[ref]$client)
$bitmap=[Drawing.Bitmap]::new($rect.right-$rect.left,$rect.bottom-$rect.top)
$graphics=[Drawing.Graphics]::FromImage($bitmap)
try{$graphics.CopyFromScreen($rect.left,$rect.top,0,0,$bitmap.Size);$bitmap.Save($Output,[Drawing.Imaging.ImageFormat]::Png)}finally{$graphics.Dispose();$bitmap.Dispose()}
@{clientLeft=$client.x-$rect.left;clientTop=$client.y-$rect.top;width=$rect.right-$rect.left;height=$rect.bottom-$rect.top}|ConvertTo-Json -Compress

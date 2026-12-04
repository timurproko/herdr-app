param([int]$AppPid,[double]$X,[double]$Y,[double]$Width,[double]$Height,[ValidateSet('hover','scroll')][string]$Mode,[int]$Count=24)
$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.Drawing
Add-Type @'
using System;using System.Runtime.InteropServices;public class Latency{
 public struct P{public int x,y;}
 [DllImport("user32.dll")]public static extern bool SetProcessDPIAware();
 [DllImport("user32.dll")]public static extern uint GetDpiForWindow(IntPtr h);
 [DllImport("user32.dll")]public static extern IntPtr GetForegroundWindow();
 [DllImport("user32.dll")]public static extern bool ClientToScreen(IntPtr h,ref P p);
 [DllImport("user32.dll")]public static extern bool SetCursorPos(int x,int y);
 [DllImport("user32.dll")]public static extern bool PostMessage(IntPtr h,uint m,IntPtr w,IntPtr l);
}
'@
[void][Latency]::SetProcessDPIAware()
$handle=(Get-Process -Id $AppPid).MainWindowHandle
if(!$handle -or [Latency]::GetForegroundWindow() -ne $handle){throw 'Owned fixture must be foreground'}
$dpi=[Latency]::GetDpiForWindow($handle)/96.0
$origin=New-Object Latency+P;[void][Latency]::ClientToScreen($handle,[ref]$origin)
$stripWidth=[int]($Width*.45*$dpi)
$bitmap=[Drawing.Bitmap]::new($stripWidth,1);$graphics=[Drawing.Graphics]::FromImage($bitmap)
function Read-Marker {
 $graphics.CopyFromScreen([int]($origin.x+$X*$dpi),[int]($origin.y+($Y+$Height*.1)*$dpi),0,0,$bitmap.Size)
 $code=0
 for($bit=0;$bit -lt 8;$bit++){$p=$bitmap.GetPixel([Math]::Min($stripWidth-1,[int](($bit+.5)*$stripWidth/8)),0);$value=($p.R+$p.G+$p.B)/3;if($value -gt 195){$code=$code -bor (1 -shl $bit)}elseif($value -gt 60){return -1}}
 return $code
}
$clock=[Diagnostics.Stopwatch]::StartNew();$rows=@();$samples=@()
try{
 for($trial=0;$trial -lt $Count;$trial++){
  if([Latency]::GetForegroundWindow() -ne $handle){throw 'Foreground changed; refusing background samples'}
  $before=Read-Marker;if($before -lt 0){throw 'Initial owned marker is invalid'}
  $px=[int](($X+$Width*$(if($Mode-eq 'hover'){if($trial%2-eq 0){.85}else{.15}}else{.5}))*$dpi)
  $py=[int](($Y+$Height*$(if($Mode-eq 'hover'){.2}else{.7}))*$dpi)
  $screen=New-Object Latency+P;$screen.x=$px;$screen.y=$py;[void][Latency]::ClientToScreen($handle,[ref]$screen)
  $start=$clock.Elapsed.TotalMilliseconds;$at=[DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds()
  [void][Latency]::SetCursorPos($screen.x,$screen.y)
  if($Mode-eq 'hover'){[void][Latency]::PostMessage($handle,0x200,[IntPtr]0,[IntPtr](($py-shl 16)-bor($px-band 65535)))}else{$delta=if($trial%2-eq 0){-120}else{120};[void][Latency]::PostMessage($handle,0x20A,[IntPtr]($delta-shl 16),[IntPtr](($screen.y-shl 16)-bor($screen.x-band 65535)))}
  $visible=$null;$after=$before;$last=$start;$gaps=@();$backwardSamples=0
  while($clock.Elapsed.TotalMilliseconds-$start -lt 750){$now=$clock.Elapsed.TotalMilliseconds;$gaps+=($now-$last);$last=$now;$code=Read-Marker;if($code-ge 0){$delta=($code-$before+256)%256;if($delta-ge 128){$backwardSamples++}elseif($delta-gt 0){$after=$code;$visible=$clock.Elapsed.TotalMilliseconds-$start;break}};Start-Sleep -Milliseconds 8}
  $rows+=@{trial=$trial;kind=$Mode;eventAt=$at;before=$before;after=$after;visibleMs=$visible;backwardSamples=$backwardSamples;maxSampleGap=($gaps|Measure-Object -Maximum).Maximum}
  $remaining=450-($clock.Elapsed.TotalMilliseconds-$start);if($remaining-gt 0){Start-Sleep -Milliseconds ([int]$remaining)}
 }
 $rows|ConvertTo-Json -Compress
}finally{$graphics.Dispose();$bitmap.Dispose()}

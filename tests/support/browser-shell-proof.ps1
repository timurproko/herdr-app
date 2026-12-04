# Opt-in native proof only: briefly show and cancel the real Alt-Tab UI, never choose a window.
param([Parameter(Mandatory=$true)][string]$Root)
$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.Drawing
Add-Type -AssemblyName System.Windows.Forms
Add-Type @'
using System;using System.Runtime.InteropServices;public class BrowserShellProof {
 [DllImport("user32.dll")]public static extern bool SetProcessDpiAwarenessContext(IntPtr context);
 [DllImport("user32.dll")]public static extern void keybd_event(byte key,byte scan,uint flags,UIntPtr extra);
 [DllImport("user32.dll")]public static extern IntPtr GetForegroundWindow();
}
'@
[void][BrowserShellProof]::SetProcessDpiAwarenessContext([IntPtr](-4))
function Shot([string]$name,[Drawing.Rectangle]$bounds){
 $image=New-Object Drawing.Bitmap($bounds.Width,$bounds.Height);$g=[Drawing.Graphics]::FromImage($image)
 try{$g.CopyFromScreen($bounds.Location,[Drawing.Point]::Empty,$bounds.Size);$image.Save((Join-Path $Root $name),[Drawing.Imaging.ImageFormat]::Png)}finally{$g.Dispose();$image.Dispose()}
}
$screen=[Windows.Forms.Screen]::PrimaryScreen.Bounds;$before=[BrowserShellProof]::GetForegroundWindow().ToInt64()
Shot 'taskbar-during.png' ([Drawing.Rectangle]::new($screen.Left,$screen.Bottom-100,$screen.Width,100))
try {
 [BrowserShellProof]::keybd_event(18,0,0,[UIntPtr]::Zero)
 [BrowserShellProof]::keybd_event(9,0,0,[UIntPtr]::Zero);[BrowserShellProof]::keybd_event(9,0,2,[UIntPtr]::Zero)
 Start-Sleep -Milliseconds 500
 Shot 'alt-tab-during.png' $screen
} finally {
 [BrowserShellProof]::keybd_event(27,0,0,[UIntPtr]::Zero);[BrowserShellProof]::keybd_event(27,0,2,[UIntPtr]::Zero)
 [BrowserShellProof]::keybd_event(18,0,2,[UIntPtr]::Zero)
}
Start-Sleep -Milliseconds 250
@{recorded=$true;foregroundBefore=$before;foregroundAfter=[BrowserShellProof]::GetForegroundWindow().ToInt64()}|ConvertTo-Json -Compress

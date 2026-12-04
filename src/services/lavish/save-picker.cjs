module.exports=String.raw`$ErrorActionPreference='Stop'
[Console]::OutputEncoding=New-Object System.Text.UTF8Encoding($false)
Add-Type -AssemblyName System.Windows.Forms
$owner=New-Object System.Windows.Forms.Form
$owner.TopMost=$true;$owner.ShowInTaskbar=$false;$owner.Opacity=0
$picker=New-Object System.Windows.Forms.SaveFileDialog
$picker.Filter='HTML (*.html)|*.html';$picker.FileName='artifact.export.html';$picker.OverwritePrompt=$true
try {$owner.Show();if($picker.ShowDialog($owner) -eq [System.Windows.Forms.DialogResult]::OK){ConvertTo-Json -Compress -InputObject $picker.FileName}else{'null'}}finally{$picker.Dispose();$owner.Close();$owner.Dispose()}`;

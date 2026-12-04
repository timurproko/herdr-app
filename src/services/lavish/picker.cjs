// Fixed GUI-local picker. No caller expressions, paths or script fragments.
module.exports=String.raw`$ErrorActionPreference='Stop'
[Console]::OutputEncoding=New-Object System.Text.UTF8Encoding($false)
Add-Type -AssemblyName System.Windows.Forms
$owner=New-Object System.Windows.Forms.Form
$owner.TopMost=$true
$owner.ShowInTaskbar=$false
$owner.Opacity=0
$picker=New-Object System.Windows.Forms.OpenFileDialog
$picker.Filter='Images (*.png;*.jpg;*.jpeg;*.webp)|*.png;*.jpg;*.jpeg;*.webp'
$picker.Multiselect=$true
$picker.CheckFileExists=$true
$picker.Title='Attach images to this Lavish review'
try {
 $owner.Show()
 if($picker.ShowDialog($owner) -eq [System.Windows.Forms.DialogResult]::OK){ConvertTo-Json -Compress -InputObject @($picker.FileNames)}else{'[]'}
} finally {$picker.Dispose();$owner.Close();$owner.Dispose()}`;

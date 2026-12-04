param([string]$Startup,[string]$Ready,[string]$Expected)
Add-Type -AssemblyName System.Drawing
function Sample([string]$File) {
  $image = [Drawing.Bitmap]::new($File)
  try { $p=$image.GetPixel([int]($image.Width/2),[int]($image.Height/2)); return ('#{0:x2}{1:x2}{2:x2}' -f $p.R,$p.G,$p.B) }
  finally { $image.Dispose() }
}
$before=Sample $Startup; $after=Sample $Ready
@{startup=$before;ready=$after;theme=$Expected;same=($before -eq $after)} | ConvertTo-Json -Compress

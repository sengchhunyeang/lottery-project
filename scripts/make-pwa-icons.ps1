# Makes the test PWA icons in public/icons with Windows' built-in System.Drawing.
# Run from the project folder (Windows PowerShell):
#   powershell -ExecutionPolicy Bypass -File scripts/make-pwa-icons.ps1
# Change $Text / $Bg / $Fg below to make your own, or replace the PNGs with
# real artwork of the same sizes.

Add-Type -AssemblyName System.Drawing

$Text = [string]::Concat([char]0x1785, [char]0x17B6, [char]0x1794)   # Khmer for "chap" (the shop's name)
$Bg   = [System.Drawing.ColorTranslator]::FromHtml('#7FBA00')  # theme_color (--color-brand)
$Fg   = [System.Drawing.Color]::White
$Font = 'Khmer UI'
$Out  = Join-Path $PSScriptRoot '..\public\icons'
New-Item -ItemType Directory -Force $Out | Out-Null

# size: pixels. rounded: transparent rounded corners ("any" icons).
# textScale: text height relative to the icon; maskable icons keep the
# drawing inside the middle 80% (the "safe zone") because Android crops them.
function New-Icon([int]$size, [string]$file, [bool]$rounded, [double]$textScale) {
  $bmp = New-Object System.Drawing.Bitmap $size, $size
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.SmoothingMode = 'AntiAlias'
  $g.TextRenderingHint = 'AntiAliasGridFit'
  $g.Clear([System.Drawing.Color]::Transparent)

  $brush = New-Object System.Drawing.SolidBrush $Bg
  if ($rounded) {
    $r = [int]($size * 0.22)
    $path = New-Object System.Drawing.Drawing2D.GraphicsPath
    $path.AddArc(0, 0, $r, $r, 180, 90)
    $path.AddArc($size - $r - 1, 0, $r, $r, 270, 90)
    $path.AddArc($size - $r - 1, $size - $r - 1, $r, $r, 0, 90)
    $path.AddArc(0, $size - $r - 1, $r, $r, 90, 90)
    $path.CloseFigure()
    $g.FillPath($brush, $path)
  } else {
    $g.FillRectangle($brush, 0, 0, $size, $size)
  }

  $font = New-Object System.Drawing.Font $Font, ([single]($size * $textScale)), ([System.Drawing.FontStyle]::Bold), ([System.Drawing.GraphicsUnit]::Pixel)
  $fmt = New-Object System.Drawing.StringFormat
  $fmt.Alignment = 'Center'
  $fmt.LineAlignment = 'Center'
  $rect = New-Object System.Drawing.RectangleF 0, ([single]($size * 0.02)), $size, $size
  $g.DrawString($Text, $font, (New-Object System.Drawing.SolidBrush $Fg), $rect, $fmt)

  $bmp.Save((Join-Path $Out $file), [System.Drawing.Imaging.ImageFormat]::Png)
  $g.Dispose(); $bmp.Dispose()
  Write-Output "public/icons/$file"
}

New-Icon 192 'icon-192.png'          $true  0.34
New-Icon 512 'icon-512.png'          $true  0.34
New-Icon 512 'icon-maskable-512.png' $false 0.26
New-Icon 180 'apple-touch-icon.png'  $false 0.30  # iOS rounds the corners itself
New-Icon 32  'favicon-32.png'        $true  0.36

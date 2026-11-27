# Regenerates the Android app icons and splash screens from the MJ logo.
# Every existing PNG under android/app/src/main/res is redrawn at its current size.
#
#   powershell -ExecutionPolicy Bypass -File scripts/generate-android-icons.ps1
#   powershell -ExecutionPolicy Bypass -File scripts/generate-android-icons.ps1 -Logo path\to\logo.png
#
# The logo should be a square PNG with a transparent background.
param(
  [string]$Logo = (Join-Path $PSScriptRoot "..\public\pwa-512x512.png"),
  [string]$ResDir = (Join-Path $PSScriptRoot "..\android\app\src\main\res"),
  [string]$Background = "#FFFFFF"
)

$ErrorActionPreference = "Stop"
Add-Type -AssemblyName System.Drawing

$Logo = (Resolve-Path $Logo).Path
$ResDir = (Resolve-Path $ResDir).Path
$bgColor = [System.Drawing.ColorTranslator]::FromHtml($Background)

# Trim the logo to its visible pixels so sizing is based on the mark, not its padding
function Get-TrimmedLogo([string]$path) {
  $src = New-Object System.Drawing.Bitmap $path
  $rect = New-Object System.Drawing.Rectangle 0, 0, $src.Width, $src.Height
  $data = $src.LockBits($rect, [System.Drawing.Imaging.ImageLockMode]::ReadOnly,
    [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $bytes = New-Object byte[] ($data.Stride * $src.Height)
  [System.Runtime.InteropServices.Marshal]::Copy($data.Scan0, $bytes, 0, $bytes.Length)
  $src.UnlockBits($data)

  $minX = $src.Width; $minY = $src.Height; $maxX = -1; $maxY = -1
  for ($y = 0; $y -lt $src.Height; $y++) {
    $row = $y * $data.Stride
    for ($x = 0; $x -lt $src.Width; $x++) {
      if ($bytes[$row + $x * 4 + 3] -gt 16) {
        if ($x -lt $minX) { $minX = $x }
        if ($x -gt $maxX) { $maxX = $x }
        if ($y -lt $minY) { $minY = $y }
        if ($y -gt $maxY) { $maxY = $y }
      }
    }
  }
  if ($maxX -lt 0) { throw "Logo is fully transparent: $path" }

  $crop = New-Object System.Drawing.Rectangle $minX, $minY, ($maxX - $minX + 1), ($maxY - $minY + 1)
  $trimmed = $src.Clone($crop, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $src.Dispose()
  return $trimmed
}

function New-Graphics([System.Drawing.Bitmap]$bmp) {
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
  $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
  $g.CompositingQuality = [System.Drawing.Drawing2D.CompositingQuality]::HighQuality
  return $g
}

# Draws the logo centred, scaled to fit a box of $fraction x the canvas's shorter side.
# With -Circle, $fraction is a circle's diameter instead and the logo's corners must fit
# inside it (launchers and the Android 12+ splash crop icons to a circle).
function Add-Logo($g, [int]$w, [int]$h, [double]$fraction, [switch]$Circle) {
  $box = [Math]::Min($w, $h) * $fraction
  if ($Circle) {
    $diagonal = [Math]::Sqrt([Math]::Pow($script:logoImg.Width, 2) + [Math]::Pow($script:logoImg.Height, 2))
    $scale = $box / $diagonal
  } else {
    $scale = [Math]::Min($box / $script:logoImg.Width, $box / $script:logoImg.Height)
  }
  $lw = $script:logoImg.Width * $scale
  $lh = $script:logoImg.Height * $scale
  $g.DrawImage($script:logoImg, [single](($w - $lw) / 2), [single](($h - $lh) / 2), [single]$lw, [single]$lh)
}

function Save-Png([System.Drawing.Bitmap]$bmp, [string]$path) {
  $tmp = "$path.tmp"
  $bmp.Save($tmp, [System.Drawing.Imaging.ImageFormat]::Png)
  $bmp.Dispose()
  Move-Item -Force $tmp $path
}

function New-RoundedRectPath([single]$x, [single]$y, [single]$w, [single]$h, [single]$r) {
  $p = New-Object System.Drawing.Drawing2D.GraphicsPath
  $d = $r * 2
  $p.AddArc($x, $y, $d, $d, 180, 90)
  $p.AddArc($x + $w - $d, $y, $d, $d, 270, 90)
  $p.AddArc($x + $w - $d, $y + $h - $d, $d, $d, 0, 90)
  $p.AddArc($x, $y + $h - $d, $d, $d, 90, 90)
  $p.CloseFigure()
  return $p
}

$script:logoImg = Get-TrimmedLogo $Logo
$count = 0

Get-ChildItem $ResDir -Recurse -Filter *.png | ForEach-Object {
  $file = $_
  $existing = [System.Drawing.Image]::FromFile($file.FullName)
  $w = $existing.Width; $h = $existing.Height
  $existing.Dispose()

  $bmp = New-Object System.Drawing.Bitmap $w, $h, ([System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $g = New-Graphics $bmp
  $g.Clear([System.Drawing.Color]::Transparent)
  $brush = New-Object System.Drawing.SolidBrush $bgColor

  switch -Regex ($file.Name) {
    '^ic_launcher_foreground\.png$' {
      # Adaptive icon layer (108dp): launchers and the splash can crop it to the
      # centre 66dp circle (0.61), so keep the whole mark inside that
      Add-Logo $g $w $h 0.58 -Circle
    }
    '^ic_launcher_round\.png$' {
      $g.FillEllipse($brush, 0, 0, $w - 1, $h - 1)
      Add-Logo $g $w $h 0.86 -Circle
    }
    '^ic_launcher\.png$' {
      # Pre-Android 8 launchers show this as-is
      $path = New-RoundedRectPath 0 0 ($w - 1) ($h - 1) ($w * 0.18)
      $g.FillPath($brush, $path)
      Add-Logo $g $w $h 0.76
    }
    '^splash\.png$' {
      $g.Clear($bgColor)
      Add-Logo $g $w $h 0.42
    }
    default {
      $g.Dispose(); $brush.Dispose(); $bmp.Dispose()
      Write-Host "skipped  $($file.FullName.Substring($ResDir.Length + 1))"
      return
    }
  }

  $g.Dispose(); $brush.Dispose()
  Save-Png $bmp $file.FullName
  $script:count++
  Write-Host ("wrote    {0} ({1}x{2})" -f $file.FullName.Substring($ResDir.Length + 1), $w, $h)
}

$script:logoImg.Dispose()
Write-Host "Done: $count images regenerated from $Logo"

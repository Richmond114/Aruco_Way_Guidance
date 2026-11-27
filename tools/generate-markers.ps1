# Generate missing PNGs from the exact ARUCO dictionary shipped with this app.
# Windows PowerShell / System.Drawing; no Python or package installation needed.
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing
$base = Split-Path -Parent $PSScriptRoot
$vendor = [IO.File]::ReadAllText((Join-Path $base 'vendor/aruco.js'))
$match = [regex]::Match($vendor, '(?s)ARUCO:\s*\{.*?codeList:\s*\[([^\]]+)\]')
if (!$match.Success) { throw 'ARUCO dictionary not found' }
$codes = $match.Groups[1].Value.Split(',')
$black = [Drawing.Brushes]::Black
$font = [Drawing.Font]::new('Arial', 32, [Drawing.FontStyle]::Regular, [Drawing.GraphicsUnit]::Pixel)
function Paint-Marker($graphics, [int]$id, [int]$x, [int]$y, [int]$side) {
    $code = [Convert]::ToInt32($codes[$id].Trim().Substring(2), 16)
    for ($row = 0; $row -lt 7; $row++) {
        for ($col = 0; $col -lt 7; $col++) {
            $border = $row -eq 0 -or $row -eq 6 -or $col -eq 0 -or $col -eq 6
            $white = !$border -and (($code -shr (24 - (($row - 1) * 5 + $col - 1))) -band 1)
            if (!$white) {
                $left = [int][Math]::Ceiling($col * $side / 7.0)
                $top = [int][Math]::Ceiling($row * $side / 7.0)
                $right = [int][Math]::Ceiling(($col + 1) * $side / 7.0)
                $bottom = [int][Math]::Ceiling(($row + 1) * $side / 7.0)
                $graphics.FillRectangle($black, $x + $left, $y + $top, $right - $left, $bottom - $top)
            }
        }
    }
}
function Pixels([double]$mm) { return [int][Math]::Round($mm * 300 / 25.4) }
try {
    foreach ($dir in @('markers', 'print_sheets')) {
        [IO.Directory]::CreateDirectory((Join-Path $base $dir)) | Out-Null
    }
    for ($id = 0; $id -lt 20; $id++) {
        $path = Join-Path $base "markers/marker_$id.png"
        if (!(Test-Path -LiteralPath $path)) {
            $bitmap = [Drawing.Bitmap]::new(1000, 1000)
            $graphics = [Drawing.Graphics]::FromImage($bitmap)
            try {
                $graphics.Clear([Drawing.Color]::White)
                Paint-Marker $graphics $id 100 100 800
                $bitmap.Save($path, [Drawing.Imaging.ImageFormat]::Png)
            } finally { $graphics.Dispose(); $bitmap.Dispose() }
        }
        $path = Join-Path $base "print_sheets/marker_${id}_A4.png"
        if (!(Test-Path -LiteralPath $path)) {
            $bitmap = [Drawing.Bitmap]::new((Pixels 210), (Pixels 297))
            $bitmap.SetResolution(300, 300)
            $graphics = [Drawing.Graphics]::FromImage($bitmap)
            try {
                $graphics.Clear([Drawing.Color]::White)
                $label = if ($id -ge 12) { 'RESERVED - no navigation location' } else { 'Route marker' }
                $graphics.DrawString("ArUco ID $id | $label", $font, $black, 118, 118)
                $graphics.DrawString('Print at 100% / actual size. Sizes = black square side.', $font, $black, 118, 180)
                $x = Pixels 10; $y = Pixels 32; $rowHeight = 0
                foreach ($mm in @(30,40,50,60,80)) {
                    $side = Pixels $mm; $quiet = Pixels 5; $outer = $side + 2 * $quiet
                    if ($x + $outer -gt (Pixels 200)) { $x = Pixels 10; $y += $rowHeight + (Pixels 6); $rowHeight = 0 }
                    Paint-Marker $graphics $id ($x + $quiet) ($y + $quiet) $side
                    $graphics.DrawString("$mm x $mm mm", $font, $black, $x, ($y + $outer))
                    $rowHeight = [Math]::Max($rowHeight, $outer + (Pixels 8))
                    $x += $outer + (Pixels 6)
                }
                $pen = [Drawing.Pen]::new([Drawing.Color]::Black, 3)
                try {
                    $x = Pixels 10; $y = Pixels 283
                    $graphics.DrawLine($pen, $x, $y, ($x + (Pixels 50)), $y)
                    foreach ($end in @($x, ($x + (Pixels 50)))) { $graphics.DrawLine($pen, $end, ($y - 18), $end, ($y + 18)) }
                    $graphics.DrawString('50 mm print-scale check', $font, $black, ($x + (Pixels 54)), ($y - 24))
                } finally { $pen.Dispose() }
                $bitmap.Save($path, [Drawing.Imaging.ImageFormat]::Png)
            } finally { $graphics.Dispose(); $bitmap.Dispose() }
        }
    }
} finally { $font.Dispose() }
Write-Output 'Ready: ID 0-19 marker PNGs and A4 sheets. Existing files preserved.'

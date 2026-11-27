$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing
$base = Split-Path -Parent $PSScriptRoot
function Read-Cells($bitmap, [double]$x, [double]$y, [double]$side) {
    $cells = @()
    for ($r = 0; $r -lt 7; $r++) {
        for ($c = 0; $c -lt 7; $c++) {
            $pixel = $bitmap.GetPixel([int]($x + ($c + 0.5) * $side / 7), [int]($y + ($r + 0.5) * $side / 7))
            $cells += [int]($pixel.R -ge 128)
        }
    }
    return ,$cells
}
$result = @()
for ($id = 0; $id -lt 20; $id++) {
    $bitmap = [Drawing.Bitmap]::new((Join-Path $base "markers/marker_$id.png"))
    try {
        if ($bitmap.Width -ne 1000 -or $bitmap.Height -ne 1000) { throw "Wrong marker size: $id" }
        if ($bitmap.GetPixel(50,50).R -ne 255 -or $bitmap.GetPixel(100,100).R -ne 0) { throw "Wrong quiet zone: $id" }
        $result += @{id=$id;kind='marker';cells=(Read-Cells $bitmap 100 100 800)}
    } finally { $bitmap.Dispose() }
    $bitmap = [Drawing.Bitmap]::new((Join-Path $base "print_sheets/marker_${id}_A4.png"))
    try {
        if ($bitmap.Width -ne 2480 -or $bitmap.Height -ne 3508) { throw "Wrong A4 size: $id" }
        if ([Math]::Abs($bitmap.HorizontalResolution - 300) -gt 1) { throw "Wrong DPI: $id" }
        # Independent expected packing positions in mm, matching the existing A4 format.
        foreach ($cell in @(@(10,32,30),@(56,32,40),@(112,32,50),@(10,106,60),@(86,106,80))) {
            $x = [Math]::Round($cell[0]*300/25.4)+[Math]::Round(5*300/25.4)
            $y = [Math]::Round($cell[1]*300/25.4)+[Math]::Round(5*300/25.4)
            $side = [Math]::Round($cell[2]*300/25.4)
            $result += @{id=$id;kind='A4';cells=(Read-Cells $bitmap $x $y $side)}
        }
    } finally { $bitmap.Dispose() }
}
ConvertTo-Json -InputObject $result -Depth 4 -Compress

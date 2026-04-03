# Create a proper Windows ICO file with multiple sizes
Add-Type -AssemblyName System.Drawing

# Create bitmaps for different icon sizes
$sizes = @(16, 32, 48, 64, 128, 256)
$bitmaps = @()

foreach ($size in $sizes) {
    $bitmap = New-Object System.Drawing.Bitmap($size, $size)
    $graphics = [System.Drawing.Graphics]::FromImage($bitmap)
    $graphics.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
    $graphics.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    
    # Background - Yellow sticky note color
    $bgColor = [System.Drawing.Color]::FromArgb(254, 243, 199)
    $graphics.Clear($bgColor)
    
    # Folded corner (darker yellow)
    $foldColor = [System.Drawing.Color]::FromArgb(253, 230, 138)
    $foldPoints = @(
        [System.Drawing.Point]::new($size * 0.75, 0),
        [System.Drawing.Point]::new($size, 0),
        [System.Drawing.Point]::new($size, $size * 0.25)
    )
    $graphics.FillPolygon([System.Drawing.SolidBrush]::new($foldColor), $foldPoints)
    
    # Text lines
    $lineColor = [System.Drawing.Color]::FromArgb(146, 64, 14)
    $pen = [System.Drawing.Pen]::new($lineColor, [Math]::Max(1, $size * 0.03))
    $pen.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
    $pen.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
    
    $lineY = @(0.35, 0.5, 0.65)
    foreach ($y in $lineY) {
        $graphics.DrawLine($pen, $size * 0.15, $size * $y, $size * 0.7, $size * $y)
    }
    
    # Checkmark
    $checkColor = [System.Drawing.Color]::FromArgb(16, 185, 129)
    $checkPen = [System.Drawing.Pen]::new($checkColor, [Math]::Max(2, $size * 0.04))
    $checkPen.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
    $checkPen.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
    
    $graphics.DrawLine($checkPen, $size * 0.75, $size * 0.45, $size * 0.85, $size * 0.55)
    $graphics.DrawLine($checkPen, $size * 0.85, $size * 0.55, $size * 0.95, $size * 0.35)
    
    # Border
    $borderColor = [System.Drawing.Color]::FromArgb(251, 191, 36)
    $borderPen = [System.Drawing.Pen]::new($borderColor, [Math]::Max(1, $size * 0.02))
    $graphics.DrawRectangle($borderPen, 0, 0, $size - 1, $size - 1)
    
    $graphics.Dispose()
    $bitmaps += $bitmap
}

# Save as ICO using a simple approach - just save the 256x256 version as PNG for now
# and let Tauri handle it
$bitmaps[-1].Save("icon.png", [System.Drawing.Imaging.ImageFormat]::Png)

# Clean up
foreach ($bmp in $bitmaps) {
    $bmp.Dispose()
}

Write-Host "Created icon.png (256x256)"
Write-Host "Note: For proper .ico file, please use an icon converter tool"
Write-Host "or run: npm run tauri icon /path/to/source.png"

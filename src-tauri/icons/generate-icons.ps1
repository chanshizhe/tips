# Generate simple icon files for Tauri app
# This creates basic PNG files that can be used as icons

Add-Type -AssemblyName System.Drawing

function Create-IconImage {
    param($size, $outputPath)
    
    $bitmap = New-Object System.Drawing.Bitmap($size, $size)
    $graphics = [System.Drawing.Graphics]::FromImage($bitmap)
    $graphics.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
    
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
    $pen = [System.Drawing.Pen]::new($lineColor, [Math]::Max(2, $size * 0.02))
    $pen.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
    $pen.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
    
    $lineY = @(0.35, 0.5, 0.65)
    foreach ($y in $lineY) {
        $graphics.DrawLine($pen, $size * 0.15, $size * $y, $size * 0.7, $size * $y)
    }
    
    # Checkmark
    $checkColor = [System.Drawing.Color]::FromArgb(16, 185, 129)
    $checkPen = [System.Drawing.Pen]::new($checkColor, [Math]::Max(3, $size * 0.03))
    $checkPen.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
    $checkPen.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
    
    $graphics.DrawLine($checkPen, $size * 0.75, $size * 0.45, $size * 0.85, $size * 0.55)
    $graphics.DrawLine($checkPen, $size * 0.85, $size * 0.55, $size * 0.95, $size * 0.35)
    
    # Border
    $borderColor = [System.Drawing.Color]::FromArgb(251, 191, 36)
    $borderPen = [System.Drawing.Pen]::new($borderColor, [Math]::Max(2, $size * 0.015))
    $graphics.DrawRectangle($borderPen, 0, 0, $size - 1, $size - 1)
    
    $bitmap.Save($outputPath, [System.Drawing.Imaging.ImageFormat]::Png)
    $graphics.Dispose()
    $bitmap.Dispose()
    
    Write-Host "Created: $outputPath (${size}x${size})"
}

# Generate icons
Create-IconImage -size 32 -outputPath "32x32.png"
Create-IconImage -size 128 -outputPath "128x128.png"
Create-IconImage -size 256 -outputPath "128x128@2x.png"
Create-IconImage -size 256 -outputPath "icon.ico"

Write-Host "Icon generation complete!"

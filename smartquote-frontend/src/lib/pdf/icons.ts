// Puppeteer PDF generation only embeds the WOFF subset in embedded-fonts.ts, whose
// unicode-range excludes the Dingbats block (U+2700-27BF) — a bare "✓"/"✗" character
// (literal or as an HTML numeric entity) renders blank in the exported PDF even though
// it shows fine in the live browser preview. Use inline SVG strokes instead.
export function checkIcon(color: string, size = 13): string {
    return `<svg viewBox="0 0 16 16" width="${size}" height="${size}" fill="none" style="flex-shrink:0;"><path d="M3 8.5l3.2 3.2L13 4.5" stroke="${color}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`
}

export function xIcon(color: string, size = 13): string {
    return `<svg viewBox="0 0 16 16" width="${size}" height="${size}" fill="none" style="flex-shrink:0;"><path d="M4 4l8 8M12 4l-8 8" stroke="${color}" stroke-width="2.2" stroke-linecap="round"/></svg>`
}

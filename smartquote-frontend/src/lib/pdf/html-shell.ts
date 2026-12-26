// src/lib/pdf/html-shell.ts
// Shared document shell for all Puppeteer-rendered HTML templates.
// Centralises: DOCTYPE + html/head/body boilerplate, EMBEDDED_FONTS injection,
// @page rule generation, and orphan/widow baseline for contracts.

import { EMBEDDED_FONTS_CSS } from './embedded-fonts'

// ── HTML escaping ─────────────────────────────────────────────────────────────

/** Escapes text for safe interpolation into HTML markup and double- or single-quoted attributes. */
export function escapeHtml(value: unknown): string {
    return String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;')
}

const SAFE_INLINE_TAGS = new Set(['strong', 'b', 'em', 'i', 'u', 'br'])

/**
 * Keeps the small formatting subset supported by document editors while
 * removing attributes, scripts, images and every other HTML element.
 */
export function sanitizeInlineHtml(value: string | null | undefined): string {
    const input = String(value ?? '')
    let output = ''
    let cursor = 0

    while (cursor < input.length) {
        const opening = input.indexOf('<', cursor)
        if (opening === -1) {
            output += input.slice(cursor)
            break
        }

        output += input.slice(cursor, opening)
        const closing = input.indexOf('>', opening + 1)
        if (closing === -1) {
            output += '&lt;'
            cursor = opening + 1
            continue
        }

        const rawTag = input.slice(opening + 1, closing).trim()
        const isClosing = rawTag.startsWith('/')
        const tagBody = (isClosing ? rawTag.slice(1) : rawTag).trim()
        const tagName = tagBody.match(/^([a-z][a-z0-9]*)(?=$|[\s/>])/i)?.[1]?.toLowerCase()

        if (tagName && SAFE_INLINE_TAGS.has(tagName)) {
            output += tagName === 'br' ? '<br>' : isClosing ? `</${tagName}>` : `<${tagName}>`
        }
        cursor = closing + 1
    }

    return output
}

/** Returns an escaped URL for an href attribute, or an empty string for unsafe schemes. */
export function safeHref(value: unknown): string {
    const href = String(value ?? '').trim()
    if (!href) return ''

    if (/^(https?:|mailto:|tel:)/i.test(href) || /^\/\//.test(href) || /^\/(?!\/)/.test(href) || /^#[^\s]*$/.test(href)) {
        return escapeHtml(href)
    }
    return ''
}

/** Returns an escaped source for an img element, or an empty string for unsafe content. */
export function safeImageSrc(value: unknown): string {
    const src = String(value ?? '').trim()
    if (!src) return ''

    if (
        /^https?:\/\//i.test(src)
        || /^blob:/i.test(src)
        || /^\/(?!\/)/.test(src)
        || /^(?![a-z][a-z0-9+.-]*:)(?!\/\/)[^\s"'<>]+$/i.test(src)
        || /^data:image\/(?:png|jpe?g|gif|webp);base64,[a-z0-9+/_=-]+$/i.test(src)
    ) {
        return escapeHtml(src)
    }
    return ''
}

// ── Document shell ────────────────────────────────────────────────────────────

export interface HtmlDocumentOptions {
    title: string
    /** Raw CSS only — no <style> tags, no EMBEDDED_FONTS. */
    css: string
    body: string
    lang?: string
    /** Raw HTML inserted into <head> after the <style> block (scripts, extra styles). */
    extraHead?: string
}

export function buildHtmlDocument({
    title,
    css,
    body,
    lang = 'pl',
    extraHead = '',
}: HtmlDocumentOptions): string {
    return `<!DOCTYPE html>
<html lang="${escapeHtml(lang)}">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(title)}</title>
<style>${EMBEDDED_FONTS_CSS}${css}</style>${extraHead ? '\n' + extraHead : ''}
</head>
<body>
${body}
</body>
</html>`
}

// ── Contract helpers ──────────────────────────────────────────────────────────

export function cssString(value: string): string {
    const escaped = value.replace(/[^\p{L}\p{N} .,:/@_+·-]/gu, char => `\\${char.codePointAt(0)!.toString(16)} `)
    return `"${escaped}"`
}

export interface ContractPageRuleOptions {
    /** CSS shorthand — default: '16mm 14mm 22mm' */
    margins?: string
    /** @bottom-left content string. Omit to skip the bottom-left counter. */
    bottomLeft?: string
    /** Counter text color — default: '#94A3B8' */
    counterColor?: string
    /** Counter font-size — default: '9px' */
    counterSize?: string
}

export function buildContractPageRule({
    margins = '16mm 14mm 22mm',
    bottomLeft,
    counterColor = '#94A3B8',
    counterSize = '9px',
}: ContractPageRuleOptions = {}): string {
    const blRule = bottomLeft
        ? `@bottom-left{content:${cssString(bottomLeft)};font-size:${counterSize};color:${counterColor};font-family:'Source Sans 3',sans-serif;}`
        : ''
    return `@page{size:A4;margin:${margins};${blRule}@bottom-right{content:"Strona " counter(page) " z " counter(pages);font-size:${counterSize};color:${counterColor};font-family:'Source Sans 3',sans-serif;}}`
}

/** Baseline orphan/widow rules for contract body text. */
export const CONTRACT_ORPHANS_CSS = 'p{orphans:3;widows:3;}li{orphans:3;widows:3;}p:has(+ table),p:has(+ div > table),p:has(+ ul){break-after:avoid-page;}'

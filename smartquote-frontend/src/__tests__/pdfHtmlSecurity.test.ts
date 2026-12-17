import { describe, expect, it } from 'vitest'
import { buildDefaultContractBlocks } from '@/lib/pdf/contract-short-blocks'
import { buildContractShortHtml } from '@/lib/pdf/contract-short-html'
import { escapeHtml, safeHref, safeImageSrc, sanitizeInlineHtml } from '@/lib/pdf/html-shell'
import { buildDefaultMobileSimpleBlocks } from '@/lib/pdf/mobile-simple-blocks'
import { buildMobileSimpleHtml } from '@/lib/pdf/mobile-simple-html'

describe('PDF HTML output security', () => {
    it('escapes document text and rejects active URL schemes', () => {
        expect(escapeHtml('<img src=x onerror="boom">')).toBe('&lt;img src=x onerror=&quot;boom&quot;&gt;')
        expect(safeHref('javascript:alert(1)')).toBe('')
        expect(safeHref('data:text/html,<script>alert(1)</script>')).toBe('')
        expect(safeHref('https://example.com/a?b=1&c=2')).toBe('https://example.com/a?b=1&amp;c=2')
        expect(safeImageSrc('javascript:alert(1)')).toBe('')
        expect(safeImageSrc('data:text/html;base64,PHNjcmlwdD4=')).toBe('')
    })

    it('keeps only the supported inline formatting subset', () => {
        const html = sanitizeInlineHtml('<strong onclick="boom()">OK</strong><img src=x onerror=boom><script>bad()</script>')
        expect(html).toBe('<strong>OK</strong>bad()')
        expect(html).not.toContain('onclick')
        expect(html).not.toContain('<img')
        expect(html).not.toContain('<script')
    })

    it('renders mobile-simple user fields as inert text', () => {
        const blocks = buildDefaultMobileSimpleBlocks()
        blocks.checklist.sectionTitle = '<img src=x onerror="globalThis.pwned=1">'
        blocks.footer.websiteUrl = 'javascript:alert(1)'
        blocks.footer.linkedinUrl = 'data:text/html,<script>alert(1)</script>'

        const html = buildMobileSimpleHtml(blocks, {
            offerNumber: '<script>boom()</script>',
            userLogoUrl: 'javascript:alert(1)',
            userCompanyName: '<svg onload="boom()">',
        })

        expect(html).toContain('&lt;img src=x onerror=&quot;globalThis.pwned=1&quot;&gt;')
        expect(html).toContain('&lt;script&gt;boom()&lt;/script&gt;')
        expect(html).toContain('&lt;svg onload=&quot;boom()&quot;&gt;')
        expect(html).not.toContain('href="javascript:')
        expect(html).not.toContain('href="data:text/html')
        expect(html).not.toContain('src="javascript:')
    })

    it('sanitizes persisted rich text in the short contract', () => {
        const blocks = buildDefaultContractBlocks()
        blocks.subject.scopeItems = ['<strong class="x" onclick="boom()">Zakres</strong><script>bad()</script>']
        const html = buildContractShortHtml(blocks)

        expect(html).toContain('<strong>Zakres</strong>bad()')
        expect(html).not.toContain('onclick="boom()"')
        expect(html).not.toContain('<script>bad()</script>')
    })
})

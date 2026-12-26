import { date, dateTime, money, pdfContentDisposition, pdfImageDataUri, safePdfFilename } from '../services/pdf/helpers'

describe('PDF helpers', () => {
    it('builds safe, Unicode-aware download filenames', () => {
        expect(safePdfFilename('Oferta_1/2026\r\nInjected.pdf')).toBe('Oferta_1-2026-Injected.pdf')
        expect(pdfContentDisposition('Zażółć/1.pdf')).toContain(
            `filename="Zazo_c-1.pdf"; filename*=UTF-8''Za%C5%BC%C3%B3%C5%82%C4%87-1.pdf`,
        )
    })

    it('formats money the Polish way', () => {
        expect(money(1234567.5)).toBe('1 234 567,50 zł')
        expect(money(99, 'EUR')).toBe('99,00 EUR')
        expect(money(1000, '')).toBe('1 000,00')
    })

    it('does not print invalid numeric or date values', () => {
        expect(money(Number.NaN)).toBe('-')
        expect(money(Number.POSITIVE_INFINITY)).toBe('-')
        expect(date('not-a-date')).toBe('-')
        expect(dateTime('not-a-date')).toBe('-')
    })

    it('accepts valid PNG artwork and normalizes its data URI', () => {
        const png = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII='
        expect(pdfImageDataUri(`data:image/png;base64,${png}`)).toBe(`data:image/png;base64,${png}`)
        expect(pdfImageDataUri(png)).toBe(`data:image/png;base64,${png}`)
    })

    it('omits malformed, active and oversized artwork', () => {
        expect(pdfImageDataUri('https://internal.example/logo.png')).toBeNull()
        expect(pdfImageDataUri('data:image/svg+xml;base64,PHN2Zz48c2NyaXB0Lz48L3N2Zz4=')).toBeNull()
        expect(pdfImageDataUri('data:image/png;base64,not-base64!')).toBeNull()
        expect(pdfImageDataUri('A'.repeat(7 * 1024 * 1024))).toBeNull()
    })
})

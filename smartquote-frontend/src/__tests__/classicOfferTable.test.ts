import { describe, expect, it } from 'vitest'
import { buildClassicHtml, type ClassicOfferData } from '@/lib/pdf/classic-html'

function offerWithVariants(...variants: (string | null)[]) {
    return {
        number: 'OFF/2026/001',
        title: 'Oferta',
        status: 'DRAFT',
        currency: 'PLN',
        createdAt: '2026-01-01',
        totalNet: 100,
        totalVat: 23,
        totalGross: 123,
        client: { type: 'COMPANY', name: 'Klient' },
        user: { name: 'Firma', email: 'firma@example.test' },
        items: variants.map((variantName, index) => ({
            name: `Pozycja ${index + 1}`, quantity: 1, unit: 'szt.', unitPrice: 100, vatRate: 23,
            discount: 0, totalNet: 100, totalVat: 23, totalGross: 123, variantName,
        })),
    } as unknown as ClassicOfferData
}

const countHeaders = (html: string) => html.split('>Cena netto</th>').length - 1

describe('classic offer items table', () => {
    it('shows one header when there are no variants', () => {
        expect(countHeaders(buildClassicHtml(offerWithVariants(null, null)))).toBe(1)
    })

    it('shows a header for each variant', () => {
        expect(countHeaders(buildClassicHtml(offerWithVariants('A', 'B')))).toBe(2)
    })
})

import { describe, expect, it } from 'vitest'
import {
    isOfferTemplateType,
    offerModelFromPublic,
    offerModelFromStored,
    offerPdfFilename,
    renderOfferHtml,
    type PublicOfferRecord,
    type StoredOfferRecord,
} from '@/lib/pdf/offer-templates'
import type { OfferBlockTemplate } from '@/lib/pdf/offer-block-registry'
import { formatMoney } from '@/lib/pdf/money'

const storedOffer: StoredOfferRecord = {
    number: 'OFF/2026/007',
    title: 'Nowa strona',
    totalNet: '12300.00',
    totalGross: '15129.00',
    currency: 'PLN',
    paymentDays: 21,
    createdAt: '2026-03-01T10:00:00.000Z',
    templateType: 'universal',
    blocks: null,
    client: null,
    lead: { name: 'Jan Lead', company: 'Lead Sp. z o.o.' },
    user: { name: 'Owner', email: 'owner@example.com' },
}

const publicOffer: PublicOfferRecord = {
    number: 'OFF/2026/008',
    title: 'Sklep',
    totalNet: '1000.00',
    totalGross: '1230.00',
    currency: 'EUR',
    paymentDays: 7,
    createdAt: '2026-03-02T10:00:00.000Z',
    templateType: 'shop',
    blocks: null,
    client: { name: 'Klient', company: null },
    seller: {
        name: 'Seller',
        email: 'seller@example.com',
        company: 'Seller SA',
        website: 'https://seller.example.com',
        logo: null,
        logoLight: null,
        logoDark: null,
        avatar: null,
        phone: '+48 600 000 000',
    },
}

const ALL_TYPES: OfferBlockTemplate[] = [
    'proposal', 'shop', 'website_v2', 'website_v3', 'support', 'mobile_app', 'mobile_simple', 'universal',
]

describe('offerModelFromStored', () => {
    it('converts serialized decimal totals to numbers', () => {
        const model = offerModelFromStored(storedOffer, null)
        expect(model.totalNet).toBe(12300)
        expect(model.totalGross).toBe(15129)
    })

    it('falls back to zero for missing or malformed totals', () => {
        const model = offerModelFromStored({ ...storedOffer, totalNet: undefined, totalGross: 'n/a' }, null)
        expect(model.totalNet).toBe(0)
        expect(model.totalGross).toBe(0)
    })

    it('uses the lead as recipient when the offer has no client', () => {
        expect(offerModelFromStored(storedOffer, null).client).toEqual({ name: 'Jan Lead', company: 'Lead Sp. z o.o.' })
        expect(offerModelFromStored({ ...storedOffer, client: { name: 'Klient' } }, null).client)
            .toEqual({ name: 'Klient', company: null })
    })

    it('prefers owner settings and falls back to the offer owner when settings are unavailable', () => {
        const withoutSettings = offerModelFromStored(storedOffer, null)
        expect(withoutSettings.seller).toEqual({ name: 'Owner', email: 'owner@example.com', avatar: null })
        expect(withoutSettings.company.email).toBe('owner@example.com')

        const withSettings = offerModelFromStored(storedOffer, {
            profile: { name: 'Profile', email: 'profile@example.com', avatar: 'avatar.png' },
            companyInfo: { name: 'Firma', logo: 'logo.png', email: null },
        })
        expect(withSettings.seller).toEqual({ name: 'Profile', email: 'profile@example.com', avatar: 'avatar.png' })
        expect(withSettings.company).toMatchObject({ name: 'Firma', logo: 'logo.png', logoLight: 'logo.png', email: 'profile@example.com' })
    })
})

describe('offerModelFromPublic', () => {
    it('maps the public seller onto the shared company and seller fields', () => {
        const model = offerModelFromPublic(publicOffer)
        expect(model.totalNet).toBe(1000)
        expect(model.seller).toEqual({ name: 'Seller', email: 'seller@example.com', avatar: null })
        expect(model.company).toEqual({
            name: 'Seller SA',
            website: 'https://seller.example.com',
            logo: null,
            logoLight: null,
            logoDark: null,
            phone: '+48 600 000 000',
            email: 'seller@example.com',
        })
    })
})

describe('renderOfferHtml', () => {
    it.each(ALL_TYPES)('renders the %s template from both stored and public offers', (type) => {
        expect(renderOfferHtml(type, offerModelFromStored(storedOffer, null))).toContain('</html>')
        expect(renderOfferHtml(type, offerModelFromPublic(publicOffer))).toContain('</html>')
    })

    it('shows the stored offer total as the headline price when no override is set', () => {
        const html = renderOfferHtml('universal', offerModelFromStored(storedOffer, null))
        expect(html).toContain(`${formatMoney(12300, 'PLN')} netto`)
    })
})

describe('isOfferTemplateType', () => {
    it('accepts only Puppeteer offer templates', () => {
        for (const type of ALL_TYPES) expect(isOfferTemplateType(type)).toBe(true)
        for (const value of ['classic', 'toString', '', null, undefined, 42]) {
            expect(isOfferTemplateType(value)).toBe(false)
        }
    })
})

describe('offerPdfFilename', () => {
    it('replaces slashes in the offer number and appends the template label', () => {
        expect(offerPdfFilename('website_v2', 'OFF/2026/007')).toBe('Oferta_OFF-2026-007_strona-v2.pdf')
        expect(offerPdfFilename('mobile_simple', 'OFF/1')).toBe('Oferta_OFF-1_mobile-simple.pdf')
    })
})

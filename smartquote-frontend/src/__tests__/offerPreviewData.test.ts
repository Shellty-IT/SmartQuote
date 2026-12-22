import { describe, expect, it } from 'vitest'
import { toDocumentData, toSummaryData, type OfferIssuer, type OfferPreview } from '@/lib/pdf/offer-preview-data'
import type { CompanyInfo } from '@/types'

const offer: OfferPreview = {
    number: 'OFF/2026/001',
    title: 'Sklep',
    totalGross: 1230,
    currency: 'PLN',
    paymentDays: 14,
    createdAt: '2026-03-01T10:00:00.000Z',
    validUntil: '2026-03-31T10:00:00.000Z',
    client: { name: 'Jan Klient', company: null },
}

const company = {
    name: 'Firma', website: 'https://firma.pl', logo: 'logo.png', logoLight: null, logoDark: 'dark.png',
    phone: '123', email: 'biuro@firma.pl',
} as CompanyInfo

const issuer: OfferIssuer = { name: 'Anna', email: 'anna@firma.pl', avatar: null, company }

describe('offer preview data', () => {
    it('prefers company details over the account in the summary', () => {
        expect(toSummaryData(offer, issuer)).toMatchObject({
            offerNumber: 'OFF/2026/001',
            offerDate: '1.03.2026',
            validUntil: '31.03.2026',
            userCompanyName: 'Firma',
            userEmail: 'biuro@firma.pl',
            userLogoDarkUrl: 'dark.png',
        })
    })

    it('falls back to the account when company details are missing', () => {
        const summary = toSummaryData({ ...offer, validUntil: null }, { ...issuer, company: null })
        expect(summary).toMatchObject({ userCompanyName: 'Anna', userEmail: 'anna@firma.pl' })
        expect(summary.validUntil).toBeUndefined()
    })

    it('nests the issuer in the full document data', () => {
        expect(toDocumentData(offer, issuer).user).toMatchObject({ name: 'Anna', companyInfo: { logoDark: 'dark.png' } })
        expect(toDocumentData(offer, { ...issuer, company: null }).user.companyInfo).toBeNull()
    })
})

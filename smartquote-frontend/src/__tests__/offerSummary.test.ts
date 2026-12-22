import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { getOfferSummary } from '@/app/dashboard/offers/offer-summary'
import type { Offer } from '@/types'

function offer(overrides: Partial<Offer>): Offer {
    return {
        status: 'SENT', totalNet: 100, totalGross: 123, templateType: 'classic', blocks: null,
        validUntil: null, client: null, lead: null, invoiceSentAt: null, ...overrides,
    } as unknown as Offer
}

beforeEach(() => vi.useFakeTimers({ now: new Date('2026-05-10T12:00:00Z') }))
afterEach(() => vi.useRealTimers())

describe('getOfferSummary', () => {
    it('marks an open offer past its validity date as expired', () => {
        expect(getOfferSummary(offer({ validUntil: '2026-05-01' })).isExpired).toBe(true)
        expect(getOfferSummary(offer({ validUntil: '2026-06-01' })).isExpired).toBe(false)
        expect(getOfferSummary(offer({})).isExpired).toBe(false)
    })

    it.each(['ACCEPTED', 'REJECTED', 'EXPIRED'] as const)('does not flag %s offers as expired', status => {
        expect(getOfferSummary(offer({ status, validUntil: '2026-05-01' })).isExpired).toBe(false)
    })

    it('uses the lead as recipient when there is no client', () => {
        const lead = { name: 'Lead' } as Offer['lead']
        expect(getOfferSummary(offer({ lead })).recipient).toBe(lead)
    })
})

import { describe, expect, it } from 'vitest'
import { calculateItemTotal } from '@/app/dashboard/offers/hooks/useOfferForm'
import { emptyItem } from '@/app/dashboard/offers/new/types'

describe('calculateItemTotal', () => {
    it('keeps a zero VAT rate', () => {
        expect(calculateItemTotal({ ...emptyItem, unitPrice: 100, vatRate: 0 }))
            .toEqual({ totalNet: 100, totalVat: 0, totalGross: 100 })
    })
})

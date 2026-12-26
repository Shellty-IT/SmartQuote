import { describe, expect, it } from 'vitest'
import { fillContractClient, fillContractSeller, prepareContractItems } from '@/lib/contract-form'
import { loadDefaultContractBlocks } from '@/lib/default-templates'
import { resolveContractBlocks } from '@/lib/pdf/contract-block-registry'
import type { Client, CompanyInfo } from '@/types'

const emptyItem = {
    name: '', description: '', quantity: 1, unit: 'szt.', unitPrice: 0, vatRate: 23, discount: 0,
}

describe('contract creation payload', () => {
    it('uses the contract title for the hidden item of an HTML template', () => {
        const [item] = prepareContractItems([emptyItem], 'short', 'Umowa - Klub sportowy')
        expect(item.name).toBe('Umowa - Klub sportowy')
    })

    it('does not hide a missing item name in the classic form', () => {
        const [item] = prepareContractItems([emptyItem], 'classic', 'Umowa klasyczna')
        expect(item.name).toBe('')
    })

    it('preserves a name explicitly provided by the user or AI', () => {
        const [item] = prepareContractItems([{ ...emptyItem, name: 'Wykonanie strony WWW' }], 'short', 'Umowa')
        expect(item.name).toBe('Wykonanie strony WWW')
    })
})

describe('contract parties', () => {
    const defaults = () => loadDefaultContractBlocks()
    const company = {
        name: 'Studio Sp. z o.o.', address: 'ul. Krótka 2', postalCode: '00-001', city: 'Warszawa',
        nip: '9876543210', email: 'biuro@studio.pl', phone: '600100200', bankAccount: '12 3456',
    } as CompanyInfo
    const client = {
        type: 'COMPANY', name: 'Jan Nowak', company: 'Łąka S.A.', address: 'ul. Długa 1', postalCode: '30-001',
        city: 'Kraków', nip: '1234567890', email: 'jan@laka.pl', phone: null,
    } as Client
    const otherClient = { ...client, type: 'PERSON', name: 'Anna Lis', company: null, nip: null, email: 'anna@lis.pl' } as Client

    it('fills the seller in every template without overwriting saved data', () => {
        const blocks = defaults()
        blocks.short.parties.contractor.firmName = 'Inna Firma'

        const filled = fillContractSeller(blocks, company)

        expect(filled.short.parties.contractor.firmName).toBe('Inna Firma')
        expect(filled.short.payment.bankAccount).toBe('12 3456')
        expect(filled.sla.parties.provider.name).toBe('Studio Sp. z o.o.')
        expect(filled.sla.parties.provider.address).toBe('ul. Krótka 2, 00-001 Warszawa')
        expect(filled.mobile.payment.accountNumber).toBe('12 3456')
    })

    it('replaces the previous client but keeps manual changes', () => {
        const first = fillContractClient(defaults(), client, null)
        expect(first.dedicated.parties.client).toMatchObject({ name: 'Łąka S.A.', nip: '1234567890' })
        first.dedicated.parties.client.email = 'umowy@laka.pl'

        const second = fillContractClient(first, otherClient, client)

        expect(second.dedicated.parties.client).toMatchObject({ name: 'Anna Lis', nip: '', email: 'umowy@laka.pl' })
        expect(second.sla.parties.client.email).toBe('anna@lis.pl')
    })
})

describe('resolveContractBlocks', () => {
    it('shows the contract number unless the user typed another one', () => {
        expect(resolveContractBlocks('mobile', null, 'UMW/2026/001').header.contractNumber).toBe('UMW/2026/001')
        expect(resolveContractBlocks('mobile', { header: { contractNumber: 'A-7' } }, 'UMW/2026/001').header.contractNumber).toBe('A-7')
    })
})

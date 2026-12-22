import { afterEach, describe, expect, it, vi } from 'vitest'
import { mergeOfferBlocks, type OfferBlockTemplate } from '@/lib/pdf/offer-block-registry'
import { mergeContractBlocks, type ContractBlockTemplate } from '@/lib/pdf/contract-block-registry'
import {
    CLASSIC_OFFER_SETTINGS_KEY,
    CONTRACT_DEFAULTS_KEYS,
    loadClassicOfferSettings,
    loadDefaultContractBlocks,
    loadDefaultOfferBlocks,
    OFFER_DEFAULTS_KEYS,
} from '@/lib/default-templates'

const OFFER_TYPES = Object.keys(OFFER_DEFAULTS_KEYS) as OfferBlockTemplate[]
const CONTRACT_TYPES = Object.keys(CONTRACT_DEFAULTS_KEYS) as ContractBlockTemplate[]

function stubStorage(entries: Record<string, string> = {}) {
    vi.stubGlobal('window', {})
    vi.stubGlobal('localStorage', { getItem: (key: string) => entries[key] ?? null })
}

afterEach(() => vi.unstubAllGlobals())

describe('template block registries', () => {
    it.each(OFFER_TYPES)('fills missing and drops unknown keys in saved %s offer blocks', type => {
        const defaults = mergeOfferBlocks[type](null)
        expect(Object.keys(defaults).length).toBeGreaterThan(0)
        expect(Object.keys(mergeOfferBlocks[type]({ removedSection: { enabled: true } }))).toEqual(Object.keys(defaults))
    })

    it.each(CONTRACT_TYPES)('fills missing and drops unknown sections in saved %s contract blocks', type => {
        const defaults = mergeContractBlocks[type](null)
        expect(defaults.sections.length).toBeGreaterThan(0)
        expect(mergeContractBlocks[type]({ sections: [...defaults.sections, 'removedSection'] })).toEqual(defaults)
    })
})

describe('stored default templates', () => {
    it('returns built-in defaults for every type when nothing is stored', () => {
        stubStorage()
        const offers = loadDefaultOfferBlocks()
        const contracts = loadDefaultContractBlocks()
        for (const type of OFFER_TYPES) expect(offers[type]).toEqual(mergeOfferBlocks[type](null))
        for (const type of CONTRACT_TYPES) expect(contracts[type]).toEqual(mergeContractBlocks[type](null))
        expect(loadClassicOfferSettings()).toEqual({ paymentDays: 14, terms: '', notes: '' })
    })

    it('reads each contract type from its own key', () => {
        const stored = Object.fromEntries(CONTRACT_TYPES.map(type => {
            const blocks = mergeContractBlocks[type](null)
            return [CONTRACT_DEFAULTS_KEYS[type], JSON.stringify({ ...blocks, header: { ...blocks.header, city: type } })]
        }))
        stubStorage(stored)
        const contracts = loadDefaultContractBlocks()
        for (const type of CONTRACT_TYPES) expect(contracts[type].header.city).toBe(type)
    })

    it('keeps saved classic settings and completes the missing ones', () => {
        stubStorage({ [CLASSIC_OFFER_SETTINGS_KEY]: JSON.stringify({ paymentDays: 30 }) })
        expect(loadClassicOfferSettings()).toEqual({ paymentDays: 30, terms: '', notes: '' })
    })

    it('falls back to defaults when the stored value is not valid JSON', () => {
        stubStorage({ [OFFER_DEFAULTS_KEYS.shop]: '{broken' })
        expect(loadDefaultOfferBlocks().shop).toEqual(mergeOfferBlocks.shop(null))
    })
})

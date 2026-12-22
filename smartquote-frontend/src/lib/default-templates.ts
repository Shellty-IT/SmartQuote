import { mergeOfferBlocks, type OfferBlocks, type OfferBlockTemplate } from '@/lib/pdf/offer-block-registry'
import { mergeContractBlocks, type ContractBlocks, type ContractBlockTemplate } from '@/lib/pdf/contract-block-registry'

export const OFFER_DEFAULTS_KEYS: Record<OfferBlockTemplate, string> = {
    proposal: 'sq_default_proposal_blocks',
    shop: 'sq_default_shop_blocks',
    website_v2: 'sq_default_website_v2_blocks',
    website_v3: 'sq_default_website_v3_blocks',
    support: 'sq_default_support_blocks',
    mobile_app: 'sq_default_mobile_app_blocks',
    mobile_simple: 'sq_default_mobile_simple_blocks',
    universal: 'sq_default_universal_blocks',
}

export const CONTRACT_DEFAULTS_KEYS: Record<ContractBlockTemplate, string> = {
    short: 'sq_default_contract_short_blocks',
    services: 'sq_default_contract_services_blocks',
    dedicated: 'sq_default_contract_dedicated_blocks',
    sla: 'sq_default_contract_sla_blocks',
    mobile: 'sq_default_contract_mobile_blocks',
}

export const CLASSIC_OFFER_SETTINGS_KEY = 'sq_default_classic_settings'

export interface ClassicOfferSettings {
    paymentDays: number
    terms: string
    notes: string
}

export function mergeClassicOfferSettings(saved: unknown): ClassicOfferSettings {
    return { paymentDays: 14, terms: '', notes: '', ...(saved as Partial<ClassicOfferSettings> | null) }
}

export function readStoredTemplate(key: string): unknown {
    if (typeof window === 'undefined') return null
    try {
        return JSON.parse(localStorage.getItem(key) ?? 'null')
    } catch {
        return null
    }
}

export function storeTemplate(key: string, value: unknown): void {
    try {
        localStorage.setItem(key, JSON.stringify(value))
    } catch {
        // quota exceeded or private mode — ignore
    }
}

export function loadClassicOfferSettings(): ClassicOfferSettings {
    return mergeClassicOfferSettings(readStoredTemplate(CLASSIC_OFFER_SETTINGS_KEY))
}

export function loadDefaultOfferBlocks(): OfferBlocks {
    const load = <K extends OfferBlockTemplate>(type: K) =>
        mergeOfferBlocks[type](readStoredTemplate(OFFER_DEFAULTS_KEYS[type]))
    return {
        proposal: load('proposal'),
        shop: load('shop'),
        website_v2: load('website_v2'),
        website_v3: load('website_v3'),
        support: load('support'),
        mobile_app: load('mobile_app'),
        mobile_simple: load('mobile_simple'),
        universal: load('universal'),
    }
}

export function loadDefaultContractBlocks(): ContractBlocks {
    const load = <K extends ContractBlockTemplate>(type: K) =>
        mergeContractBlocks[type](readStoredTemplate(CONTRACT_DEFAULTS_KEYS[type]))
    return {
        short: load('short'),
        services: load('services'),
        dedicated: load('dedicated'),
        sla: load('sla'),
        mobile: load('mobile'),
    }
}

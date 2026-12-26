import { buildProposalHtml } from './proposal-html'
import { buildShopHtml } from './shop-html'
import { buildWebsiteV2Html } from './website-v2-html'
import { buildWebsiteV3Html } from './website-v3-html'
import { buildSupportHtml } from './support-html'
import { buildMobileAppHtml } from './mobile-app-html'
import { buildMobileSimpleHtml } from './mobile-simple-html'
import { buildUniversalHtml } from './universal-html'
import { mergeOfferBlocks, type OfferBlockTemplate } from './offer-block-registry'
import { formatDate } from './document-date'
import type { OfferSummaryData } from './offer-summary'

interface OfferCompany {
    name: string | null
    website: string | null
    logo: string | null
    logoLight: string | null
    logoDark: string | null
    phone: string | null
    email: string | null
}

export interface OfferTemplateModel {
    number: string
    title: string
    totalNet: number
    totalGross: number
    currency: string
    paymentDays: number
    createdAt: string
    validUntil: string | null
    blocks: unknown
    client: { name: string; company: string | null }
    seller: { name: string | null; email: string; avatar: string | null }
    company: OfferCompany
}

interface PartyRecord {
    name?: string | null
    company?: string | null
}

export interface StoredOfferRecord {
    number?: string | null
    title?: string | null
    totalNet?: unknown
    totalGross?: unknown
    currency?: string | null
    paymentDays?: number | null
    createdAt?: string | null
    validUntil?: string | null
    templateType?: string | null
    publicToken?: string | null
    blocks?: unknown
    client?: PartyRecord | null
    lead?: PartyRecord | null
    user?: { name?: string | null; email?: string | null } | null
}

export interface OwnerSettingsRecord {
    profile?: { name?: string | null; email?: string | null; avatar?: string | null } | null
    companyInfo?: Partial<Record<keyof OfferCompany, string | null>> | null
}

export interface PublicOfferRecord {
    number: string
    title: string
    totalNet?: unknown
    totalGross?: unknown
    currency?: string | null
    paymentDays?: number | null
    createdAt: string
    validUntil?: string | null
    templateType?: string | null
    blocks?: unknown
    client: PartyRecord
    seller: {
        name: string | null
        email: string
        company: string | null
        website: string | null
        logo: string | null
        logoLight?: string | null
        logoDark?: string | null
        avatar?: string | null
        phone: string | null
    }
}

function toAmount(value: unknown): number {
    const amount = Number(value ?? 0)
    return Number.isFinite(amount) ? amount : 0
}

function toClient(party: PartyRecord | null | undefined): OfferTemplateModel['client'] {
    return { name: party?.name ?? '', company: party?.company ?? null }
}

export function offerModelFromStored(offer: StoredOfferRecord, settings: OwnerSettingsRecord | null): OfferTemplateModel {
    const sellerEmail = settings?.profile?.email ?? offer.user?.email ?? ''
    const companyInfo = settings?.companyInfo
    return {
        number: offer.number ?? '',
        title: offer.title ?? '',
        totalNet: toAmount(offer.totalNet),
        totalGross: toAmount(offer.totalGross),
        currency: offer.currency ?? 'PLN',
        paymentDays: offer.paymentDays ?? 14,
        createdAt: offer.createdAt ?? new Date().toISOString(),
        validUntil: offer.validUntil ?? null,
        blocks: offer.blocks ?? null,
        client: toClient(offer.client ?? offer.lead),
        seller: {
            name: settings?.profile?.name ?? offer.user?.name ?? null,
            email: sellerEmail,
            avatar: settings?.profile?.avatar ?? null,
        },
        company: {
            name: companyInfo?.name ?? null,
            website: companyInfo?.website ?? null,
            logo: companyInfo?.logo ?? null,
            logoLight: companyInfo?.logoLight ?? companyInfo?.logo ?? null,
            logoDark: companyInfo?.logoDark ?? null,
            phone: companyInfo?.phone ?? null,
            email: companyInfo?.email ?? sellerEmail,
        },
    }
}

export function offerModelFromPublic(offer: PublicOfferRecord): OfferTemplateModel {
    const { seller } = offer
    return {
        number: offer.number,
        title: offer.title,
        totalNet: toAmount(offer.totalNet),
        totalGross: toAmount(offer.totalGross),
        currency: offer.currency ?? 'PLN',
        paymentDays: offer.paymentDays ?? 14,
        createdAt: offer.createdAt,
        validUntil: offer.validUntil ?? null,
        blocks: offer.blocks ?? null,
        client: toClient(offer.client),
        seller: { name: seller.name, email: seller.email, avatar: seller.avatar ?? null },
        company: {
            name: seller.company,
            website: seller.website,
            logo: seller.logo,
            logoLight: seller.logoLight ?? null,
            logoDark: seller.logoDark ?? null,
            phone: seller.phone,
            email: seller.email,
        },
    }
}

function toDocumentData(model: OfferTemplateModel) {
    return {
        number: model.number,
        title: model.title,
        totalNet: model.totalNet,
        totalGross: model.totalGross,
        currency: model.currency,
        paymentDays: model.paymentDays,
        createdAt: model.createdAt,
        validUntil: model.validUntil,
        blocks: model.blocks,
        client: model.client,
        user: { ...model.seller, companyInfo: model.company },
    }
}

function toSummaryData(model: OfferTemplateModel): OfferSummaryData {
    return {
        offerNumber: model.number,
        title: model.title,
        createdAt: model.createdAt,
        offerDate: formatDate(model.createdAt, 'short'),
        validUntil: model.validUntil ? formatDate(model.validUntil, 'short') : undefined,
        clientName: model.client.company || model.client.name || undefined,
        userLogoUrl: model.company.logo ?? undefined,
        userLogoDarkUrl: model.company.logoDark ?? undefined,
        userCompanyName: model.company.name ?? model.seller.name ?? undefined,
        userEmail: model.company.email ?? model.seller.email,
        userPhone: model.company.phone ?? undefined,
        userWebsite: model.company.website ?? undefined,
        totalNet: model.totalNet,
        totalGross: model.totalGross,
        currency: model.currency,
    }
}

interface OfferTemplate {
    fileLabel: string
    render: (model: OfferTemplateModel) => string
}

const OFFER_TEMPLATES: Record<OfferBlockTemplate, OfferTemplate> = {
    proposal: { fileLabel: 'propozycja', render: model => buildProposalHtml(toDocumentData(model)) },
    shop: { fileLabel: 'sklep', render: model => buildShopHtml(toDocumentData(model)) },
    website_v2: { fileLabel: 'strona-v2', render: model => buildWebsiteV2Html(toDocumentData(model)) },
    website_v3: { fileLabel: 'strona-v3', render: model => buildWebsiteV3Html(toDocumentData(model)) },
    support: {
        fileLabel: 'wsparcie',
        render: model => buildSupportHtml(mergeOfferBlocks.support(model.blocks), toSummaryData(model)),
    },
    mobile_app: {
        fileLabel: 'mobile-app',
        render: model => buildMobileAppHtml(mergeOfferBlocks.mobile_app(model.blocks), toSummaryData(model)),
    },
    mobile_simple: {
        fileLabel: 'mobile-simple',
        render: model => buildMobileSimpleHtml(mergeOfferBlocks.mobile_simple(model.blocks), toSummaryData(model)),
    },
    universal: {
        fileLabel: 'universal',
        render: model => buildUniversalHtml(mergeOfferBlocks.universal(model.blocks), toSummaryData(model)),
    },
}

export function isOfferTemplateType(value: unknown): value is OfferBlockTemplate {
    return typeof value === 'string' && Object.hasOwn(OFFER_TEMPLATES, value)
}

export function renderOfferHtml(type: OfferBlockTemplate, model: OfferTemplateModel): string {
    return OFFER_TEMPLATES[type].render(model)
}

export function offerPdfFilename(type: OfferBlockTemplate, number: string): string {
    return `Oferta_${number.replace(/\//g, '-')}_${OFFER_TEMPLATES[type].fileLabel}.pdf`
}

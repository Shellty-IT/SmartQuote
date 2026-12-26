import type { CompanyInfo } from '@/types'
import { formatDate } from './document-date'
import type { OfferSummaryData } from './offer-summary'

export interface OfferIssuer {
    name: string | null
    email: string
    avatar: string | null
    company: CompanyInfo | null
}

export interface OfferPreview {
    number: string
    title: string
    totalNet: number
    totalGross: number
    currency: string
    paymentDays: number
    createdAt: string
    validUntil?: string | null
    client: { name: string; company: string | null }
}

export function toDocumentData(offer: OfferPreview, { name, email, avatar, company }: OfferIssuer) {
    return {
        ...offer,
        user: {
            name,
            email,
            avatar,
            companyInfo: company && {
                name: company.name,
                website: company.website,
                logo: company.logo,
                logoLight: company.logoLight,
                logoDark: company.logoDark,
                phone: company.phone,
                email: company.email,
            },
        },
    }
}

export function toSummaryData(offer: OfferPreview, { name, email, company }: OfferIssuer): OfferSummaryData {
    return {
        offerNumber: offer.number,
        title: offer.title,
        createdAt: offer.createdAt,
        offerDate: formatDate(offer.createdAt, 'short'),
        validUntil: offer.validUntil ? formatDate(offer.validUntil, 'short') : undefined,
        clientName: offer.client.company || offer.client.name,
        userLogoUrl: company?.logo ?? undefined,
        userLogoDarkUrl: company?.logoDark ?? undefined,
        userCompanyName: company?.name ?? name ?? undefined,
        userEmail: company?.email ?? (email || undefined),
        userPhone: company?.phone ?? undefined,
        userWebsite: company?.website ?? undefined,
        totalNet: offer.totalNet,
        totalGross: offer.totalGross,
        currency: offer.currency,
    }
}

import type { CompanyInfo } from '@/types'

export interface OfferIssuer {
    name: string | null
    email: string
    avatar: string | null
    company: CompanyInfo | null
}

export interface OfferPreview {
    number: string
    title: string
    totalGross: number
    currency: string
    paymentDays: number
    createdAt: string
    validUntil?: string | null
    client: { name: string; company: string | null }
}

function formatDocumentDate(date: string | null | undefined): string | undefined {
    return date ? new Date(date).toLocaleDateString('pl-PL') : undefined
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

export function toSummaryData(offer: OfferPreview, { name, email, company }: OfferIssuer) {
    return {
        offerNumber: offer.number,
        offerDate: formatDocumentDate(offer.createdAt),
        validUntil: formatDocumentDate(offer.validUntil),
        clientName: offer.client.name,
        userLogoUrl: company?.logo ?? undefined,
        userLogoDarkUrl: company?.logoDark ?? undefined,
        userCompanyName: company?.name ?? name ?? undefined,
        userEmail: company?.email ?? (email || undefined),
        userPhone: company?.phone ?? undefined,
        userWebsite: company?.website ?? undefined,
    }
}

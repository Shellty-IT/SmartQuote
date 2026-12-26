import { safeHref } from './html-shell'

export interface OfferSummaryData {
    offerNumber?: string
    title?: string
    createdAt?: string
    offerDate?: string
    validUntil?: string
    clientName?: string
    userLogoUrl?: string
    userLogoDarkUrl?: string
    userCompanyName?: string
    userEmail?: string
    userPhone?: string
    userWebsite?: string
    totalNet?: number
    totalGross?: number
    currency?: string
}

export function filledOr(value: string | null | undefined, templateDefault: string, actual?: string | null): string {
    const own = value?.trim() ?? ''
    return own && own !== templateDefault ? own : actual?.trim() ?? ''
}

export function websiteHref(url: string): string {
    return !url || /^https?:\/\//i.test(url) ? url : `https://${url}`
}

export function websiteLabel(url: string): string {
    return url.replace(/^https?:\/\//i, '').replace(/\/$/, '')
}

export function externalHref(url: string): string {
    const value = url.trim()
    return value && value !== '#' ? safeHref(websiteHref(value)) : ''
}

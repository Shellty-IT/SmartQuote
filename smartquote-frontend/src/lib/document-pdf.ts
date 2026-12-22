import { contractsApi } from '@/lib/api'
import type { ContractBlockTemplate } from '@/lib/pdf/contract-block-registry'
import type { OfferBlockTemplate } from '@/lib/pdf/offer-block-registry'

export type OfferDocumentTemplate = 'classic' | OfferBlockTemplate
export type ContractDocumentTemplate = 'classic' | ContractBlockTemplate

const offerRoutes: Record<OfferDocumentTemplate, string> = {
    classic: 'classic', proposal: 'proposal', shop: 'shop', website_v2: 'website-v2', website_v3: 'website-v3',
    support: 'support', mobile_app: 'mobile-app', mobile_simple: 'mobile-simple', universal: 'universal',
}

export function normalizeOfferTemplate(value: string | null | undefined): OfferDocumentTemplate {
    return value && value in offerRoutes ? value as OfferDocumentTemplate : 'classic'
}

export function getOfferEditPath(id: string, template: string | null | undefined): string {
    return normalizeOfferTemplate(template) === 'classic'
        ? `/dashboard/offers/${id}/edit`
        : `/dashboard/offers/${id}?tab=template`
}

export function getContractEditPath(id: string, template: ContractDocumentTemplate): string {
    return template === 'classic'
        ? `/dashboard/contracts/${id}/edit`
        : `/dashboard/contracts/${id}?tab=template`
}

export async function downloadOfferDocument(id: string, template: string | null | undefined): Promise<Blob> {
    const type = normalizeOfferTemplate(template)
    const response = await fetch(`/api/offers/${id}/pdf/${offerRoutes[type]}`)
    if (!response.ok) throw new Error(`PDF generation failed: ${response.status}`)
    return response.blob()
}

export function offerFilename(number: string): string {
    return `Oferta_${number.replace(/\//g, '-')}.pdf`
}

export async function downloadContractDocument(id: string, template: ContractDocumentTemplate): Promise<Blob> {
    if (template === 'classic') return contractsApi.downloadPdf(id)
    const response = await fetch(`/api/contracts/${id}/pdf/${template}`)
    if (!response.ok) throw new Error(`PDF generation failed: ${response.status}`)
    return response.blob()
}

export function getContractHtmlPreviewUrl(id: string, template: ContractBlockTemplate): string {
    return `/api/contracts/${id}/${template}/preview`
}

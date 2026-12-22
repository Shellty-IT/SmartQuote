import {
    offerModelFromStored,
    offerPdfFilename,
    renderOfferHtml,
    type OfferTemplateModel,
    type OwnerSettingsRecord,
    type StoredOfferRecord,
} from './offer-templates'
import type { OfferBlockTemplate } from './offer-block-registry'
import { addDocumentActionLinks, publicDocumentUrl } from './document-action-links'
import { applyPdfPreviewMode } from './print-preview'
import { documentTemplateMismatch } from './template-guard'
import {
    getBackendUrl,
    requireAccessToken,
    fetchJsonOrRespond,
    buildHtmlOrRespond,
    respondWithPdf,
    htmlResponse,
} from './route-helpers'

interface RouteContext {
    params: Promise<{ id: string }>
}

interface OwnOffer {
    stored: StoredOfferRecord
    model: OfferTemplateModel
}

async function fetchOwnerSettings(url: string, init: RequestInit): Promise<OwnerSettingsRecord | null> {
    try {
        const res = await fetch(url, init)
        if (!res.ok) return null
        const { data } = (await res.json()) as { data?: OwnerSettingsRecord }
        return data ?? null
    } catch {
        return null
    }
}

async function loadOwnOffer(id: string): Promise<OwnOffer | Response> {
    const accessToken = await requireAccessToken()
    if (accessToken instanceof Response) return accessToken

    const backendUrl = getBackendUrl()
    const init: RequestInit = { headers: { Authorization: `Bearer ${accessToken}` }, cache: 'no-store' }
    const [stored, settings] = await Promise.all([
        fetchJsonOrRespond<StoredOfferRecord>(`${backendUrl}/api/offers/${id}`, init, 'Offer not found'),
        fetchOwnerSettings(`${backendUrl}/api/settings`, init),
    ])
    if (stored instanceof Response) return stored

    return { stored, model: offerModelFromStored(stored, settings) }
}

export function createOfferPdfRoute(type: OfferBlockTemplate) {
    return async (_req: Request, { params }: RouteContext): Promise<Response> => {
        const { id } = await params
        const offer = await loadOwnOffer(id)
        if (offer instanceof Response) return offer

        const mismatch = documentTemplateMismatch(offer.stored, type)
        if (mismatch) return mismatch

        return respondWithPdf(
            `${type}-pdf`,
            () => addDocumentActionLinks(
                renderOfferHtml(type, offer.model),
                publicDocumentUrl('offer', offer.stored.publicToken, 'accept'),
                'accept',
            ),
            offerPdfFilename(type, offer.model.number || id),
        )
    }
}

export function createOfferPreviewRoute(type: OfferBlockTemplate) {
    return async (_req: Request, { params }: RouteContext): Promise<Response> => {
        const { id } = await params
        const offer = await loadOwnOffer(id)
        if (offer instanceof Response) return offer

        const html = buildHtmlOrRespond(`${type}-preview`, () =>
            applyPdfPreviewMode(renderOfferHtml(type, offer.model)),
        )
        return html instanceof Response ? html : htmlResponse(html)
    }
}

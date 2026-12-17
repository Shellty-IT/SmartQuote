// src/app/api/public/offers/[token]/preview/route.ts
// Public (no auth) HTML preview for a shared offer.
// GET /api/public/offers/:token/preview  →  text/html

import { isOfferTemplateType, offerModelFromPublic, renderOfferHtml, type PublicOfferRecord } from '@/lib/pdf/offer-templates'
import { addDocumentActionLinks } from '@/lib/pdf/document-action-links'
import { applyPdfPreviewMode } from '@/lib/pdf/print-preview'
import { getBackendUrl, fetchJsonOrRespond, htmlResponse } from '@/lib/pdf/route-helpers'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

export async function GET(_req: Request, { params }: { params: Promise<{ token: string }> }) {
    const { token } = await params

    const data = await fetchJsonOrRespond<{ offer?: PublicOfferRecord }>(
        `${getBackendUrl()}/api/public/offers/${token}`,
        { cache: 'no-store' },
        'Offer not found',
    )
    if (data instanceof Response) return data
    const offer = data.offer
    if (!offer) return new Response('Offer not found', { status: 404 })
    if (!isOfferTemplateType(offer.templateType)) return new Response('Template not available', { status: 404 })

    const html = renderOfferHtml(offer.templateType, offerModelFromPublic(offer))
    return htmlResponse(applyPdfPreviewMode(addDocumentActionLinks(html, `/offer/view/${token}#accept`, 'accept')))
}

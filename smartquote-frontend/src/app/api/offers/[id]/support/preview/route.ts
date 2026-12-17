// src/app/api/offers/[id]/support/preview/route.ts
// Returns HTML for the "Wsparcie" template for in-browser preview.
// GET /api/offers/:id/support/preview → text/html

import { createOfferPreviewRoute } from '@/lib/pdf/offer-routes'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

export const GET = createOfferPreviewRoute('support')

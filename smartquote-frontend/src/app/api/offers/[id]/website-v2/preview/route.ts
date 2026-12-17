// src/app/api/offers/[id]/website-v2/preview/route.ts
// Returns raw HTML for the "Strona internetowa v2" template — for in-browser preview.
// GET /api/offers/:id/website-v2/preview → returns text/html

import { createOfferPreviewRoute } from '@/lib/pdf/offer-routes'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

export const GET = createOfferPreviewRoute('website_v2')

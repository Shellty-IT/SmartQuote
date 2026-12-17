// src/app/api/offers/[id]/shop/preview/route.ts
// Returns raw HTML for the "Sklep internetowy" template — used for in-browser preview (iframe).
// GET /api/offers/:id/shop/preview → returns text/html

import { createOfferPreviewRoute } from '@/lib/pdf/offer-routes'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

export const GET = createOfferPreviewRoute('shop')

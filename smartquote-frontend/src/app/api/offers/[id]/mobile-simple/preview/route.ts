// src/app/api/offers/[id]/mobile-simple/preview/route.ts
// Returns HTML preview for the "Aplikacja mobilna - domyślny" template.
// GET /api/offers/:id/mobile-simple/preview → text/html

import { createOfferPreviewRoute } from '@/lib/pdf/offer-routes'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

export const GET = createOfferPreviewRoute('mobile_simple')

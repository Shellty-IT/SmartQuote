// src/app/api/offers/[id]/universal/preview/route.ts
// Returns HTML preview for the "Szablon uniwersalny" template.
// GET /api/offers/:id/universal/preview → text/html

import { createOfferPreviewRoute } from '@/lib/pdf/offer-routes'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

export const GET = createOfferPreviewRoute('universal')

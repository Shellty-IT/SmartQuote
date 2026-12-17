// src/app/api/offers/[id]/mobile-app/preview/route.ts
// Returns HTML preview for the "Aplikacja mobilna - zaawansowana" template.
// GET /api/offers/:id/mobile-app/preview → text/html

import { createOfferPreviewRoute } from '@/lib/pdf/offer-routes'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

export const GET = createOfferPreviewRoute('mobile_app')

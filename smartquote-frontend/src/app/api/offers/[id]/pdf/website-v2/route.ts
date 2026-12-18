// src/app/api/offers/[id]/pdf/website-v2/route.ts
// Generates a "Strona internetowa v2" offer PDF using Puppeteer.
// GET /api/offers/:id/pdf/website-v2 → returns application/pdf

import { createOfferPdfRoute } from '@/lib/pdf/offer-routes'

export const maxDuration = 60
export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

export const GET = createOfferPdfRoute('website_v2')

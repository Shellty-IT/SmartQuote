// src/app/api/offers/[id]/pdf/website-v3/route.ts
// Generates a PDF for the "Strona internetowa v3" template using Puppeteer.
// GET /api/offers/:id/pdf/website-v3 → application/pdf

import { createOfferPdfRoute } from '@/lib/pdf/offer-routes'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'
export const maxDuration = 60

export const GET = createOfferPdfRoute('website_v3')

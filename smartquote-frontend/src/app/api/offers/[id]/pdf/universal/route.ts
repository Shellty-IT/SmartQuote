// src/app/api/offers/[id]/pdf/universal/route.ts
// Generates a PDF for the "Szablon uniwersalny" template using Puppeteer.
// GET /api/offers/:id/pdf/universal → application/pdf

import { createOfferPdfRoute } from '@/lib/pdf/offer-routes'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'
export const maxDuration = 60

export const GET = createOfferPdfRoute('universal')

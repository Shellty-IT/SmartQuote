// src/app/api/offers/[id]/pdf/support/route.ts
// Generates a PDF for the "Wsparcie" (IT Support / SLA) template using Puppeteer.
// GET /api/offers/:id/pdf/support → application/pdf

import { createOfferPdfRoute } from '@/lib/pdf/offer-routes'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'
export const maxDuration = 60

export const GET = createOfferPdfRoute('support')

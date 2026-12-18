// src/app/api/offers/[id]/pdf/mobile-simple/route.ts
// Generates a PDF for the "Aplikacja mobilna - domyślny" template using Puppeteer.
// GET /api/offers/:id/pdf/mobile-simple → application/pdf

import { createOfferPdfRoute } from '@/lib/pdf/offer-routes'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'
export const maxDuration = 60

export const GET = createOfferPdfRoute('mobile_simple')

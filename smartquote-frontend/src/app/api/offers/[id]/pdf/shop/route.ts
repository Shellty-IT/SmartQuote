// src/app/api/offers/[id]/pdf/shop/route.ts
// Generates a "Sklep internetowy" offer PDF using Puppeteer.
// GET /api/offers/:id/pdf/shop → returns application/pdf

import { createOfferPdfRoute } from '@/lib/pdf/offer-routes'

export const maxDuration = 60
export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

export const GET = createOfferPdfRoute('shop')

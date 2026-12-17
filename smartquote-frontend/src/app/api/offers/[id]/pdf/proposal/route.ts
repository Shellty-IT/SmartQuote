// src/app/api/offers/[id]/pdf/proposal/route.ts
// Generates a proposal PDF using Puppeteer.
// GET /api/offers/:id/pdf/proposal
//   → returns application/pdf

import { createOfferPdfRoute } from '@/lib/pdf/offer-routes'

export const maxDuration = 60
export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

export const GET = createOfferPdfRoute('proposal')

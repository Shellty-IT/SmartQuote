// src/app/api/contracts/[id]/pdf/short/route.ts
// Generates a PDF for the "Umowa — Krótka" contract template using Puppeteer.
// GET /api/contracts/:id/pdf/short  →  application/pdf

import { createContractPdfRoute } from '@/lib/pdf/contract-routes'

export const maxDuration = 60
export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

export const GET = createContractPdfRoute('short')

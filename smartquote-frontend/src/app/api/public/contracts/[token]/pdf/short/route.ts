// src/app/api/public/contracts/[token]/pdf/short/route.ts
// Public (no auth) PDF generation for "Umowa — Krótka" short contract template.
// GET /api/public/contracts/:token/pdf/short  →  application/pdf

import { createPublicContractPdfRoute } from '@/lib/pdf/contract-routes'

export const maxDuration = 60
export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

export const GET = createPublicContractPdfRoute('short')

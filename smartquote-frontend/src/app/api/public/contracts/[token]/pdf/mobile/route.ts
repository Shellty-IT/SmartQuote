// src/app/api/public/contracts/[token]/pdf/mobile/route.ts
// Public (no auth) PDF generation for "Aplikacja mobilna" contract template.
// GET /api/public/contracts/:token/pdf/mobile  →  application/pdf

import { createPublicContractPdfRoute } from '@/lib/pdf/contract-routes'

export const maxDuration = 60
export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

export const GET = createPublicContractPdfRoute('mobile')

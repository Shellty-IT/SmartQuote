// src/app/api/public/contracts/[token]/pdf/sla/route.ts
// Public (no auth) PDF generation for "Opieka IT" (SLA) contract template.
// GET /api/public/contracts/:token/pdf/sla  →  application/pdf

import { createPublicContractPdfRoute } from '@/lib/pdf/contract-routes'

export const maxDuration = 60
export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

export const GET = createPublicContractPdfRoute('sla')

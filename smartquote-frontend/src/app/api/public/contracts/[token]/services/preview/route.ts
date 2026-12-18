// src/app/api/public/contracts/[token]/services/preview/route.ts
// Public (no auth) HTML preview for "Sklep internetowy" contract template.
// GET /api/public/contracts/:token/services/preview  →  text/html

import { createPublicContractPreviewRoute } from '@/lib/pdf/contract-routes'

export const maxDuration = 10
export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

export const GET = createPublicContractPreviewRoute('services')

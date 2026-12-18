// src/app/api/public/contracts/[token]/short/preview/route.ts
// Public (no auth) HTML preview for "Umowa — Krótka" short contract template.
// GET /api/public/contracts/:token/short/preview  →  text/html

import { createPublicContractPreviewRoute } from '@/lib/pdf/contract-routes'

export const maxDuration = 10
export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

export const GET = createPublicContractPreviewRoute('short')

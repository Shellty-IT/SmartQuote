// src/app/api/public/contracts/[token]/mobile/preview/route.ts
// Public (no auth) HTML preview for "Aplikacja mobilna" contract template.
// GET /api/public/contracts/:token/mobile/preview  →  text/html

import { createPublicContractPreviewRoute } from '@/lib/pdf/contract-routes'

export const maxDuration = 10
export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

export const GET = createPublicContractPreviewRoute('mobile')

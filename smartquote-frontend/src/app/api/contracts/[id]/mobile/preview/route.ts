// src/app/api/contracts/[id]/mobile/preview/route.ts
// Returns raw HTML for the "Aplikacja mobilna" template — used for in-browser preview (iframe).
// GET /api/contracts/:id/mobile/preview  →  text/html

import { createContractPreviewRoute } from '@/lib/pdf/contract-routes'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

export const GET = createContractPreviewRoute('mobile')

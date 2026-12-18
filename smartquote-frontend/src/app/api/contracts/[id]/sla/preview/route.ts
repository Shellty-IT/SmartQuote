// src/app/api/contracts/[id]/sla/preview/route.ts
// Returns raw HTML for the "Opieka IT" (SLA) template — used for in-browser preview (iframe).
// GET /api/contracts/:id/sla/preview  →  text/html

import { createContractPreviewRoute } from '@/lib/pdf/contract-routes'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

export const GET = createContractPreviewRoute('sla')

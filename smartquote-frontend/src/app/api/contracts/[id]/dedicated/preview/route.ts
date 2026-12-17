// src/app/api/contracts/[id]/dedicated/preview/route.ts
// Returns raw HTML for the "System dedykowany" template — used for in-browser preview (iframe).
// GET /api/contracts/:id/dedicated/preview  →  text/html

import { createContractPreviewRoute } from '@/lib/pdf/contract-routes'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

export const GET = createContractPreviewRoute('dedicated')

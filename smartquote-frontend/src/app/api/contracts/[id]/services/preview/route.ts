// src/app/api/contracts/[id]/services/preview/route.ts
// Returns raw HTML for the "Sklep internetowy" template — used for in-browser preview (iframe).
// GET /api/contracts/:id/services/preview  →  text/html

import { createContractPreviewRoute } from '@/lib/pdf/contract-routes'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

export const GET = createContractPreviewRoute('services')

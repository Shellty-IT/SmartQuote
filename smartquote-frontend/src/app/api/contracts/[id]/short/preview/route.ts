// src/app/api/contracts/[id]/short/preview/route.ts
// Returns raw HTML for the "Umowa — Krótka" template — used for in-browser preview (iframe).
// GET /api/contracts/:id/short/preview  →  text/html

import { createContractPreviewRoute } from '@/lib/pdf/contract-routes'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

export const GET = createContractPreviewRoute('short')

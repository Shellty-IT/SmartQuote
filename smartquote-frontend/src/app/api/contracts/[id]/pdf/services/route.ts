// src/app/api/contracts/[id]/pdf/services/route.ts
// Generates a PDF for the "Sklep internetowy" contract template using Puppeteer.
// GET /api/contracts/:id/pdf/services  →  application/pdf

import { createContractPdfRoute } from '@/lib/pdf/contract-routes'

export const maxDuration = 60
export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

export const GET = createContractPdfRoute('services')

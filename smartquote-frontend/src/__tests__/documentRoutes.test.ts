import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const { getServerSession, htmlToPdfBuffer } = vi.hoisted(() => ({
    getServerSession: vi.fn(),
    htmlToPdfBuffer: vi.fn(),
}))

vi.mock('next-auth', () => ({ getServerSession }))
vi.mock('@/lib/auth', () => ({ authOptions: {} }))
vi.mock('@/lib/pdf/puppeteer', () => ({ htmlToPdfBuffer }))

import { createOfferPdfRoute, createOfferPreviewRoute } from '@/lib/pdf/offer-routes'
import { createContractPdfRoute, createPublicContractPdfRoute } from '@/lib/pdf/contract-routes'

const fetchMock = vi.fn()

function jsonResponse(body: unknown, status = 200): Response {
    return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })
}

function withId(id: string) {
    return { params: Promise.resolve({ id }) }
}

const storedOffer = {
    number: 'OFF/2026/001',
    title: 'Oferta',
    totalNet: '100.00',
    totalGross: '123.00',
    createdAt: '2026-01-01T00:00:00.000Z',
    templateType: 'universal',
    blocks: null,
    client: { name: 'Klient', company: null },
    user: { name: 'Owner', email: 'owner@example.com' },
    publicToken: null,
}

beforeEach(() => {
    vi.stubGlobal('fetch', fetchMock)
    getServerSession.mockResolvedValue({ accessToken: 'token-1' })
    htmlToPdfBuffer.mockResolvedValue(Buffer.from('%PDF-1.4'))
})

afterEach(() => {
    vi.unstubAllGlobals()
    vi.clearAllMocks()
})

describe('offer document routes', () => {
    it('rejects anonymous requests before calling the backend', async () => {
        getServerSession.mockResolvedValue(null)
        const res = await createOfferPdfRoute('universal')(new Request('http://x'), withId('o1'))
        expect(res.status).toBe(401)
        expect(fetchMock).not.toHaveBeenCalled()
    })

    it('loads the offer with the owner settings and returns a named PDF', async () => {
        fetchMock.mockImplementation(async (url: string) =>
            url.endsWith('/api/settings') ? jsonResponse({ data: { profile: null, companyInfo: null } }) : jsonResponse({ data: storedOffer }),
        )

        const res = await createOfferPdfRoute('universal')(new Request('http://x'), withId('o1'))

        expect(res.status).toBe(200)
        expect(res.headers.get('Content-Type')).toBe('application/pdf')
        expect(res.headers.get('Content-Disposition')).toContain('Oferta_OFF-2026-001_universal.pdf')
        const urls = fetchMock.mock.calls.map(([url]) => url)
        expect(urls).toEqual(expect.arrayContaining([
            expect.stringMatching(/\/api\/offers\/o1$/),
            expect.stringMatching(/\/api\/settings$/),
        ]))
        for (const [, init] of fetchMock.mock.calls) {
            expect(init.headers).toEqual({ Authorization: 'Bearer token-1' })
        }
    })

    it('refuses to render a PDF for a different stored template', async () => {
        fetchMock.mockImplementation(async (url: string) =>
            url.endsWith('/api/settings') ? jsonResponse({}, 500) : jsonResponse({ data: storedOffer }),
        )

        const res = await createOfferPdfRoute('shop')(new Request('http://x'), withId('o1'))

        expect(res.status).toBe(409)
        expect(htmlToPdfBuffer).not.toHaveBeenCalled()
    })

    it('renders previews without the template guard and tolerates missing settings', async () => {
        fetchMock.mockImplementation(async (url: string) =>
            url.endsWith('/api/settings') ? jsonResponse({}, 500) : jsonResponse({ data: storedOffer }),
        )

        const res = await createOfferPreviewRoute('shop')(new Request('http://x'), withId('o1'))

        expect(res.status).toBe(200)
        expect(res.headers.get('Content-Type')).toContain('text/html')
        expect(await res.text()).toContain('</html>')
    })

    it('maps a missing offer to 404 and other backend failures to 502', async () => {
        fetchMock.mockResolvedValue(jsonResponse({}, 404))
        expect((await createOfferPreviewRoute('shop')(new Request('http://x'), withId('o1'))).status).toBe(404)

        fetchMock.mockResolvedValue(jsonResponse({}, 500))
        expect((await createOfferPreviewRoute('shop')(new Request('http://x'), withId('o1'))).status).toBe(502)
    })
})

describe('contract document routes', () => {
    const storedContract = { number: 'UM/2026/3', templateType: 'sla', blocks: null, publicToken: 'pub-1' }

    it('returns the owner PDF named after the template', async () => {
        fetchMock.mockResolvedValue(jsonResponse({ data: storedContract }))

        const res = await createContractPdfRoute('sla')(new Request('http://x'), withId('c1'))

        expect(res.status).toBe(200)
        expect(res.headers.get('Content-Disposition')).toContain('Umowa_UM-2026-3_opieka_it.pdf')
    })

    it('refuses to render a PDF for a different stored template', async () => {
        fetchMock.mockResolvedValue(jsonResponse({ data: storedContract }))

        const res = await createContractPdfRoute('short')(new Request('http://x'), withId('c1'))

        expect(res.status).toBe(409)
    })

    it('returns 404 when the public payload has no contract', async () => {
        fetchMock.mockResolvedValue(jsonResponse({ data: {} }))

        const res = await createPublicContractPdfRoute('sla')(
            new Request('http://x'),
            { params: Promise.resolve({ token: 'pub-1' }) },
        )

        expect(res.status).toBe(404)
        expect(htmlToPdfBuffer).not.toHaveBeenCalled()
    })
})

import { resolveContractBlocks, type ContractBlocks, type ContractBlockTemplate } from './contract-block-registry'
import { buildContractShortHtml } from './contract-short-html'
import { buildContractServicesHtml } from './contract-services-html'
import { buildContractDedicatedHtml } from './contract-dedicated-html'
import { buildContractSlaHtml } from './contract-sla-html'
import { buildContractMobileHtml } from './contract-mobile-html'
import { addDocumentActionLinks, publicDocumentUrl } from './document-action-links'
import { applyPdfPreviewMode } from './print-preview'
import { documentTemplateMismatch } from './template-guard'
import {
    getBackendUrl,
    requireAccessToken,
    fetchJsonOrRespond,
    buildHtmlOrRespond,
    buildHtmlPreviewOrRespond,
    respondWithPdf,
    htmlResponse,
    jsonError,
} from './route-helpers'

const CONTRACT_TEMPLATES: {
    [K in ContractBlockTemplate]: { build: (blocks: ContractBlocks[K]) => string; fileLabel: string }
} = {
    short: { build: buildContractShortHtml, fileLabel: 'krotka' },
    services: { build: buildContractServicesHtml, fileLabel: 'sklep' },
    dedicated: { build: buildContractDedicatedHtml, fileLabel: 'system_dedykowany' },
    sla: { build: buildContractSlaHtml, fileLabel: 'opieka_it' },
    mobile: { build: buildContractMobileHtml, fileLabel: 'aplikacja_mobilna' },
}

interface StoredContract {
    number?: string | null
    templateType?: string | null
    blocks?: unknown
    publicToken?: string | null
}

interface RouteContext<Params> {
    params: Promise<Params>
}

function renderContractHtml<K extends ContractBlockTemplate>(type: K, contract: StoredContract): string {
    return CONTRACT_TEMPLATES[type].build(resolveContractBlocks(type, contract.blocks, contract.number))
}

function contractPdfFilename(type: ContractBlockTemplate, number: string): string {
    return `Umowa_${number.replace(/\//g, '-')}_${CONTRACT_TEMPLATES[type].fileLabel}.pdf`
}

async function fetchOwnContract(id: string): Promise<StoredContract | Response> {
    const accessToken = await requireAccessToken()
    if (accessToken instanceof Response) return accessToken

    return fetchJsonOrRespond<StoredContract>(
        `${getBackendUrl()}/api/contracts/${id}`,
        { headers: { Authorization: `Bearer ${accessToken}` }, cache: 'no-store' },
        'Contract not found',
    )
}

async function fetchPublicContract(token: string): Promise<StoredContract | Response> {
    const data = await fetchJsonOrRespond<{ contract: StoredContract }>(
        `${getBackendUrl()}/api/public/contracts/${token}`,
        { cache: 'no-store' },
        'Contract not found',
    )
    if (data instanceof Response) return data
    return data.contract ?? jsonError('Contract not found', 404)
}

export function createContractPdfRoute(type: ContractBlockTemplate) {
    return async (_req: Request, { params }: RouteContext<{ id: string }>): Promise<Response> => {
        const { id } = await params
        const contract = await fetchOwnContract(id)
        if (contract instanceof Response) return contract

        const mismatch = documentTemplateMismatch(contract, type)
        if (mismatch) return mismatch

        return respondWithPdf(
            `contract-${type}-pdf`,
            () => addDocumentActionLinks(
                renderContractHtml(type, contract),
                publicDocumentUrl('contract', contract.publicToken, 'sign'),
                'sign',
            ),
            contractPdfFilename(type, String(contract.number ?? id)),
        )
    }
}

export function createContractPreviewRoute(type: ContractBlockTemplate) {
    return async (_req: Request, { params }: RouteContext<{ id: string }>): Promise<Response> => {
        const { id } = await params
        const contract = await fetchOwnContract(id)
        if (contract instanceof Response) return contract

        const html = buildHtmlOrRespond(`contract-${type}-preview`, () =>
            applyPdfPreviewMode(renderContractHtml(type, contract)),
        )
        return html instanceof Response ? html : htmlResponse(html)
    }
}

export function createPublicContractPdfRoute(type: ContractBlockTemplate) {
    return async (_req: Request, { params }: RouteContext<{ token: string }>): Promise<Response> => {
        const { token } = await params
        const contract = await fetchPublicContract(token)
        if (contract instanceof Response) return contract

        return respondWithPdf(
            `public-contract-${type}-pdf`,
            () => addDocumentActionLinks(
                renderContractHtml(type, contract),
                publicDocumentUrl('contract', token, 'sign'),
                'sign',
            ),
            contractPdfFilename(type, String(contract.number ?? token)),
        )
    }
}

export function createPublicContractPreviewRoute(type: ContractBlockTemplate) {
    return async (_req: Request, { params }: RouteContext<{ token: string }>): Promise<Response> => {
        const { token } = await params
        const contract = await fetchPublicContract(token)
        if (contract instanceof Response) return contract

        const html = buildHtmlPreviewOrRespond(`public-contract-${type}-preview`, () =>
            applyPdfPreviewMode(addDocumentActionLinks(
                renderContractHtml(type, contract),
                `/contract/view/${token}#sign`,
                'sign',
            )),
        )
        return html instanceof Response ? html : htmlResponse(html)
    }
}

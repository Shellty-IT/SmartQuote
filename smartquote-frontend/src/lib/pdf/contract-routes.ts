import { buildContractShortHtmlFromSaved } from './contract-short-html'
import { buildContractServicesHtmlFromSaved } from './contract-services-html'
import { buildContractDedicatedHtmlFromSaved } from './contract-dedicated-html'
import { buildContractSlaHtmlFromSaved } from './contract-sla-html'
import { buildContractMobileHtmlFromSaved } from './contract-mobile-html'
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

export type ContractTemplateType = 'short' | 'services' | 'dedicated' | 'sla' | 'mobile'

interface ContractTemplate {
    buildFromSaved: (savedBlocks: unknown, options: { editorMode?: boolean }) => string
    fileLabel: string
}

const CONTRACT_TEMPLATES: Record<ContractTemplateType, ContractTemplate> = {
    short: { buildFromSaved: buildContractShortHtmlFromSaved, fileLabel: 'krotka' },
    services: { buildFromSaved: buildContractServicesHtmlFromSaved, fileLabel: 'sklep' },
    dedicated: { buildFromSaved: buildContractDedicatedHtmlFromSaved, fileLabel: 'system_dedykowany' },
    sla: { buildFromSaved: buildContractSlaHtmlFromSaved, fileLabel: 'opieka_it' },
    mobile: { buildFromSaved: buildContractMobileHtmlFromSaved, fileLabel: 'aplikacja_mobilna' },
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

function renderContractHtml(type: ContractTemplateType, contract: StoredContract): string {
    return CONTRACT_TEMPLATES[type].buildFromSaved(contract.blocks, { editorMode: false })
}

function contractPdfFilename(type: ContractTemplateType, number: string): string {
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

export function createContractPdfRoute(type: ContractTemplateType) {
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

export function createContractPreviewRoute(type: ContractTemplateType) {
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

export function createPublicContractPdfRoute(type: ContractTemplateType) {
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

export function createPublicContractPreviewRoute(type: ContractTemplateType) {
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

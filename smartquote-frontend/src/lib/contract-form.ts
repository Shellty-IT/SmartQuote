import type { ContractBlocks } from '@/lib/pdf/contract-block-registry'
import type { Client, CompanyInfo } from '@/types'

export interface ContractDraftItem {
    name: string
    description: string
    quantity: string | number
    unit: string
    unitPrice: string | number
    vatRate: string | number
    discount: string | number
}

export function prepareContractItems(
    items: ContractDraftItem[],
    templateType: string,
    contractTitle: string,
) {
    return items.map((item, index) => ({
        ...item,
        name: item.name.trim() || (templateType !== 'classic' && index === 0 ? contractTitle.trim() : ''),
        quantity: Number(item.quantity),
        unitPrice: Number(item.unitPrice),
        vatRate: Number(item.vatRate),
        discount: Number(item.discount),
        position: index,
    }))
}

type PartyDetails = Record<'name' | 'firmName' | 'address' | 'nip' | 'email' | 'phone', string>

type PartySource = Pick<CompanyInfo, 'address' | 'postalCode' | 'city' | 'nip' | 'email' | 'phone'>

function partyDetails(name: string | null, source: PartySource): PartyDetails {
    const city = [source.postalCode, source.city].filter(Boolean).join(' ')
    return {
        name: name ?? '',
        firmName: name ?? '',
        address: [source.address, city].filter(Boolean).join(', '),
        nip: source.nip ?? '',
        email: source.email ?? '',
        phone: source.phone ?? '',
    }
}

function clientDetails(client: Client): PartyDetails {
    return partyDetails(client.type === 'COMPANY' && client.company ? client.company : client.name, client)
}

function fillParty<T extends object>(party: T, details: PartyDetails, previous?: PartyDetails): T {
    const filled = Object.entries(party).map(([field, value]) => {
        const detail = details[field as keyof PartyDetails]
        const isReplaceable = !value || value === previous?.[field as keyof PartyDetails]
        return [field, detail !== undefined && isReplaceable ? detail : value]
    })
    return Object.fromEntries(filled) as T
}

export function fillContractSeller(blocks: ContractBlocks, company: CompanyInfo): ContractBlocks {
    const details = partyDetails(company.name, company)
    const account = company.bankAccount ?? ''
    const fill = <T extends object>(party: T) => fillParty(party, details)
    const { short, services, dedicated, sla, mobile } = blocks

    return {
        short: {
            ...short,
            parties: { ...short.parties, contractor: fill(short.parties.contractor) },
            payment: { ...short.payment, bankAccount: short.payment.bankAccount || account },
        },
        services: {
            ...services,
            parties: { ...services.parties, contractor: fill(services.parties.contractor) },
            payment: { ...services.payment, bankAccount: services.payment.bankAccount || account },
        },
        dedicated: {
            ...dedicated,
            parties: { ...dedicated.parties, contractor: fill(dedicated.parties.contractor) },
            payment: { ...dedicated.payment, accountNumber: dedicated.payment.accountNumber || account },
        },
        sla: {
            ...sla,
            parties: { ...sla.parties, provider: fill(sla.parties.provider) },
            package: { ...sla.package, accountNumber: sla.package.accountNumber || account },
        },
        mobile: {
            ...mobile,
            parties: { ...mobile.parties, contractor: fill(mobile.parties.contractor) },
            payment: { ...mobile.payment, accountNumber: mobile.payment.accountNumber || account },
        },
    }
}

export function fillContractClient(blocks: ContractBlocks, client: Client, previousClient: Client | null): ContractBlocks {
    const details = clientDetails(client)
    const previous = previousClient ? clientDetails(previousClient) : undefined
    const fill = <B extends { parties: { client: object } }>(template: B): B => ({
        ...template,
        parties: { ...template.parties, client: fillParty(template.parties.client, details, previous) },
    })

    return {
        short: fill(blocks.short),
        services: fill(blocks.services),
        dedicated: fill(blocks.dedicated),
        sla: fill(blocks.sla),
        mobile: fill(blocks.mobile),
    }
}

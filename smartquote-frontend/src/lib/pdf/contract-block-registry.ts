import { mergeContractWithDefaults, type ContractShortBlocks } from './contract-short-blocks'
import { mergeServicesWithDefaults, type ContractServicesBlocks } from './contract-services-blocks'
import { mergeDedicatedWithDefaults, type ContractDedicatedBlocks } from './contract-dedicated-blocks'
import { mergeSlaWithDefaults, type ContractSlaBlocks } from './contract-sla-blocks'
import { mergeMobileWithDefaults, type ContractMobileBlocks } from './contract-mobile-blocks'
import { filledOr } from './offer-summary'

export interface ContractBlocks {
    short: ContractShortBlocks
    services: ContractServicesBlocks
    dedicated: ContractDedicatedBlocks
    sla: ContractSlaBlocks
    mobile: ContractMobileBlocks
}

export type ContractBlockTemplate = keyof ContractBlocks

export const mergeContractBlocks: { [K in ContractBlockTemplate]: (saved: unknown) => ContractBlocks[K] } = {
    short: saved => mergeContractWithDefaults(saved as Partial<ContractShortBlocks> | null),
    services: saved => mergeServicesWithDefaults(saved as Partial<ContractServicesBlocks> | null),
    dedicated: saved => mergeDedicatedWithDefaults(saved as Partial<ContractDedicatedBlocks> | null),
    sla: saved => mergeSlaWithDefaults(saved as Partial<ContractSlaBlocks> | null),
    mobile: saved => mergeMobileWithDefaults(saved as Partial<ContractMobileBlocks> | null),
}

export function resolveContractBlocks<K extends ContractBlockTemplate>(
    type: K,
    saved: unknown,
    contractNumber: string | null | undefined,
): ContractBlocks[K] {
    const blocks = mergeContractBlocks[type](saved)
    const templateNumber = mergeContractBlocks[type](null).header.contractNumber
    return {
        ...blocks,
        header: {
            ...blocks.header,
            contractNumber: filledOr(blocks.header.contractNumber, templateNumber, contractNumber),
        },
    }
}

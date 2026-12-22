import { mergeContractWithDefaults, type ContractShortBlocks } from './contract-short-blocks'
import { mergeServicesWithDefaults, type ContractServicesBlocks } from './contract-services-blocks'
import { mergeDedicatedWithDefaults, type ContractDedicatedBlocks } from './contract-dedicated-blocks'
import { mergeSlaWithDefaults, type ContractSlaBlocks } from './contract-sla-blocks'
import { mergeMobileWithDefaults, type ContractMobileBlocks } from './contract-mobile-blocks'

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

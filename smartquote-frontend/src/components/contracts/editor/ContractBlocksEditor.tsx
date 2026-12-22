'use client'

import type { FunctionComponent } from 'react'
import type { ContractBlocks, ContractBlockTemplate } from '@/lib/pdf/contract-block-registry'
import type { ContractDocumentEditorProps } from './ContractTemplateEditor'
import { ContractDocumentEditor } from './ContractDocumentEditor'
import { ContractServicesDocumentEditor } from './ContractServicesDocumentEditor'
import { ContractDedicatedDocumentEditor } from './ContractDedicatedDocumentEditor'
import { ContractSlaDocumentEditor } from './ContractSlaDocumentEditor'
import { ContractMobileDocumentEditor } from './ContractMobileDocumentEditor'

const CONTRACT_EDITORS: {
    [K in ContractBlockTemplate]: FunctionComponent<ContractDocumentEditorProps<ContractBlocks[K]>>
} = {
    short: ContractDocumentEditor,
    services: ContractServicesDocumentEditor,
    dedicated: ContractDedicatedDocumentEditor,
    sla: ContractSlaDocumentEditor,
    mobile: ContractMobileDocumentEditor,
}

interface ContractBlocksEditorProps<K extends ContractBlockTemplate> extends ContractDocumentEditorProps<ContractBlocks[K]> {
    type: K
}

export function ContractBlocksEditor<K extends ContractBlockTemplate>({ type, ...editorProps }: ContractBlocksEditorProps<K>) {
    const Editor: FunctionComponent<ContractDocumentEditorProps<ContractBlocks[K]>> = CONTRACT_EDITORS[type]
    return <Editor {...editorProps} />
}

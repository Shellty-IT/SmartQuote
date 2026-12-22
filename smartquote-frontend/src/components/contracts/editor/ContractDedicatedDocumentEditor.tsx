// src/components/contracts/editor/ContractDedicatedDocumentEditor.tsx
// Document-as-editor for the "System dedykowany" contract template.
'use client'

import { buildContractDedicatedHtml } from '@/lib/pdf/contract-dedicated-html'
import type { ContractDedicatedBlocks } from '@/lib/pdf/contract-dedicated-blocks'
import { ContractDedicatedBlockEditorPanel, DedicatedSectionManagerPanel, type DedicatedEditableSectionKey } from './ContractDedicatedBlockEditorPanel'
import { ContractTemplateEditor, type ContractDocumentEditorProps, type ContractTemplate } from './ContractTemplateEditor'

const DEDICATED_TEMPLATE: ContractTemplate<ContractDedicatedBlocks, DedicatedEditableSectionKey> = {
    type: 'dedicated',
    storageKey: 'sq_preview_ratio_contract_dedicated',
    defaultTitle: 'Umowa',
    sectionKeys: [
        'header', 'parties', 'subject', 'phases', 'spec', 'obligations', 'timeline',
        'payment', 'scopeCreep', 'acceptance', 'infrastructure', 'gdpr',
        'copyright', 'confidentiality', 'warranty', 'termination', 'general', 'signatures',
    ],
    buildHtml: buildContractDedicatedHtml,
    SectionEditor: ContractDedicatedBlockEditorPanel,
    SectionManager: DedicatedSectionManagerPanel,
}

export function ContractDedicatedDocumentEditor(props: ContractDocumentEditorProps<ContractDedicatedBlocks>) {
    return <ContractTemplateEditor template={DEDICATED_TEMPLATE} {...props} />
}

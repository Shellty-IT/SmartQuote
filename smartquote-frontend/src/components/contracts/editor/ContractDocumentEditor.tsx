// src/components/contracts/editor/ContractDocumentEditor.tsx
// Document-as-editor for the "Umowa — Krótka" contract template.
'use client'

import { buildContractShortHtml } from '@/lib/pdf/contract-short-html'
import type { ContractShortBlocks } from '@/lib/pdf/contract-short-blocks'
import { ContractBlockEditorPanel, SectionManagerPanel, type EditableSectionKey } from './ContractBlockEditorPanel'
import { ContractTemplateEditor, type ContractDocumentEditorProps, type ContractTemplate } from './ContractTemplateEditor'

const SHORT_TEMPLATE: ContractTemplate<ContractShortBlocks, EditableSectionKey> = {
    type: 'short',
    storageKey: 'sq_preview_ratio_contract',
    defaultTitle: 'Umowa',
    sectionKeys: [
        'header',
        'parties', 'subject', 'deadline', 'payment', 'obligations',
        'acceptance', 'copyright', 'warranty', 'confidentiality', 'finalProvisions',
        'signatures',
    ],
    buildHtml: buildContractShortHtml,
    SectionEditor: ContractBlockEditorPanel,
    SectionManager: SectionManagerPanel,
}

export function ContractDocumentEditor(props: ContractDocumentEditorProps<ContractShortBlocks>) {
    return <ContractTemplateEditor template={SHORT_TEMPLATE} {...props} />
}

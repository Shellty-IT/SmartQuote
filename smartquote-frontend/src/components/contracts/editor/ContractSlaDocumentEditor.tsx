// src/components/contracts/editor/ContractSlaDocumentEditor.tsx
// Document-as-editor for the "Opieka IT" (SLA) contract template.
'use client'

import { buildContractSlaHtml } from '@/lib/pdf/contract-sla-html'
import type { ContractSlaBlocks } from '@/lib/pdf/contract-sla-blocks'
import { ContractSlaBlockEditorPanel, SlaSectionManagerPanel, type SlaEditableSectionKey } from './ContractSlaBlockEditorPanel'
import { ContractTemplateEditor, type ContractDocumentEditorProps, type ContractTemplate } from './ContractTemplateEditor'

const SLA_TEMPLATE: ContractTemplate<ContractSlaBlocks, SlaEditableSectionKey> = {
    type: 'sla',
    storageKey: 'sq_preview_ratio_contract_sla',
    defaultTitle: 'Umowa SLA',
    sectionKeys: [
        'header', 'parties', 'subject', 'package', 'services', 'priorities',
        'incidents', 'obligations', 'reporting', 'confidentiality',
        'liability', 'termination', 'general', 'signatures',
    ],
    buildHtml: buildContractSlaHtml,
    SectionEditor: ContractSlaBlockEditorPanel,
    SectionManager: SlaSectionManagerPanel,
}

export function ContractSlaDocumentEditor(props: ContractDocumentEditorProps<ContractSlaBlocks>) {
    return <ContractTemplateEditor template={SLA_TEMPLATE} {...props} />
}

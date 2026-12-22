// src/components/contracts/editor/ContractServicesDocumentEditor.tsx
// Document-as-editor for the "Sklep internetowy" contract template.
'use client'

import { buildContractServicesHtml } from '@/lib/pdf/contract-services-html'
import type { ContractServicesBlocks } from '@/lib/pdf/contract-services-blocks'
import { ContractServicesBlockEditorPanel, ServicesSectionManagerPanel, type ServicesEditableSectionKey } from './ContractServicesBlockEditorPanel'
import { ContractTemplateEditor, type ContractDocumentEditorProps, type ContractTemplate } from './ContractTemplateEditor'

const SERVICES_TEMPLATE: ContractTemplate<ContractServicesBlocks, ServicesEditableSectionKey> = {
    type: 'services',
    storageKey: 'sq_preview_ratio_contract_services',
    defaultTitle: 'Umowa',
    sectionKeys: [
        'header',
        'parties', 'subject', 'scope', 'obligations', 'timeline', 'payment',
        'revisions', 'acceptance', 'copyright', 'confidentiality', 'liability',
        'warranty', 'termination', 'general', 'signatures',
    ],
    buildHtml: buildContractServicesHtml,
    SectionEditor: ContractServicesBlockEditorPanel,
    SectionManager: ServicesSectionManagerPanel,
}

export function ContractServicesDocumentEditor(props: ContractDocumentEditorProps<ContractServicesBlocks>) {
    return <ContractTemplateEditor template={SERVICES_TEMPLATE} {...props} />
}

// src/components/contracts/editor/ContractMobileDocumentEditor.tsx
// Document-as-editor for the "Aplikacja mobilna" contract template.
'use client'

import { buildContractMobileHtml } from '@/lib/pdf/contract-mobile-html'
import type { ContractMobileBlocks } from '@/lib/pdf/contract-mobile-blocks'
import { ContractMobileBlockEditorPanel, MobileSectionManagerPanel, type MobileEditableSectionKey } from './ContractMobileBlockEditorPanel'
import { ContractTemplateEditor, type ContractDocumentEditorProps, type ContractTemplate } from './ContractTemplateEditor'

const MOBILE_TEMPLATE: ContractTemplate<ContractMobileBlocks, MobileEditableSectionKey> = {
    type: 'mobile',
    storageKey: 'sq_preview_ratio_contract_mobile',
    defaultTitle: 'Umowa aplikacji mobilnej',
    sectionKeys: [
        'header', 'parties', 'subject', 'scope', 'obligations', 'timeline', 'payment',
        'revisions', 'acceptance', 'repository', 'backend', 'gdpr',
        'copyright', 'confidentiality', 'warranty', 'termination', 'general', 'signatures',
    ],
    buildHtml: buildContractMobileHtml,
    SectionEditor: ContractMobileBlockEditorPanel,
    SectionManager: MobileSectionManagerPanel,
}

export function ContractMobileDocumentEditor(props: ContractDocumentEditorProps<ContractMobileBlocks>) {
    return <ContractTemplateEditor template={MOBILE_TEMPLATE} {...props} />
}

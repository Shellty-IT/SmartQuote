'use client'

import { useMemo, useState, type ComponentType } from 'react'
import { DocumentEditorLayout } from '@/components/documents/DocumentEditorLayout'
import { DocumentToolbar } from '@/components/documents/DocumentToolbar'
import { TemplateAIFillButton } from '@/components/offers/TemplateAIFillButton'
import type { OfferContext } from '@/components/offers/editor/block-editors'
import { useContractCompanyLogo } from '@/hooks/useContractCompanyLogo'
import { useEditorPanel } from '@/hooks/useEditorPanel'
import { useZoom } from '@/hooks/useZoom'
import type { ContractBlockTemplate } from '@/lib/pdf/contract-block-registry'
import { applyPdfPreviewMode } from '@/lib/pdf/print-preview'

export interface ContractDocumentEditorProps<TBlocks> {
    blocks: TBlocks
    onBlocksChange: (blocks: TBlocks) => void
    onDownloadPdf?: () => void
    isDownloading?: boolean
    aiContext?: OfferContext
}

interface PanelProps<TBlocks> {
    blocks: TBlocks
    onSave: (blocks: TBlocks) => void
    onClose: () => void
}

export interface ContractTemplate<TBlocks, TKey extends string> {
    type: ContractBlockTemplate
    storageKey: string
    defaultTitle: string
    sectionKeys: readonly TKey[]
    buildHtml: (blocks: TBlocks, options: { editorMode: boolean; activeSection: string | null }) => string
    SectionEditor: ComponentType<PanelProps<TBlocks> & { sectionKey: TKey; aiContext?: OfferContext }>
    SectionManager: ComponentType<PanelProps<TBlocks>>
}

interface ContractTemplateEditorProps<TBlocks, TKey extends string> extends ContractDocumentEditorProps<TBlocks> {
    template: ContractTemplate<TBlocks, TKey>
}

export function ContractTemplateEditor<
    TBlocks extends { header: { logoUrl: string; logoDarkUrl: string } },
    TKey extends string,
>({
    template, blocks, onBlocksChange, onDownloadPdf, isDownloading, aiContext,
}: ContractTemplateEditorProps<TBlocks, TKey>) {
    const { buildHtml, SectionEditor, SectionManager } = template
    const { activeBlock, showSections, selectBlock, toggleSections, closePanel } = useEditorPanel(template.sectionKeys)
    const { zoom, zoomIn, zoomOut } = useZoom()
    const [refreshKey, setRefreshKey] = useState(0)

    useContractCompanyLogo(blocks, onBlocksChange)

    const srcDoc = useMemo(
        () => applyPdfPreviewMode(buildHtml(blocks, { editorMode: true, activeSection: activeBlock })),
        [buildHtml, blocks, activeBlock],
    )

    const handleSaveSection = (updated: TBlocks) => {
        onBlocksChange(updated)
        closePanel()
    }

    return (
        <DocumentEditorLayout
            toolbar={(
                <DocumentToolbar
                    title="Podgląd umowy"
                    aiFill={(
                        <TemplateAIFillButton
                            blocks={blocks}
                            onBlocksChange={onBlocksChange}
                            clientName={aiContext?.clientName ?? 'Klient'}
                            title={aiContext?.title ?? template.defaultTitle}
                            templateType={template.type}
                            entityType="contract"
                        />
                    )}
                    zoom={zoom}
                    zoomIn={zoomIn}
                    zoomOut={zoomOut}
                    showSections={showSections}
                    onToggleSections={toggleSections}
                    onRefresh={() => setRefreshKey(n => n + 1)}
                    onDownloadPdf={onDownloadPdf}
                    isDownloading={isDownloading}
                />
            )}
            storageKey={template.storageKey}
            srcDoc={srcDoc}
            frameTitle="Podgląd umowy"
            frameKey={refreshKey}
            zoom={zoom}
            previewClassName="overflow-auto bg-[#CDD2E2]"
            onSelectBlock={selectBlock}
            panel={showSections
                ? <SectionManager blocks={blocks} onSave={onBlocksChange} onClose={closePanel} />
                : activeBlock && (
                    <SectionEditor
                        key={activeBlock}
                        sectionKey={activeBlock}
                        blocks={blocks}
                        onSave={handleSaveSection}
                        onClose={closePanel}
                        aiContext={aiContext}
                    />
                )}
        />
    )
}

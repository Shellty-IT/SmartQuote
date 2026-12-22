// src/components/offers/WebsiteV2DocumentEditor.tsx
// Document-as-editor for the "Strona internetowa v2" offer template.
'use client'

import { useMemo, useState } from 'react'
import { DocumentEditorLayout } from '@/components/documents/DocumentEditorLayout'
import { DocumentToolbar } from '@/components/documents/DocumentToolbar'
import { useEditorPanel } from '@/hooks/useEditorPanel'
import { useZoom } from '@/hooks/useZoom'
import { applyPdfPreviewMode } from '@/lib/pdf/print-preview'
import { buildWebsiteV2Html, type WebsiteV2OfferData } from '@/lib/pdf/website-v2-html'
import type { WebsiteV2Blocks } from '@/lib/pdf/website-v2-blocks'
import type { OfferContext } from './editor/block-editors'
import { WebsiteV2BlockEditorPanel, WebsiteV2SectionManagerPanel, type EditableWV2BlockKey } from './editor/WebsiteV2BlockEditorPanel'
import { TemplateAIFillButton } from './TemplateAIFillButton'

export interface WebsiteV2DocumentEditorProps {
    offer: WebsiteV2OfferData
    blocks: WebsiteV2Blocks
    onBlocksChange: (blocks: WebsiteV2Blocks) => void
    onDownloadPdf?: () => void
    isDownloading?: boolean
    offerContext?: OfferContext
}

const BLOCK_KEYS: EditableWV2BlockKey[] = [
    'cover', 'footer', 'problem', 'about', 'features', 'portfolio',
    'process', 'technology', 'pricing', 'faq',
]

export function WebsiteV2DocumentEditor({
    offer, blocks, onBlocksChange, onDownloadPdf, isDownloading, offerContext,
}: WebsiteV2DocumentEditorProps) {
    const { activeBlock, showSections, selectBlock, toggleSections, closePanel } = useEditorPanel(BLOCK_KEYS)
    const { zoom, zoomIn, zoomOut } = useZoom()
    const [refreshKey, setRefreshKey] = useState(0)
    const refresh = () => setRefreshKey(n => n + 1)

    const srcDoc = useMemo(
        () => applyPdfPreviewMode(buildWebsiteV2Html({ ...offer, blocks }, { editorMode: true })),
        [offer, blocks],
    )

    const handleSaveBlock = (updated: WebsiteV2Blocks) => {
        onBlocksChange(updated)
        closePanel()
    }

    const handleSaveSections = (updated: WebsiteV2Blocks) => {
        handleSaveBlock(updated)
        refresh()
    }

    return (
        <DocumentEditorLayout
            toolbar={(
                <DocumentToolbar
                    title="Podgląd dokumentu"
                    aiFill={(
                        <TemplateAIFillButton
                            blocks={blocks}
                            onBlocksChange={onBlocksChange}
                            clientName={offer.client.name}
                            title={offer.title}
                            templateType="website_v2"
                        />
                    )}
                    zoom={zoom}
                    zoomIn={zoomIn}
                    zoomOut={zoomOut}
                    showSections={showSections}
                    onToggleSections={toggleSections}
                    onRefresh={refresh}
                    onDownloadPdf={onDownloadPdf}
                    isDownloading={isDownloading}
                />
            )}
            storageKey="sq_preview_ratio_website_v2"
            srcDoc={srcDoc}
            frameTitle="Podgląd oferty — Strona internetowa - domyślny"
            frameKey={`${refreshKey}:${srcDoc.length}`}
            zoom={zoom}
            previewClassName="overflow-auto bg-[#CDD2E2]"
            onSelectBlock={selectBlock}
            panel={showSections
                ? <WebsiteV2SectionManagerPanel blocks={blocks} onSave={handleSaveSections} onClose={closePanel} />
                : activeBlock && (
                    <WebsiteV2BlockEditorPanel
                        key={activeBlock}
                        blockKey={activeBlock}
                        blocks={blocks}
                        onSave={handleSaveBlock}
                        onClose={closePanel}
                        offerContext={offerContext}
                    />
                )}
        />
    )
}

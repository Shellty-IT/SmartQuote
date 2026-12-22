// src/components/offers/ShopDocumentEditor.tsx
// Document-as-editor for the "Sklep internetowy" offer template.
// Renders the shop HTML in an iframe. User clicks a section → side panel opens.
'use client'

import { useMemo, useState } from 'react'
import { DocumentEditorLayout } from '@/components/documents/DocumentEditorLayout'
import { DocumentToolbar } from '@/components/documents/DocumentToolbar'
import { useEditorPanel } from '@/hooks/useEditorPanel'
import { useZoom } from '@/hooks/useZoom'
import { applyPdfPreviewMode } from '@/lib/pdf/print-preview'
import { buildShopHtml, type ShopOfferData } from '@/lib/pdf/shop-html'
import type { ShopBlocks } from '@/lib/pdf/shop-blocks'
import type { OfferContext } from './editor/block-editors'
import { ShopBlockEditorPanel, ShopSectionManagerPanel, type EditableShopBlockKey } from './editor/ShopBlockEditorPanel'
import { TemplateAIFillButton } from './TemplateAIFillButton'

export interface ShopDocumentEditorProps {
    offer: ShopOfferData
    blocks: ShopBlocks
    onBlocksChange: (blocks: ShopBlocks) => void
    onDownloadPdf?: () => void
    isDownloading?: boolean
    offerContext?: OfferContext
}

const BLOCK_KEYS: EditableShopBlockKey[] = [
    'cover', 'footer',
    'summary', 'scope', 'platforms', 'timeline',
    'pricing', 'techStack', 'warranty', 'about',
]

export function ShopDocumentEditor({
    offer, blocks, onBlocksChange, onDownloadPdf, isDownloading, offerContext,
}: ShopDocumentEditorProps) {
    const { activeBlock, showSections, selectBlock, toggleSections, closePanel } = useEditorPanel(BLOCK_KEYS)
    const { zoom, zoomIn, zoomOut } = useZoom()
    const [refreshKey, setRefreshKey] = useState(0)
    const refresh = () => setRefreshKey(n => n + 1)

    const srcDoc = useMemo(
        () => applyPdfPreviewMode(buildShopHtml({ ...offer, blocks }, { editorMode: true })),
        [offer, blocks],
    )

    const handleSaveBlock = (updated: ShopBlocks) => {
        onBlocksChange(updated)
        closePanel()
    }

    const handleSaveSections = (updated: ShopBlocks) => {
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
                            templateType="shop"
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
            storageKey="sq_preview_ratio_shop"
            srcDoc={srcDoc}
            frameTitle="Podgląd oferty — Sklep internetowy"
            frameKey={`${refreshKey}:${srcDoc.length}`}
            zoom={zoom}
            previewClassName="overflow-auto bg-[#CDD2E2]"
            onSelectBlock={selectBlock}
            panel={showSections
                ? <ShopSectionManagerPanel blocks={blocks} onSave={handleSaveSections} onClose={closePanel} />
                : activeBlock && (
                    <ShopBlockEditorPanel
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

// src/components/offers/SupportDocumentEditor.tsx
// Document-as-editor for the "Wsparcie" (IT Support / SLA) offer template.
'use client'

import { useMemo } from 'react'
import { CompactDocumentToolbar } from '@/components/documents/CompactDocumentToolbar'
import { DocumentEditorLayout } from '@/components/documents/DocumentEditorLayout'
import { useEditorPanel } from '@/hooks/useEditorPanel'
import { useZoom } from '@/hooks/useZoom'
import { applyPdfPreviewMode } from '@/lib/pdf/print-preview'
import type { SupportBlocks } from '@/lib/pdf/support-blocks'
import { buildSupportHtml, type SupportOfferData } from '@/lib/pdf/support-html'
import type { OfferContext } from './editor/block-editors'
import { SupportBlockEditorPanel, type EditableSupportBlockKey } from './editor/SupportBlockEditorPanel'
import { TemplateAIFillButton } from './TemplateAIFillButton'

export interface SupportDocumentEditorProps {
    offer: SupportOfferData
    blocks: SupportBlocks
    onBlocksChange: (blocks: SupportBlocks) => void
    onDownloadPdf?: () => void
    isDownloading?: boolean
    offerContext?: OfferContext
}

const BLOCK_KEYS: EditableSupportBlockKey[] = [
    'cover', 'footer', 'benefits', 'packages', 'scope', 'sla', 'process', 'pricing',
]

export function SupportDocumentEditor({
    offer, blocks, onBlocksChange, onDownloadPdf, isDownloading, offerContext,
}: SupportDocumentEditorProps) {
    const { view, selectBlock, openSections, closePanel } = useEditorPanel(BLOCK_KEYS)
    const { zoom, zoomIn, zoomOut } = useZoom()

    const srcDoc = useMemo(
        () => applyPdfPreviewMode(buildSupportHtml(blocks, offer, { editorMode: true })),
        [blocks, offer],
    )

    return (
        <DocumentEditorLayout
            toolbar={(
                <CompactDocumentToolbar
                    aiFill={(
                        <TemplateAIFillButton
                            blocks={blocks}
                            onBlocksChange={onBlocksChange}
                            clientName={offer.clientName ?? 'Klient'}
                            title={offer.offerNumber ?? 'Oferta wsparcia IT'}
                            templateType="support"
                        />
                    )}
                    hint="Kliknij dowolną sekcję w podglądzie, aby otworzyć edytor. W panelu po prawej możesz też zarządzać kolejnością sekcji."
                    zoom={zoom}
                    zoomIn={zoomIn}
                    zoomOut={zoomOut}
                    onDownloadPdf={onDownloadPdf}
                    isDownloading={isDownloading}
                />
            )}
            storageKey="sq_preview_ratio_support"
            srcDoc={srcDoc}
            frameTitle="Podgląd szablonu Wsparcie"
            frameKey={srcDoc.length}
            zoom={zoom}
            previewClassName="overflow-auto bg-slate-100"
            onSelectBlock={selectBlock}
            panel={view && (
                <SupportBlockEditorPanel
                    view={view}
                    blocks={blocks}
                    onChange={onBlocksChange}
                    onSelectBlock={selectBlock}
                    onOpenSections={openSections}
                    onClose={closePanel}
                    offerContext={offerContext}
                />
            )}
        />
    )
}

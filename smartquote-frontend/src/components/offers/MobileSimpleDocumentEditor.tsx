// src/components/offers/MobileSimpleDocumentEditor.tsx
// iframe editor with zoom, postMessage, and download for "Aplikacja mobilna - domyślny".
'use client'

import { useMemo } from 'react'
import { CompactDocumentToolbar } from '@/components/documents/CompactDocumentToolbar'
import { DocumentEditorLayout } from '@/components/documents/DocumentEditorLayout'
import { ToolbarDivider } from '@/components/documents/DocumentToolbar'
import { useEditorPanel } from '@/hooks/useEditorPanel'
import { useZoom } from '@/hooks/useZoom'
import { applyPdfPreviewMode } from '@/lib/pdf/print-preview'
import type { MobileSimpleBlocks } from '@/lib/pdf/mobile-simple-blocks'
import { buildMobileSimpleHtml, type MobileSimpleOfferData } from '@/lib/pdf/mobile-simple-html'
import type { OfferContext } from './editor/block-editors'
import { MobileSimpleBlockEditorPanel, type EditableMobileSimpleBlockKey } from './editor/MobileSimpleBlockEditorPanel'
import { TemplateAIFillButton } from './TemplateAIFillButton'

export interface MobileSimpleDocumentEditorProps {
    offer: MobileSimpleOfferData
    blocks: MobileSimpleBlocks
    onBlocksChange: (blocks: MobileSimpleBlocks) => void
    onDownloadPdf?: () => void
    isDownloading?: boolean
    offerContext?: OfferContext
}

const BLOCK_KEYS: EditableMobileSimpleBlockKey[] = [
    'cover', 'footer', 'checklist', 'tech', 'process',
]

export function MobileSimpleDocumentEditor({
    offer, blocks, onBlocksChange, onDownloadPdf, isDownloading, offerContext,
}: MobileSimpleDocumentEditorProps) {
    const { view, showSections, selectBlock, openSections, toggleSections, closePanel } = useEditorPanel(BLOCK_KEYS)
    const { zoom, zoomIn, zoomOut } = useZoom()

    const srcDoc = useMemo(
        () => applyPdfPreviewMode(buildMobileSimpleHtml(blocks, offer, { editorMode: true })),
        [blocks, offer],
    )

    return (
        <DocumentEditorLayout
            toolbar={(
                <CompactDocumentToolbar
                    aiFill={(
                        <>
                            <TemplateAIFillButton
                                blocks={blocks}
                                onBlocksChange={onBlocksChange}
                                clientName={offer.clientName ?? 'Klient'}
                                title={offer.offerNumber ?? 'Oferta aplikacji mobilnej'}
                                templateType="mobile_simple"
                            />
                            <ToolbarDivider />
                        </>
                    )}
                    hint={'Kliknij dowolną sekcję w podglądzie, aby otworzyć edytor. Przycisk "Sekcje" zarządza kolejnością i widocznością sekcji.'}
                    zoom={zoom}
                    zoomIn={zoomIn}
                    zoomOut={zoomOut}
                    showSections={showSections}
                    onToggleSections={toggleSections}
                    onDownloadPdf={onDownloadPdf}
                    isDownloading={isDownloading}
                />
            )}
            storageKey="sq_preview_ratio_mobile_simple"
            srcDoc={srcDoc}
            frameTitle="Podgląd szablonu Aplikacja mobilna - domyślny"
            frameKey={srcDoc.length}
            zoom={zoom}
            previewClassName="overflow-auto bg-slate-100"
            onSelectBlock={selectBlock}
            panel={view && (
                <MobileSimpleBlockEditorPanel
                    view={view}
                    blocks={blocks}
                    onChange={onBlocksChange}
                    onClose={closePanel}
                    onOpenSections={openSections}
                    offerContext={offerContext}
                />
            )}
        />
    )
}

// src/components/offers/UniversalDocumentEditor.tsx
// iframe editor with zoom, postMessage, and download for "Szablon uniwersalny".
'use client'

import { useMemo } from 'react'
import { CompactDocumentToolbar } from '@/components/documents/CompactDocumentToolbar'
import { DocumentEditorLayout } from '@/components/documents/DocumentEditorLayout'
import { ToolbarDivider } from '@/components/documents/DocumentToolbar'
import { useEditorPanel } from '@/hooks/useEditorPanel'
import { useZoom } from '@/hooks/useZoom'
import { applyPdfPreviewMode } from '@/lib/pdf/print-preview'
import type { UniversalBlocks } from '@/lib/pdf/universal-blocks'
import { buildUniversalHtml, type UniversalOfferData } from '@/lib/pdf/universal-html'
import type { OfferContext } from './editor/block-editors'
import { UniversalBlockEditorPanel, type EditableUniversalBlockKey } from './editor/UniversalBlockEditorPanel'
import { TemplateAIFillButton } from './TemplateAIFillButton'

export interface UniversalDocumentEditorProps {
    offer: UniversalOfferData
    blocks: UniversalBlocks
    onBlocksChange: (blocks: UniversalBlocks) => void
    onDownloadPdf?: () => void
    isDownloading?: boolean
    offerContext?: OfferContext
}

const BLOCK_KEYS: EditableUniversalBlockKey[] = [
    'cover', 'footer', 'summary', 'needs', 'scope', 'timeline', 'pricing', 'terms',
]

export function UniversalDocumentEditor({
    offer, blocks, onBlocksChange, onDownloadPdf, isDownloading, offerContext,
}: UniversalDocumentEditorProps) {
    const { view, showSections, selectBlock, openSections, toggleSections, closePanel } = useEditorPanel(BLOCK_KEYS)
    const { zoom, zoomIn, zoomOut } = useZoom()

    const srcDoc = useMemo(
        () => applyPdfPreviewMode(buildUniversalHtml(blocks, offer, { editorMode: true })),
        [blocks, offer],
    )

    const aiOfferContext: OfferContext = {
        title: offerContext?.title ?? offer.offerNumber ?? 'Oferta',
        clientName: offerContext?.clientName ?? offer.clientName ?? 'Klient',
        totalGross: offerContext?.totalGross ?? 0,
        currency: offerContext?.currency ?? 'PLN',
    }

    return (
        <DocumentEditorLayout
            toolbar={(
                <CompactDocumentToolbar
                    aiFill={(
                        <>
                            <TemplateAIFillButton
                                blocks={blocks}
                                onBlocksChange={onBlocksChange}
                                clientName={aiOfferContext.clientName}
                                title={aiOfferContext.title}
                                templateType="universal"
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
            storageKey="sq_preview_ratio_universal"
            srcDoc={srcDoc}
            frameTitle="Podgląd szablonu Szablon uniwersalny"
            frameKey={srcDoc.length}
            zoom={zoom}
            previewClassName="overflow-auto bg-slate-100"
            onSelectBlock={selectBlock}
            panel={view && (
                <UniversalBlockEditorPanel
                    view={view}
                    blocks={blocks}
                    onChange={onBlocksChange}
                    onClose={closePanel}
                    onOpenSections={openSections}
                    offerContext={aiOfferContext}
                />
            )}
        />
    )
}

// src/components/offers/MobileAppDocumentEditor.tsx
// iframe editor with zoom, postMessage, and download for "Aplikacja mobilna - zaawansowana".
'use client'

import { useMemo } from 'react'
import { CompactDocumentToolbar } from '@/components/documents/CompactDocumentToolbar'
import { DocumentEditorLayout } from '@/components/documents/DocumentEditorLayout'
import { useEditorPanel } from '@/hooks/useEditorPanel'
import { useZoom } from '@/hooks/useZoom'
import { applyPdfPreviewMode } from '@/lib/pdf/print-preview'
import type { MobileAppBlocks } from '@/lib/pdf/mobile-app-blocks'
import { buildMobileAppHtml, type MobileAppOfferData } from '@/lib/pdf/mobile-app-html'
import type { OfferContext } from './editor/block-editors'
import { MobileAppBlockEditorPanel, type EditableMobileAppBlockKey } from './editor/MobileAppBlockEditorPanel'
import { TemplateAIFillButton } from './TemplateAIFillButton'

export interface MobileAppDocumentEditorProps {
    offer: MobileAppOfferData
    blocks: MobileAppBlocks
    onBlocksChange: (blocks: MobileAppBlocks) => void
    onDownloadPdf?: () => void
    isDownloading?: boolean
    offerContext?: OfferContext
}

const BLOCK_KEYS: EditableMobileAppBlockKey[] = [
    'cover', 'footer', 'vision', 'platform', 'scope', 'architecture', 'timeline', 'pricing', 'postlaunch', 'about',
]

export function MobileAppDocumentEditor({
    offer, blocks, onBlocksChange, onDownloadPdf, isDownloading, offerContext,
}: MobileAppDocumentEditorProps) {
    const { view, showSections, selectBlock, openSections, toggleSections, closePanel } = useEditorPanel(BLOCK_KEYS)
    const { zoom, zoomIn, zoomOut } = useZoom()

    const srcDoc = useMemo(
        () => applyPdfPreviewMode(buildMobileAppHtml(blocks, offer, { editorMode: true })),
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
                            title={offer.offerNumber ?? 'Oferta aplikacji mobilnej'}
                            templateType="mobile_app"
                        />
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
            storageKey="sq_preview_ratio_mobile_app"
            srcDoc={srcDoc}
            frameTitle="Podgląd szablonu Aplikacja mobilna"
            frameKey={srcDoc.length}
            zoom={zoom}
            previewClassName="overflow-auto bg-slate-100"
            onSelectBlock={selectBlock}
            panel={view && (
                <MobileAppBlockEditorPanel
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

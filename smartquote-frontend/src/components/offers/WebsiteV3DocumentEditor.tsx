// src/components/offers/WebsiteV3DocumentEditor.tsx
// Document-as-editor for the "Strona internetowa v3" offer template.
'use client'

import { useMemo, useState } from 'react'
import { Download, RefreshCw, ZoomIn, ZoomOut, Layers } from 'lucide-react'
import { DocumentEditorLayout } from '@/components/documents/DocumentEditorLayout'
import { Button } from '@/components/ui'
import { useEditorPanel } from '@/hooks/useEditorPanel'
import { useZoom, ZOOM_LABELS } from '@/hooks/useZoom'
import { applyPdfPreviewMode } from '@/lib/pdf/print-preview'
import { buildWebsiteV3Html, type WebsiteV3OfferData } from '@/lib/pdf/website-v3-html'
import type { WebsiteV3Blocks } from '@/lib/pdf/website-v3-blocks'
import { cn } from '@/lib/utils'
import type { OfferContext } from './editor/block-editors'
import { WebsiteV3BlockEditorPanel, WebsiteV3SectionManagerPanel, type EditableWV3BlockKey } from './editor/WebsiteV3BlockEditorPanel'
import { TemplateAIFillButton } from './TemplateAIFillButton'

export interface WebsiteV3DocumentEditorProps {
    offer: WebsiteV3OfferData
    blocks: WebsiteV3Blocks
    onBlocksChange: (blocks: WebsiteV3Blocks) => void
    onDownloadPdf?: () => void
    isDownloading?: boolean
    offerContext?: OfferContext
}

const BLOCK_KEYS: EditableWV3BlockKey[] = [
    'cover', 'footer', 'needs', 'packages', 'process', 'scope',
    'timeline', 'pricing', 'portfolio', 'testimonials', 'about', 'stack', 'terms',
]

export function WebsiteV3DocumentEditor({
    offer, blocks, onBlocksChange, onDownloadPdf, isDownloading, offerContext,
}: WebsiteV3DocumentEditorProps) {
    const { activeBlock, showSections, selectBlock, toggleSections, closePanel } = useEditorPanel(BLOCK_KEYS)
    const { zoom, zoomIn, zoomOut } = useZoom()
    const [refreshKey, setRefreshKey] = useState(0)
    const refresh = () => setRefreshKey(n => n + 1)

    const srcDoc = useMemo(
        () => applyPdfPreviewMode(buildWebsiteV3Html({ ...offer, blocks }, { editorMode: true })),
        [offer, blocks],
    )

    const handleSaveBlock = (updated: WebsiteV3Blocks) => {
        onBlocksChange(updated)
        closePanel()
    }

    const handleSaveSections = (updated: WebsiteV3Blocks) => {
        handleSaveBlock(updated)
        refresh()
    }

    return (
        <DocumentEditorLayout
            toolbar={(
                <>
                    <div className="flex items-center gap-2 flex-wrap border-b border-border bg-card px-4 py-2.5">
                        <TemplateAIFillButton
                            blocks={blocks}
                            onBlocksChange={onBlocksChange}
                            clientName={offer.client.name}
                            title={offer.title}
                            templateType="website_v3"
                        />
                        <Button variant="outline" size="sm" onClick={refresh}>
                            <RefreshCw className="w-4 h-4" />
                            Odśwież
                        </Button>
                        <button
                            type="button"
                            onClick={toggleSections}
                            className={cn(
                                'flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-sm font-medium transition-colors',
                                showSections
                                    ? 'border-primary/40 bg-primary/10 text-primary'
                                    : 'border-border text-muted-foreground hover:bg-secondary/60 hover:text-foreground',
                            )}
                        >
                            <Layers className="w-4 h-4" />
                            Sekcje
                        </button>
                        <div className="flex items-center gap-1 ml-auto">
                            <button type="button" onClick={zoomOut} className="p-1.5 rounded hover:bg-secondary/60 text-muted-foreground hover:text-foreground">
                                <ZoomOut className="w-4 h-4" />
                            </button>
                            <span className="text-xs font-medium w-10 text-center">{ZOOM_LABELS[zoom]}</span>
                            <button type="button" onClick={zoomIn} className="p-1.5 rounded hover:bg-secondary/60 text-muted-foreground hover:text-foreground">
                                <ZoomIn className="w-4 h-4" />
                            </button>
                        </div>
                        {onDownloadPdf && (
                            <Button variant="outline" size="sm" onClick={onDownloadPdf} isLoading={isDownloading}>
                                <Download className="w-4 h-4" />
                                PDF
                            </Button>
                        )}
                    </div>
                    <p className="border-b border-border bg-muted/20 px-4 py-2 text-xs text-muted-foreground">
                        Kliknij dowolną sekcję na podglądzie dokumentu, aby otworzyć edytor.
                    </p>
                </>
            )}
            storageKey="sq_preview_ratio_website_v3"
            srcDoc={srcDoc}
            frameTitle="Podgląd oferty — Strona internetowa - minimalistyczny"
            frameKey={`${refreshKey}:${srcDoc.length}`}
            zoom={zoom}
            previewClassName="overflow-hidden"
            onSelectBlock={selectBlock}
            panel={showSections
                ? <WebsiteV3SectionManagerPanel blocks={blocks} onSave={handleSaveSections} onClose={closePanel} />
                : activeBlock && (
                    <WebsiteV3BlockEditorPanel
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

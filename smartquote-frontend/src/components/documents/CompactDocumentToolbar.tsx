'use client'

import type { ReactNode } from 'react'
import { Download, Layers, ZoomIn, ZoomOut } from 'lucide-react'
import { Button } from '@/components/ui'
import { ZOOM_LABELS } from '@/hooks/useZoom'

interface CompactDocumentToolbarProps {
    aiFill: ReactNode
    hint: string
    zoom: number
    zoomIn: () => void
    zoomOut: () => void
    showSections?: boolean
    onToggleSections?: () => void
    onDownloadPdf?: () => void
    isDownloading?: boolean
}

export function CompactDocumentToolbar({
    aiFill, hint, zoom, zoomIn, zoomOut, showSections, onToggleSections, onDownloadPdf, isDownloading,
}: CompactDocumentToolbarProps) {
    return (
        <>
            <div className="flex items-center gap-2 flex-wrap border-b border-border bg-card px-4 py-2.5">
                {aiFill}
                <div className="flex items-center gap-1">
                    <button type="button" onClick={zoomOut} className="p-1.5 rounded hover:bg-secondary/60 text-muted-foreground hover:text-foreground">
                        <ZoomOut className="w-4 h-4" />
                    </button>
                    <span className="text-xs font-medium w-10 text-center">{ZOOM_LABELS[zoom]}</span>
                    <button type="button" onClick={zoomIn} className="p-1.5 rounded hover:bg-secondary/60 text-muted-foreground hover:text-foreground">
                        <ZoomIn className="w-4 h-4" />
                    </button>
                </div>
                {onToggleSections && (
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={onToggleSections}
                        className={showSections ? 'bg-primary/10 text-primary' : 'text-muted-foreground'}
                    >
                        <Layers className="w-4 h-4" />
                        Sekcje
                    </Button>
                )}
                {onDownloadPdf && (
                    <div className="ml-auto flex items-center gap-2">
                        <Button variant="outline" size="sm" onClick={onDownloadPdf} isLoading={isDownloading}>
                            <Download className="w-4 h-4" />
                            PDF
                        </Button>
                    </div>
                )}
            </div>

            <p className="border-b border-border bg-muted/20 px-4 py-2 text-xs text-muted-foreground">{hint}</p>
        </>
    )
}

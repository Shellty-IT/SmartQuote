'use client'

import { useEffect, useRef, type ReactNode } from 'react'
import { useResizablePanel } from '@/hooks/useResizablePanel'
import { cn } from '@/lib/utils'

interface DocumentEditorLayoutProps {
    toolbar: ReactNode
    panel: ReactNode
    storageKey: string
    srcDoc: string
    frameTitle: string
    frameKey?: string | number
    zoom: number
    previewClassName: string
    onSelectBlock: (key: string) => void
}

export function DocumentEditorLayout({
    toolbar,
    panel,
    storageKey,
    srcDoc,
    frameTitle,
    frameKey,
    zoom,
    previewClassName,
    onSelectBlock,
}: DocumentEditorLayoutProps) {
    const {
        containerRef,
        previewPanelStyle,
        editorPanelStyle,
        handleStyle,
        isDragging,
        onResizeMouseDown,
    } = useResizablePanel(storageKey)
    const iframeRef = useRef<HTMLIFrameElement>(null)
    const panelOpen = Boolean(panel)

    useEffect(() => {
        const handler = (event: MessageEvent) => {
            if (event.source !== iframeRef.current?.contentWindow) return
            if (event.data?.type === 'sq:editBlock') onSelectBlock(event.data.blockKey)
            if (event.data?.type === 'sq:editSection') onSelectBlock(event.data.sectionKey)
        }
        window.addEventListener('message', handler)
        return () => window.removeEventListener('message', handler)
    }, [onSelectBlock])

    return (
        <div className="flex h-[clamp(520px,calc(100vh-190px),900px)] min-h-0 flex-col gap-0 rounded-2xl border border-border bg-card shadow-sm overflow-hidden">
            {toolbar}

            <div ref={containerRef} className="flex flex-1 min-h-0">
                <div
                    className={cn(
                        'min-w-0',
                        previewClassName,
                        panelOpen ? 'flex-shrink-0' : 'flex-1',
                        !isDragging && 'transition-all duration-300',
                    )}
                    style={panelOpen ? previewPanelStyle : undefined}
                >
                    <div style={{ transformOrigin: 'top left', transform: `scale(${zoom})`, width: `${100 / zoom}%`, height: `${100 / zoom}%` }}>
                        <iframe
                            ref={iframeRef}
                            key={frameKey}
                            srcDoc={srcDoc}
                            title={frameTitle}
                            sandbox="allow-scripts"
                            className={cn('h-full w-full border-0', isDragging && 'pointer-events-none')}
                        />
                    </div>
                </div>

                {panelOpen && (
                    <div
                        role="separator"
                        aria-orientation="vertical"
                        title="Zmień szerokość podglądu"
                        onMouseDown={onResizeMouseDown}
                        className={cn(
                            'group relative z-20 cursor-col-resize bg-border/70 hover:bg-primary/30',
                            !isDragging && 'transition-colors',
                            isDragging && 'bg-primary/30',
                        )}
                        style={handleStyle}
                    >
                        <div className="absolute inset-y-0 left-1/2 w-px -translate-x-1/2 bg-border group-hover:bg-primary/50" />
                    </div>
                )}

                <div
                    className={cn(
                        'min-w-0 overflow-hidden border-l border-border',
                        panelOpen ? '' : 'w-0 flex-shrink-0',
                        !isDragging && 'transition-all duration-300',
                    )}
                    style={panelOpen ? editorPanelStyle : undefined}
                >
                    {panel}
                </div>
            </div>
        </div>
    )
}

// src/components/offers/editor/ProposalDocumentEditor.tsx
// Document-as-editor for the "Strona internetowa" proposal template.
// Renders the proposal HTML in an iframe. User clicks a section → side panel opens.
// Panel edits → srcdoc is updated → iframe re-renders the updated document.
'use client'

import { useMemo, useState } from 'react'
import { DocumentEditorLayout } from '@/components/documents/DocumentEditorLayout'
import { DocumentToolbar } from '@/components/documents/DocumentToolbar'
import { TemplateAIFillButton } from '@/components/offers/TemplateAIFillButton'
import { useEditorPanel } from '@/hooks/useEditorPanel'
import { useZoom } from '@/hooks/useZoom'
import { applyPdfPreviewMode } from '@/lib/pdf/print-preview'
import { ALL_SECTION_KEYS, type ProposalBlocks } from '@/lib/pdf/proposal-blocks'
import { buildProposalHtml, type ProposalOfferData } from '@/lib/pdf/proposal-html'
import {
    BlockEditorPanel,
    SectionManagerPanel,
    type EditableBlockKey,
    type OfferContext,
} from './BlockEditorPanel'

export interface ProposalDocumentEditorProps {
    /** Offer data used to render the document. `blocks` field may be null (defaults used). */
    offer: ProposalOfferData
    /** Current blocks state */
    blocks: ProposalBlocks
    /** Called when the user saves block edits. Parent is responsible for persisting. */
    onBlocksChange: (blocks: ProposalBlocks) => void
    /** Optional: download PDF button handler */
    onDownloadPdf?: () => void
    isDownloading?: boolean
}

const BLOCK_KEYS: EditableBlockKey[] = ['header', 'footer', ...ALL_SECTION_KEYS]

export function ProposalDocumentEditor({
    offer, blocks, onBlocksChange, onDownloadPdf, isDownloading,
}: ProposalDocumentEditorProps) {
    const { activeBlock, showSections, selectBlock, toggleSections, closePanel } = useEditorPanel(BLOCK_KEYS)
    const { zoom, zoomIn, zoomOut } = useZoom()
    const [refreshKey, setRefreshKey] = useState(0)
    const refresh = () => setRefreshKey(n => n + 1)

    const srcDoc = useMemo(
        () => applyPdfPreviewMode(buildProposalHtml({ ...offer, blocks }, { editorMode: true })),
        [offer, blocks],
    )

    const offerContext: OfferContext = {
        title: offer.title,
        clientName: offer.client.name,
        totalGross: offer.totalGross,
        currency: offer.currency,
    }

    const handleSaveBlock = (updated: ProposalBlocks) => {
        onBlocksChange(updated)
        closePanel()
    }

    const handleSaveSections = (updated: ProposalBlocks) => {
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
                            templateType="proposal"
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
            storageKey="sq_preview_ratio_offer"
            srcDoc={srcDoc}
            frameTitle="Podgląd oferty"
            frameKey={`${refreshKey}:${srcDoc.length}`}
            zoom={zoom}
            previewClassName="overflow-auto bg-[#CDD2E2]"
            onSelectBlock={selectBlock}
            panel={showSections
                ? <SectionManagerPanel blocks={blocks} onSave={handleSaveSections} onClose={closePanel} />
                : activeBlock && (
                    <BlockEditorPanel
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

// src/components/offers/ClassicDocumentEditor.tsx
// Document-as-editor for the "Uniwersalny - systemowy" (classic) offer template.
// Live iframe preview of the classic PDF + click-to-edit side panel. Edits the
// offer's real fields (title/description/terms + line items) — NOT a blocks JSONB.
'use client'

import { useMemo } from 'react'
import { CompactDocumentToolbar } from '@/components/documents/CompactDocumentToolbar'
import { DocumentEditorLayout } from '@/components/documents/DocumentEditorLayout'
import { ToolbarDivider } from '@/components/documents/DocumentToolbar'
import { TemplateAIFillButton } from './TemplateAIFillButton'
import { ClassicBlockEditorPanel, type EditableClassicKey } from './editor/ClassicBlockEditorPanel'
import { buildClassicHtml, type ClassicOfferData } from '@/lib/pdf/classic-html'
import { applyPdfPreviewMode } from '@/lib/pdf/print-preview'
import { calculateItemTotal } from '@/app/dashboard/offers/hooks/useOfferForm'
import type { OfferDetails, ExtendedOfferItem, OfferTotalsData } from '@/app/dashboard/offers/new/types'
import { useEditorPanel } from '@/hooks/useEditorPanel'
import { useZoom } from '@/hooks/useZoom'

const BLOCK_KEYS: EditableClassicKey[] = ['info', 'description', 'items', 'terms']

// Classic renders description/terms as plain text (esc + white-space:pre-line).
// Strip any legacy rich-text markup so the preview never shows stray tags.
function toPlainText(v: string): string {
    if (!v) return ''
    if (!/[<&]/.test(v)) return v
    return v
        .replace(/<\s*br\s*\/?>/gi, '\n')
        .replace(/<\/(p|div|li|h[1-6])\s*>/gi, '\n')
        .replace(/<[^>]+>/g, '')
        .replace(/&nbsp;/gi, ' ')
        .replace(/&amp;/gi, '&')
        .replace(/&lt;/gi, '<')
        .replace(/&gt;/gi, '>')
        .replace(/\n{3,}/g, '\n\n')
        .trim()
}

export interface ClassicDocumentEditorProps {
    number: string
    createdAt: string
    currency?: string
    status?: string
    previewClient: ClassicOfferData['client']
    previewUser: ClassicOfferData['user']
    details: OfferDetails
    onUpdate: <K extends keyof OfferDetails>(field: K, value: OfferDetails[K]) => void
    items: ExtendedOfferItem[]
    totals: OfferTotalsData
    uniqueVariants: string[]
    onAddItem: () => void
    onRemoveItem: (index: number) => void
    onUpdateItem: (index: number, field: keyof ExtendedOfferItem, value: string | number | boolean) => void
    clientName: string
    onDownloadPdf?: () => void
    isDownloading?: boolean
}

export function ClassicDocumentEditor({
    number,
    createdAt,
    currency = 'PLN',
    status = 'DRAFT',
    previewClient,
    previewUser,
    details,
    onUpdate,
    items,
    totals,
    uniqueVariants,
    onAddItem,
    onRemoveItem,
    onUpdateItem,
    clientName,
    onDownloadPdf,
    isDownloading,
}: ClassicDocumentEditorProps) {
    const { activeBlock, selectBlock, closePanel } = useEditorPanel(BLOCK_KEYS)
    const { zoom, zoomIn, zoomOut } = useZoom()

    const offerData = useMemo<ClassicOfferData>(() => {
        const mappedItems = items.map((it) => {
            const { totalNet } = calculateItemTotal(it)
            return {
                name: it.name,
                description: it.description || null,
                quantity: it.quantity ?? 0,
                unit: it.unit ?? 'szt.',
                unitPrice: it.unitPrice ?? 0,
                vatRate: it.vatRate ?? 23,
                discount: it.discount ?? 0,
                totalNet,
                variantName: it.variantName.trim() || null,
            }
        })
        return {
            number,
            title: details.title,
            description: toPlainText(details.description),
            terms: toPlainText(details.terms),
            status,
            totalNet: totals.totalNet,
            totalVat: totals.totalVat,
            totalGross: totals.totalGross,
            currency,
            validUntil: details.validUntil || null,
            paymentDays: details.paymentDays,
            createdAt,
            client: previewClient,
            user: previewUser,
            items: mappedItems,
        }
    }, [number, details, status, totals, currency, createdAt, previewClient, previewUser, items])

    const srcDoc = useMemo(() => applyPdfPreviewMode(buildClassicHtml(offerData, { editorMode: true })), [offerData])

    // AI-fill operates on the flat classic fields (title/description/terms/notes).
    // Map the returned patch back through onUpdate, key by key.
    const aiBlocks = useMemo(() => ({
        title: details.title,
        description: details.description,
        terms: details.terms,
        notes: details.notes,
    }), [details.title, details.description, details.terms, details.notes])

    return (
        <DocumentEditorLayout
            toolbar={(
                <CompactDocumentToolbar
                    aiFill={(
                        <>
                            <TemplateAIFillButton
                                blocks={aiBlocks}
                                onBlocksChange={(updated) => {
                                    const u = updated as Partial<typeof aiBlocks>
                                    // The AI may return description/terms as HTML, but the classic
                                    // template renders them as plain text (esc + pre-line). Store
                                    // plain text so the real PDF never shows stray markup.
                                    if (typeof u.title === 'string') onUpdate('title', u.title)
                                    if (typeof u.description === 'string') onUpdate('description', toPlainText(u.description))
                                    if (typeof u.terms === 'string') onUpdate('terms', toPlainText(u.terms))
                                    if (typeof u.notes === 'string') onUpdate('notes', u.notes)
                                }}
                                clientName={clientName}
                                title={details.title}
                                templateType="classic"
                            />
                            <ToolbarDivider />
                        </>
                    )}
                    hint="Kliknij dowolną sekcję w podglądzie (dane, opis, pozycje, warunki), aby ją edytować."
                    zoom={zoom}
                    zoomIn={zoomIn}
                    zoomOut={zoomOut}
                    onDownloadPdf={onDownloadPdf}
                    isDownloading={isDownloading}
                />
            )}
            storageKey="sq_preview_ratio_classic"
            srcDoc={srcDoc}
            frameTitle="Podgląd oferty klasycznej"
            zoom={zoom}
            previewClassName="overflow-auto bg-slate-100"
            onSelectBlock={selectBlock}
            panel={activeBlock && (
                <ClassicBlockEditorPanel
                    activeKey={activeBlock}
                    details={details}
                    onUpdate={onUpdate}
                    items={items}
                    totals={totals}
                    uniqueVariants={uniqueVariants}
                    onAddItem={onAddItem}
                    onRemoveItem={onRemoveItem}
                    onUpdateItem={onUpdateItem}
                    onClose={closePanel}
                />
            )}
        />
    )
}

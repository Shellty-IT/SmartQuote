'use client'

import Link from 'next/link'
import { Eye, Download, Pencil } from 'lucide-react'
import { Button } from '@/components/ui'
import { Button as LinkButton } from '@/components/ui/Button'
import { PdfPreviewModal } from '@/components/pdf/PdfPreviewModal'
import { usePdfPreview } from '@/hooks/usePdfPreview'
import { useTranslations } from '@/i18n'
import { downloadOfferDocument, getOfferEditPath } from '@/lib/document-pdf'
import type { Offer } from '@/types'

interface ClassicTemplateProps {
    offer: Offer
    onDownload: () => void
    isDownloading: boolean
}

export function ClassicTemplate({ offer, onDownload, isDownloading }: ClassicTemplateProps) {
    const tr = useTranslations('offerDetail')
    const ttr = tr.template
    const preview = usePdfPreview()

    return (
        <div className="space-y-6">
            <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-border bg-card p-4 shadow-card">
                {/* Classic offers have no block editor here — their content (line
                    items, pricing, details) is edited through the offer wizard.
                    Without this link, this tab looks like a dead end. */}
                <LinkButton asChild>
                    <Link href={getOfferEditPath(offer.id, 'classic')}>
                        <Pencil className="h-4 w-4" />
                        {ttr.editItemsBtn}
                    </Link>
                </LinkButton>
                <Button
                    variant="outline"
                    onClick={() => preview.open(() => downloadOfferDocument(offer.id, 'classic'), () => tr.toasts.pdfError)}
                    disabled={preview.isLoading}
                >
                    <Eye className="h-4 w-4" />
                    {preview.isLoading ? '…' : ttr.previewBtn}
                </Button>
                <Button variant="outline" onClick={onDownload} disabled={isDownloading}>
                    <Download className="h-4 w-4" />
                    {isDownloading ? '…' : ttr.downloadBtn}
                </Button>
                <p className="flex-1 text-xs text-muted-foreground">{ttr.classicHint}</p>
            </div>

            <PdfPreviewModal
                isOpen={preview.isOpen}
                onClose={preview.close}
                pdfUrl={preview.url}
                error={preview.error}
                title={ttr.previewTitle.replace('{number}', offer.number)}
                frameTitle={ttr.previewFrameTitle}
                openInNewTabLabel={ttr.openInNewTab}
                loadingLabel={ttr.loadingPreview}
            />
        </div>
    )
}

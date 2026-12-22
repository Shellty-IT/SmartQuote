// src/app/dashboard/offers/[id]/components/template/TemplateTab.tsx
'use client'

import { useState } from 'react'
import { useToast } from '@/contexts/ToastContext'
import { useTranslations } from '@/i18n'
import { downloadOfferDocument, normalizeOfferTemplate, offerFilename } from '@/lib/document-pdf'
import { downloadBlob } from '@/lib/utils'
import type { Offer } from '@/types'
import { BlockTemplate } from './BlockTemplate'
import { ClassicTemplate } from './ClassicTemplate'

interface TemplateTabProps {
    offer: Offer
    onSaved: () => void
}

export function TemplateTab({ offer, onSaved }: TemplateTabProps) {
    const { toasts } = useTranslations('offerDetail')
    const toast = useToast()
    const type = normalizeOfferTemplate(offer.templateType)
    const [isDownloading, setIsDownloading] = useState(false)

    const handleDownload = async () => {
        setIsDownloading(true)
        try {
            downloadBlob(await downloadOfferDocument(offer.id, type), offerFilename(offer.number))
            toast.success(toasts.pdfDownloaded, offer.number)
        } catch {
            toast.error(toasts.pdfError, offer.number)
        } finally {
            setIsDownloading(false)
        }
    }

    return type === 'classic' ? (
        <ClassicTemplate offer={offer} onDownload={handleDownload} isDownloading={isDownloading} />
    ) : (
        <BlockTemplate
            key={type}
            type={type}
            offer={offer}
            onSaved={onSaved}
            onDownload={handleDownload}
            isDownloading={isDownloading}
        />
    )
}

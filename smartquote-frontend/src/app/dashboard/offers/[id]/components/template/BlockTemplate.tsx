'use client'

import { useCallback, useMemo, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { OfferTemplateEditor } from '@/components/offers/OfferTemplateEditor'
import { useToast } from '@/contexts/ToastContext'
import { useOfferIssuer } from '@/hooks/useOfferIssuer'
import { useTranslations } from '@/i18n'
import { offersApi } from '@/lib/api'
import { mergeOfferBlocks, type OfferBlocks, type OfferBlockTemplate } from '@/lib/pdf/offer-block-registry'
import type { OfferPreview } from '@/lib/pdf/offer-preview-data'
import { offerKeys } from '@/lib/queryKeys'
import type { Offer } from '@/types'

interface BlockTemplateProps<K extends OfferBlockTemplate> {
    type: K
    offer: Offer
    onSaved: () => void
    onDownload: () => void
    isDownloading: boolean
}

export function BlockTemplate<K extends OfferBlockTemplate>({
    type,
    offer,
    onSaved,
    onDownload,
    isDownloading,
}: BlockTemplateProps<K>) {
    const { saveError } = useTranslations('offerDetail').template
    const queryClient = useQueryClient()
    const toast = useToast()
    const issuer = useOfferIssuer()
    const recipient = offer.client ?? offer.lead
    const clientName = recipient?.name ?? ''
    const clientCompany = recipient?.company ?? null
    const [blocks, setBlocks] = useState<OfferBlocks[K]>(() => mergeOfferBlocks[type](offer.blocks, clientName))

    const preview = useMemo<OfferPreview>(() => ({
        number: offer.number,
        title: offer.title,
        totalNet: Number(offer.totalNet ?? 0),
        totalGross: Number(offer.totalGross ?? 0),
        currency: offer.currency ?? 'PLN',
        paymentDays: offer.paymentDays ?? 14,
        createdAt: offer.createdAt,
        validUntil: offer.validUntil,
        client: { name: clientName, company: clientCompany },
    }), [offer, clientName, clientCompany])

    const offerContext = useMemo(() => ({
        title: preview.title,
        clientName,
        totalGross: preview.totalGross,
        currency: preview.currency,
    }), [preview, clientName])

    const handleBlocksChange = useCallback(async (updated: OfferBlocks[K]) => {
        setBlocks(updated)
        try {
            await offersApi.update(offer.id, { blocks: updated })
            await Promise.all([
                queryClient.invalidateQueries({ queryKey: offerKeys.detail(offer.id) }),
                queryClient.invalidateQueries({ queryKey: offerKeys.all }),
                queryClient.invalidateQueries({ queryKey: offerKeys.stats }),
            ])
            onSaved()
        } catch {
            toast.error(saveError, offer.number)
        }
    }, [offer.id, offer.number, queryClient, onSaved, toast, saveError])

    return (
        <OfferTemplateEditor
            type={type}
            offer={preview}
            issuer={issuer}
            blocks={blocks}
            onBlocksChange={handleBlocksChange}
            onDownloadPdf={onDownload}
            isDownloading={isDownloading}
            offerContext={offerContext}
        />
    )
}

'use client'

import { useMemo } from 'react'
import { OfferTemplateEditor } from '@/components/offers/OfferTemplateEditor'
import { useOfferIssuer } from '@/hooks/useOfferIssuer'
import type { OfferBlocks, OfferBlockTemplate } from '@/lib/pdf/offer-block-registry'
import type { OfferPreview } from '@/lib/pdf/offer-preview-data'
import type { Client } from '@/types'

interface StepTexts {
    name: string
    titlePlaceholder: string
    defaultTitle: string
    hint?: string
}

const DEFAULT_HINT = 'Kliknij dowolną sekcję na dokumencie, aby edytować jej treść.'

const STEP_TEXTS: Record<OfferBlockTemplate, StepTexts> = {
    proposal: {
        name: 'Strona internetowa - v1',
        titlePlaceholder: 'Wpisz nazwę oferty...',
        defaultTitle: 'Nowa oferta',
        hint: `${DEFAULT_HINT} Szare sekcje są wyłączone — kliknij, aby włączyć i edytować.`,
    },
    shop: { name: 'Sklep internetowy', titlePlaceholder: 'Wpisz nazwę oferty...', defaultTitle: 'Nowa oferta' },
    website_v2: { name: 'Strona internetowa - domyślny', titlePlaceholder: 'Wpisz nazwę oferty...', defaultTitle: 'Nowa oferta' },
    website_v3: { name: 'Strona internetowa - zaawansowany', titlePlaceholder: 'Wpisz nazwę oferty...', defaultTitle: 'Nowa oferta' },
    support: { name: 'Wsparcie IT / SLA', titlePlaceholder: 'np. Wsparcie IT — Nazwa Firmy...', defaultTitle: 'Oferta wsparcia IT' },
    mobile_app: { name: 'Aplikacja mobilna - zaawansowany', titlePlaceholder: 'np. Aplikacja mobilna — Nazwa Firmy...', defaultTitle: 'Oferta aplikacji mobilnej' },
    mobile_simple: { name: 'Aplikacja mobilna - domyślny', titlePlaceholder: 'np. Aplikacja mobilna — Nazwa Firmy...', defaultTitle: 'Oferta aplikacji mobilnej' },
    universal: { name: 'Uniwersalny - klasyczny', titlePlaceholder: 'np. Oferta — Nazwa Firmy...', defaultTitle: 'Oferta' },
}

interface StepDocumentTemplateProps<K extends OfferBlockTemplate> {
    type: K
    client: Pick<Client, 'name' | 'company'> | null
    offerTitle: string
    onTitleChange: (title: string) => void
    totalNet: number
    totalGross: number
    validUntil: string
    paymentDays: number
    blocks: OfferBlocks[K]
    onBlocksChange: (blocks: OfferBlocks[K]) => void
}

export default function StepDocumentTemplate<K extends OfferBlockTemplate>({
    type,
    client,
    offerTitle,
    onTitleChange,
    totalNet,
    totalGross,
    validUntil,
    paymentDays,
    blocks,
    onBlocksChange,
}: StepDocumentTemplateProps<K>) {
    const texts = STEP_TEXTS[type]
    const issuer = useOfferIssuer()
    const title = offerTitle || texts.defaultTitle
    const clientName = client?.name ?? 'Klient'
    const clientCompany = client?.company ?? null

    const offer = useMemo<OfferPreview>(() => ({
        number: 'PODGLĄD',
        title,
        totalNet,
        totalGross,
        currency: 'PLN',
        paymentDays,
        createdAt: new Date().toISOString(),
        validUntil: validUntil || null,
        client: { name: clientName, company: clientCompany },
    }), [title, totalNet, totalGross, validUntil, paymentDays, clientName, clientCompany])

    const offerContext = useMemo(
        () => ({ title, clientName, totalGross, currency: 'PLN' }),
        [title, clientName, totalGross],
    )

    return (
        <div className="flex flex-col gap-4">
            <div>
                <h2 className="text-lg font-semibold text-foreground">Szablon: {texts.name}</h2>
                <p className="text-sm text-muted-foreground mt-0.5">{texts.hint ?? DEFAULT_HINT}</p>
            </div>

            <div className="flex flex-col gap-1">
                <label htmlFor="offer-template-title" className="text-sm font-medium text-foreground">Nazwa oferty</label>
                <input
                    id="offer-template-title"
                    type="text"
                    value={offerTitle}
                    onChange={(e) => onTitleChange(e.target.value)}
                    placeholder={texts.titlePlaceholder}
                    className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                />
            </div>

            <OfferTemplateEditor
                type={type}
                offer={offer}
                issuer={issuer}
                blocks={blocks}
                onBlocksChange={onBlocksChange}
                offerContext={offerContext}
            />
        </div>
    )
}

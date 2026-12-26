// src/app/dashboard/offer-templates/components/DocumentTemplatesTab.tsx
// Offer document templates — one editor per template type, all saved to localStorage.
'use client'

import { useMemo, useState } from 'react'
import { FileText } from 'lucide-react'
import { OfferTemplateEditor } from '@/components/offers/OfferTemplateEditor'
import { useOfferIssuer } from '@/hooks/useOfferIssuer'
import { useStoredTemplate } from '@/hooks/useStoredTemplate'
import { useTranslations } from '@/i18n'
import {
    CLASSIC_OFFER_SETTINGS_KEY,
    mergeClassicOfferSettings,
    OFFER_DEFAULTS_KEYS,
    type ClassicOfferSettings,
} from '@/lib/default-templates'
import type { OfferDocumentTemplate } from '@/lib/document-pdf'
import { mergeOfferBlocks, type OfferBlockTemplate } from '@/lib/pdf/offer-block-registry'
import type { OfferIssuer, OfferPreview } from '@/lib/pdf/offer-preview-data'
import { cn } from '@/lib/utils'
import { StoredTemplateHeader } from './StoredTemplateHeader'

// ── Classic (systemowy) template editor ──────────────────────────────────────

function ClassicTemplateEditor() {
    const tr = useTranslations('offerTemplatesPage')
    const { value: settings, isSaved, update: updateSettings, reset } = useStoredTemplate(
        CLASSIC_OFFER_SETTINGS_KEY,
        mergeClassicOfferSettings,
    )

    function update<K extends keyof ClassicOfferSettings>(field: K, value: ClassicOfferSettings[K]) {
        updateSettings({ ...settings, [field]: value })
    }

    return (
        <div className="space-y-4">
            <StoredTemplateHeader
                hint={tr.proposalAutoSave}
                resetConfirm={tr.proposalResetConfirm}
                isSaved={isSaved}
                onReset={reset}
            />
            <div className="rounded-2xl border border-border bg-card p-6 shadow-card space-y-6">
                {/* Header info */}
                <div className="flex items-start gap-4 pb-5 border-b border-border">
                    <div className="flex-shrink-0 rounded-xl bg-primary/10 p-3 text-primary">
                        <FileText className="h-6 w-6" />
                    </div>
                    <div className="flex-1 min-w-0">
                        <h3 className="font-semibold text-foreground text-base mb-1">Szablon systemowy PDF</h3>
                        <p className="text-sm text-muted-foreground leading-relaxed">
                            Wygląd generowany automatycznie przez system. Poniższe wartości stosowane jako domyślne przy tworzeniu nowej oferty.
                            Logo i dane firmowe pobierane są z{' '}
                            <span
                                className="font-medium text-primary cursor-pointer hover:underline"
                                onClick={() => window.open('/dashboard/settings', '_blank')}
                            >
                                Ustawień → Firma
                            </span>.
                        </p>
                    </div>
                </div>

                {/* Fields */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                    <div>
                        <label className="block text-sm font-medium text-foreground mb-1.5">Termin płatności (dni)</label>
                        <input
                            type="number"
                            min={0}
                            max={365}
                            value={settings.paymentDays}
                            onChange={(e) => update('paymentDays', Math.max(0, parseInt(e.target.value) || 0))}
                            className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
                        />
                    </div>
                </div>

                <div>
                    <label className="block text-sm font-medium text-foreground mb-1.5">Domyślne warunki płatności</label>
                    <textarea
                        value={settings.terms}
                        onChange={(e) => update('terms', e.target.value)}
                        rows={4}
                        className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground text-sm resize-y focus:outline-none focus:ring-2 focus:ring-primary/40"
                        placeholder="Np. Płatność przelewem w ciągu 14 dni od wystawienia faktury..."
                    />
                </div>

                <div>
                    <label className="block text-sm font-medium text-foreground mb-1.5">Domyślne uwagi</label>
                    <textarea
                        value={settings.notes}
                        onChange={(e) => update('notes', e.target.value)}
                        rows={3}
                        className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground text-sm resize-y focus:outline-none focus:ring-2 focus:ring-primary/40"
                        placeholder="Np. Oferta ważna 30 dni od daty wystawienia..."
                    />
                </div>

                {/* What's included */}
                <div className="pt-4 border-t border-border">
                    <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">{tr.contentsLabel}</p>
                    <ul className="text-xs text-muted-foreground space-y-1 columns-2 gap-4">
                        {([tr.classicOfferContent1, tr.classicOfferContent2, tr.classicOfferContent3, tr.classicOfferContent4, tr.classicOfferContent5] as string[]).map((item) => (
                            <li key={item} className="break-inside-avoid">• {item}</li>
                        ))}
                    </ul>
                </div>
            </div>
        </div>
    )
}

interface BlockTemplateEditorProps<K extends OfferBlockTemplate> {
    type: K
    issuer: OfferIssuer
}

function BlockTemplateEditor<K extends OfferBlockTemplate>({ type, issuer }: BlockTemplateEditorProps<K>) {
    const tr = useTranslations('offerTemplatesPage')
    const { value: blocks, isSaved, update, reset } = useStoredTemplate(OFFER_DEFAULTS_KEYS[type], mergeOfferBlocks[type])
    const offer = useMemo<OfferPreview>(() => ({
        number: 'SZABLON',
        title: 'Przykładowy dokument',
        totalNet: 0,
        totalGross: 0,
        currency: 'PLN',
        paymentDays: 14,
        createdAt: new Date().toISOString(),
        client: { name: 'Przykładowy Klient', company: null },
    }), [])

    return (
        <div className="space-y-3">
            <StoredTemplateHeader
                hint={tr.proposalAutoSave}
                resetConfirm={tr.proposalResetConfirm}
                isSaved={isSaved}
                onReset={reset}
            />
            <OfferTemplateEditor type={type} offer={offer} issuer={issuer} blocks={blocks} onBlocksChange={update} />
        </div>
    )
}

// ── Main export ───────────────────────────────────────────────────────────────

const DOC_TYPE_META: { key: OfferDocumentTemplate; label: string; icon: string }[] = [
    { key: 'classic', label: 'Uniwersalny - systemowy', icon: '📄' },
    { key: 'universal', label: 'Uniwersalny - klasyczny', icon: '💼' },
    { key: 'proposal', label: 'Strona internetowa - v1', icon: '🌐' },
    { key: 'website_v2', label: 'Strona internetowa - domyślny', icon: '🖥' },
    { key: 'website_v3', label: 'Strona internetowa - zaawansowany', icon: '✨' },
    { key: 'mobile_simple', label: 'Aplikacja mobilna - domyślny', icon: '✅' },
    { key: 'mobile_app', label: 'Aplikacja mobilna - zaawansowany', icon: '📱' },
    { key: 'shop', label: 'Sklep internetowy', icon: '🛒' },
    { key: 'support', label: 'Wsparcie IT / SLA', icon: '🛡' },
]

const FAMILY_ICONS: Partial<Record<OfferDocumentTemplate, string>> = {
    proposal: '🌐',
    website_v2: '🌐',
    website_v3: '🌐',
    mobile_app: '📱',
    mobile_simple: '📱',
}

export function DocumentTemplatesTab() {
    const tr = useTranslations('offerTemplatesPage')
    const issuer = useOfferIssuer()
    const [docType, setDocType] = useState<OfferDocumentTemplate>('classic')

    return (
        <div className="space-y-5">
            <div>
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3">{tr.docTypeLabel}</p>
                <div className="flex gap-2 flex-wrap">
                    {DOC_TYPE_META.map((t) => (
                        <button
                            key={t.key}
                            type="button"
                            onClick={() => setDocType(t.key)}
                            className={cn(
                                'flex items-center gap-2 rounded-xl border-2 px-3 py-2 text-sm font-medium transition-all',
                                docType === t.key
                                    ? 'border-primary bg-primary/5 text-primary'
                                    : 'border-border bg-card text-muted-foreground hover:border-border/60 hover:text-foreground',
                            )}
                        >
                            <span>{FAMILY_ICONS[t.key] ?? t.icon}</span>
                            {t.label}
                        </button>
                    ))}
                </div>
            </div>

            {docType === 'classic'
                ? <ClassicTemplateEditor />
                : <BlockTemplateEditor key={docType} type={docType} issuer={issuer} />}
        </div>
    )
}

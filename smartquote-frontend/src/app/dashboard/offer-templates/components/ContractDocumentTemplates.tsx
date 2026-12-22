// src/app/dashboard/offer-templates/components/ContractDocumentTemplates.tsx
// Contract document templates tab — Classic info card + editable HTML templates.
'use client'

import { useState } from 'react'
import { FileSignature } from 'lucide-react'
import { ContractBlocksEditor } from '@/components/contracts/editor/ContractBlocksEditor'
import { useStoredTemplate } from '@/hooks/useStoredTemplate'
import { useTranslations } from '@/i18n'
import { CONTRACT_DEFAULTS_KEYS } from '@/lib/default-templates'
import type { ContractDocumentTemplate } from '@/lib/document-pdf'
import { mergeContractBlocks, type ContractBlockTemplate } from '@/lib/pdf/contract-block-registry'
import { cn } from '@/lib/utils'
import { StoredTemplateHeader } from './StoredTemplateHeader'

// ── Classic contract info card ────────────────────────────────────────────────

function ClassicContractCard() {
    const tr = useTranslations('offerTemplatesPage')

    return (
        <div className="rounded-2xl border border-border bg-card p-6 shadow-card space-y-4">
            <div className="flex items-start gap-4">
                <div className="flex-shrink-0 rounded-xl bg-primary/10 p-3 text-primary">
                    <FileSignature className="h-6 w-6" />
                </div>
                <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                        <h3 className="font-semibold text-foreground text-base">{tr.contractClassicTitle}</h3>
                        <span className="px-2 py-0.5 text-xs rounded-full bg-muted text-muted-foreground font-medium">
                            {tr.contractActiveBadge}
                        </span>
                    </div>
                    <p className="text-sm text-muted-foreground leading-relaxed">{tr.contractClassicDesc}</p>
                </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-border">
                <div className="rounded-lg bg-secondary/40 p-3">
                    <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1">{tr.contentsLabel}</p>
                    <ul className="text-xs text-foreground space-y-1">
                        {([
                            tr.contractContent1,
                            tr.contractContent2,
                            tr.contractContent3,
                            tr.contractContent4,
                            tr.contractContent5,
                        ] as string[]).map((item) => (
                            <li key={item}>• {item}</li>
                        ))}
                    </ul>
                </div>
                <div className="rounded-lg bg-secondary/40 p-3">
                    <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1">{tr.customizeLabel}</p>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                        {tr.contractCustomizeDesc.split('{link}')[0]}
                        <span
                            className="font-medium text-primary cursor-pointer"
                            onClick={() => window.open('/dashboard/settings', '_blank')}
                        >
                            {tr.settingsLink}
                        </span>
                        {tr.contractCustomizeDesc.split('{link}')[1]}
                    </p>
                </div>
            </div>
        </div>
    )
}

function BlockTemplateEditor<K extends ContractBlockTemplate>({ type }: { type: K }) {
    const tr = useTranslations('offerTemplatesPage')
    const { value: blocks, isSaved, update, reset } = useStoredTemplate(CONTRACT_DEFAULTS_KEYS[type], mergeContractBlocks[type])

    return (
        <div className="space-y-3">
            <StoredTemplateHeader
                hint={tr.contractShortAutoSave}
                resetConfirm={tr.contractShortResetConfirm}
                isSaved={isSaved}
                onReset={reset}
            />
            <ContractBlocksEditor type={type} blocks={blocks} onBlocksChange={update} />
        </div>
    )
}

// ── Main export ───────────────────────────────────────────────────────────────

export function ContractDocumentTemplates() {
    const tr = useTranslations('offerTemplatesPage')
    const [docType, setDocType] = useState<ContractDocumentTemplate>('classic')

    const DOC_TYPES: { key: ContractDocumentTemplate; label: string }[] = [
        { key: 'classic', label: tr.contractTypeClassic },
        { key: 'short', label: tr.contractTypeShort },
        { key: 'mobile', label: tr.contractTypeMobile },
        { key: 'services', label: tr.contractTypeServices },
        { key: 'dedicated', label: tr.contractTypeDedicated },
        { key: 'sla', label: tr.contractTypeSla },
    ]

    return (
        <div className="space-y-5">
            <div>
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3">{tr.docTypeLabel}</p>
                <div className="flex gap-2 flex-wrap">
                    {DOC_TYPES.map((t) => (
                        <button
                            key={t.key}
                            type="button"
                            onClick={() => setDocType(t.key)}
                            className={cn(
                                'flex items-center gap-2 rounded-xl border-2 px-4 py-2.5 text-sm font-medium transition-all',
                                docType === t.key
                                    ? 'border-primary bg-primary/5 text-primary'
                                    : 'border-border bg-card text-muted-foreground hover:border-border/60 hover:text-foreground',
                            )}
                        >
                            <FileSignature className="h-4 w-4" />
                            {t.label}
                        </button>
                    ))}
                </div>
            </div>

            {docType === 'classic'
                ? <ClassicContractCard />
                : <BlockTemplateEditor key={docType} type={docType} />}
        </div>
    )
}

'use client'

import { RotateCcw } from 'lucide-react'
import { Button } from '@/components/ui'
import { useTranslations } from '@/i18n'

interface StoredTemplateHeaderProps {
    hint: string
    resetConfirm: string
    isSaved: boolean
    onReset: () => void
}

export function StoredTemplateHeader({ hint, resetConfirm, isSaved, onReset }: StoredTemplateHeaderProps) {
    const tr = useTranslations('offerTemplatesPage')

    return (
        <div className="flex items-center justify-between gap-4 flex-wrap">
            <p className="text-sm text-muted-foreground">{hint}</p>
            <div className="flex items-center gap-3 shrink-0">
                {isSaved && <span className="text-xs text-green-600 font-medium">{tr.proposalSaved}</span>}
                <Button variant="outline" size="sm" onClick={() => { if (confirm(resetConfirm)) onReset() }}>
                    <RotateCcw className="h-3.5 w-3.5" />
                    {tr.proposalReset}
                </Button>
            </div>
        </div>
    )
}

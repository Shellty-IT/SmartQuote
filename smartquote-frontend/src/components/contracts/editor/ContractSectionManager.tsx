'use client'

import { useState } from 'react'
import { ChevronUp, ChevronDown, Eye, EyeOff, RotateCcw } from 'lucide-react'
import { PanelHeader, SaveBar } from './contract-panel-fields'

interface ContractSectionManagerProps<TKey extends string> {
    sections: TKey[]
    allSections: readonly TKey[]
    defaultSections: readonly TKey[]
    labels: Record<TKey, string>
    onSave: (sections: TKey[]) => void
    onClose: () => void
}

export function ContractSectionManager<TKey extends string>({
    sections: savedSections, allSections, defaultSections, labels, onSave, onClose,
}: ContractSectionManagerProps<TKey>) {
    const [sections, setSections] = useState(savedSections)
    const removed = allSections.filter(key => !sections.includes(key))

    const move = (i: number, dir: -1 | 1) => {
        const next = [...sections]
        const j = i + dir
        if (j < 0 || j >= next.length) return
        ;[next[i], next[j]] = [next[j], next[i]]
        setSections(next)
    }

    return (
        <div className="flex flex-col h-full">
            <PanelHeader title="Zarządzaj sekcjami" onClose={onClose} />
            <div className="flex-1 overflow-y-auto p-4 space-y-2">
                {sections.map((key, i) => (
                    <div key={key} className="flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-2">
                        <div className="flex flex-col gap-0.5">
                            <button type="button" onClick={() => move(i, -1)} disabled={i === 0} className="p-0.5 text-muted-foreground hover:text-foreground disabled:opacity-30"><ChevronUp className="h-3.5 w-3.5" /></button>
                            <button type="button" onClick={() => move(i, 1)} disabled={i === sections.length - 1} className="p-0.5 text-muted-foreground hover:text-foreground disabled:opacity-30"><ChevronDown className="h-3.5 w-3.5" /></button>
                        </div>
                        <span className="flex-1 text-sm text-foreground">{labels[key]}</span>
                        <button type="button" onClick={() => setSections(prev => prev.filter(s => s !== key))} className="rounded-md p-1 text-muted-foreground hover:text-destructive hover:bg-destructive/10"><EyeOff className="h-3.5 w-3.5" /></button>
                    </div>
                ))}
                {removed.length > 0 && (
                    <div className="pt-2 border-t border-border">
                        <p className="text-xs font-medium text-muted-foreground mb-2">Ukryte sekcje</p>
                        {removed.map(key => (
                            <div key={key} className="flex items-center gap-2 rounded-lg border border-dashed border-border px-3 py-2 mb-1.5 opacity-60">
                                <span className="flex-1 text-sm text-muted-foreground">{labels[key]}</span>
                                <button type="button" onClick={() => setSections(prev => [...prev, key])} className="rounded-md p-1 text-muted-foreground hover:text-foreground"><Eye className="h-3.5 w-3.5" /></button>
                            </div>
                        ))}
                    </div>
                )}
                <button type="button" onClick={() => setSections([...defaultSections])} className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground mt-2">
                    <RotateCcw className="h-3 w-3" />Przywróć domyślne
                </button>
            </div>
            <SaveBar onSave={() => onSave(sections)} onClose={onClose} />
        </div>
    )
}

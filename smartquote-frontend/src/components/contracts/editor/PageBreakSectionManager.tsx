'use client'

import { ChevronUp, ChevronDown, Trash2 } from 'lucide-react'
import { createSectionActions } from '@/lib/section-actions'
import { PanelHeader } from './titled-panel-fields'

interface SectionedBlocks<TKey extends string> {
    sections: TKey[]
    pageBreakAfter?: (TKey | 'header')[]
}

interface PageBreakSectionManagerProps<TKey extends string, TBlocks extends SectionedBlocks<TKey>> {
    blocks: TBlocks
    allSections: readonly TKey[]
    labels: Record<TKey, string>
    onSave: (blocks: TBlocks) => void
    onClose: () => void
}

function PageBreakCheckbox({ checked, onChange }: { checked: boolean; onChange: () => void }) {
    return (
        <label className="flex cursor-pointer items-center gap-1 text-[10px] text-muted-foreground whitespace-nowrap">
            <input
                type="checkbox"
                checked={checked}
                onChange={onChange}
                className="h-3 w-3 rounded border-border text-primary focus:ring-ring"
            />
            nowa str.
        </label>
    )
}

export function PageBreakSectionManager<TKey extends string, TBlocks extends SectionedBlocks<TKey>>({
    blocks, allSections, labels, onSave, onClose,
}: PageBreakSectionManagerProps<TKey, TBlocks>) {
    const active = blocks.sections
    const removed = allSections.filter((key) => !active.includes(key))
    const pageBreakAfter = blocks.pageBreakAfter ?? []
    const { move, togglePageBreakAfter } = createSectionActions(blocks, onSave)

    const withEnabled = (key: TKey, enabled: boolean): TBlocks => {
        const block = (blocks as Record<string, unknown>)[key] as object
        return 'enabled' in block ? { ...blocks, [key]: { ...block, enabled } } : blocks
    }

    const removeSection = (key: TKey) => createSectionActions(withEnabled(key, false), onSave).remove(key)
    const restoreSection = (key: TKey) => onSave({
        ...withEnabled(key, true),
        sections: allSections.filter((k) => active.includes(k) || k === key),
    })

    return (
        <div className="flex flex-col h-full">
            <PanelHeader title="Sekcje dokumentu" onClose={onClose} />
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
                <div className="space-y-1">
                    <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">Aktywne sekcje</p>
                    <div className="flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-2">
                        <span className="text-xs text-muted-foreground w-5 flex-shrink-0">0</span>
                        <span className="flex-1 text-sm text-foreground">Naglowek / strona tytulowa</span>
                        <PageBreakCheckbox checked={pageBreakAfter.includes('header')} onChange={() => togglePageBreakAfter('header')} />
                    </div>
                    {active.map((key, idx) => (
                        <div key={key} className="flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-2">
                            <span className="text-xs text-muted-foreground w-5 flex-shrink-0">§{idx + 1}</span>
                            <span className="flex-1 text-sm text-foreground">{labels[key]}</span>
                            <PageBreakCheckbox checked={pageBreakAfter.includes(key)} onChange={() => togglePageBreakAfter(key)} />
                            <div className="flex items-center gap-0.5 flex-shrink-0">
                                <button
                                    type="button"
                                    onClick={() => move(idx, -1)}
                                    disabled={idx === 0}
                                    className="p-1 rounded text-muted-foreground hover:text-foreground hover:bg-secondary/60 disabled:opacity-30 disabled:pointer-events-none"
                                    title="Przesuń wyżej"
                                >
                                    <ChevronUp className="h-3.5 w-3.5" />
                                </button>
                                <button
                                    type="button"
                                    onClick={() => move(idx, 1)}
                                    disabled={idx === active.length - 1}
                                    className="p-1 rounded text-muted-foreground hover:text-foreground hover:bg-secondary/60 disabled:opacity-30 disabled:pointer-events-none"
                                    title="Przesuń niżej"
                                >
                                    <ChevronDown className="h-3.5 w-3.5" />
                                </button>
                                <button
                                    type="button"
                                    onClick={() => removeSection(key)}
                                    className="p-1 rounded text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                                    title="Usuń sekcję"
                                >
                                    <Trash2 className="h-3.5 w-3.5" />
                                </button>
                            </div>
                        </div>
                    ))}
                </div>

                {removed.length > 0 && (
                    <div className="space-y-1">
                        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">Usunięte z dokumentu</p>
                        {removed.map((key) => (
                            <div key={key} className="flex items-center justify-between gap-2 rounded-lg border border-dashed border-border bg-muted/30 px-3 py-2">
                                <span className="text-sm text-muted-foreground">{labels[key]}</span>
                                <button type="button" onClick={() => restoreSection(key)} className="text-xs text-primary hover:text-primary/80 font-medium">
                                    + Przywróć
                                </button>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    )
}

'use client'

import type { ReactNode } from 'react'
import { Layers, X, ChevronUp, ChevronDown, Eye, EyeOff } from 'lucide-react'
import type { EditorPanelView } from '@/hooks/useEditorPanel'
import { createSectionActions } from '@/lib/section-actions'

interface SectionedBlocks<TKey extends string> {
    sections: TKey[]
    pageBreakAfter?: (TKey | 'cover')[]
}

interface SectionManagerProps<TKey extends string, TBlocks extends SectionedBlocks<TKey>> {
    blocks: TBlocks
    sectionLabels: Record<TKey, string>
    allSections: readonly TKey[]
    onChange: (blocks: TBlocks) => void
    onClose: () => void
}

interface SectionedBlockPanelProps<TKey extends string, TBlocks extends SectionedBlocks<TKey>>
    extends SectionManagerProps<TKey, TBlocks> {
    view: NonNullable<EditorPanelView<TKey | 'cover' | 'footer'>>
    onOpenSections: () => void
    renderEditor: (key: TKey | 'cover' | 'footer') => ReactNode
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

function SectionManager<TKey extends string, TBlocks extends SectionedBlocks<TKey>>({
    blocks, sectionLabels, allSections, onChange, onClose,
}: SectionManagerProps<TKey, TBlocks>) {
    const active = blocks.sections
    const deleted = allSections.filter(key => !active.includes(key))
    const pageBreakAfter = blocks.pageBreakAfter ?? []
    const { move, remove, restore, togglePageBreakAfter } = createSectionActions(blocks, onChange)

    return (
        <div className="flex flex-col h-full">
            <div className="flex items-center justify-between px-4 py-3 border-b border-border">
                <div className="flex items-center gap-2 font-semibold text-sm">
                    <Layers className="w-4 h-4" />
                    Zarządzaj sekcjami
                </div>
                <button type="button" onClick={onClose} className="text-muted-foreground hover:text-foreground">
                    <X className="w-4 h-4" />
                </button>
            </div>
            <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-2">
                <div className="flex items-center gap-2 p-2 rounded-lg border border-border bg-card">
                    <span className="flex-1 text-sm font-medium">Okładka</span>
                    <span className="text-[10px] text-muted-foreground">pierwsza sekcja</span>
                    <PageBreakCheckbox checked={pageBreakAfter.includes('cover')} onChange={() => togglePageBreakAfter('cover')} />
                </div>
                {active.map((key, i) => (
                    <div key={key} className="flex items-center gap-2 p-2 rounded-lg border border-border bg-card">
                        <span className="flex-1 text-sm font-medium">{sectionLabels[key]}</span>
                        <button type="button" onClick={() => move(i, -1)} disabled={i === 0} className="p-1 hover:bg-muted rounded disabled:opacity-30">
                            <ChevronUp className="w-3.5 h-3.5" />
                        </button>
                        <button type="button" onClick={() => move(i, 1)} disabled={i === active.length - 1} className="p-1 hover:bg-muted rounded disabled:opacity-30">
                            <ChevronDown className="w-3.5 h-3.5" />
                        </button>
                        <button type="button" onClick={() => remove(key)} className="p-1 hover:bg-destructive/10 text-destructive rounded">
                            <EyeOff className="w-3.5 h-3.5" />
                        </button>
                        <PageBreakCheckbox checked={pageBreakAfter.includes(key)} onChange={() => togglePageBreakAfter(key)} />
                    </div>
                ))}
                {deleted.length > 0 && (
                    <>
                        <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground mt-4 mb-1">
                            Usunięte z dokumentu
                        </div>
                        {deleted.map(key => (
                            <div key={key} className="flex items-center gap-2 p-2 rounded-lg border border-dashed border-muted bg-muted/30 opacity-60">
                                <span className="flex-1 text-sm">{sectionLabels[key]}</span>
                                <button type="button" onClick={() => restore(key)} className="p-1 hover:bg-muted rounded text-muted-foreground hover:text-foreground">
                                    <Eye className="w-3.5 h-3.5" />
                                </button>
                            </div>
                        ))}
                    </>
                )}
            </div>
        </div>
    )
}

export function SectionedBlockPanel<TKey extends string, TBlocks extends SectionedBlocks<TKey>>({
    view, onOpenSections, renderEditor, ...manager
}: SectionedBlockPanelProps<TKey, TBlocks>) {
    if (view.kind === 'sections') return <SectionManager {...manager} />

    const labels: Record<string, string> = { ...manager.sectionLabels, cover: 'Okładka', footer: 'Stopka / CTA' }

    return (
        <div className="flex flex-col h-full">
            <div className="flex items-center justify-between px-4 py-3 border-b border-border gap-2">
                <span className="font-semibold text-sm truncate">{labels[view.key]}</span>
                <div className="flex items-center gap-1 flex-shrink-0">
                    <button
                        type="button"
                        onClick={onOpenSections}
                        className="p-1.5 rounded hover:bg-muted text-muted-foreground hover:text-foreground"
                        title="Zarządzaj sekcjami"
                    >
                        <Layers className="w-4 h-4" />
                    </button>
                    <button type="button" onClick={manager.onClose} className="p-1.5 rounded hover:bg-muted text-muted-foreground hover:text-foreground">
                        <X className="w-4 h-4" />
                    </button>
                </div>
            </div>
            <div className="flex-1 overflow-y-auto p-4">{renderEditor(view.key)}</div>
        </div>
    )
}

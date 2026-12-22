'use client'

import type { ReactNode } from 'react'
import { X, Trash2, Plus } from 'lucide-react'
import { Button } from '@/components/ui'

export function Field({ label, value, onChange, placeholder, type = 'text' }: {
    label: string
    value: string
    onChange: (v: string) => void
    placeholder?: string
    type?: string
}) {
    return (
        <div className="space-y-1">
            <label className="text-xs font-medium text-muted-foreground">{label}</label>
            <input type={type} value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder}
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30" />
        </div>
    )
}

export function TextArea({ label, value, onChange, rows = 3 }: {
    label: string
    value: string
    onChange: (v: string) => void
    rows?: number
}) {
    return (
        <div className="space-y-1">
            <label className="text-xs font-medium text-muted-foreground">{label}</label>
            <textarea value={value} onChange={e => onChange(e.target.value)} rows={rows}
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 resize-none" />
        </div>
    )
}

export function SectionTitle({ children }: { children: ReactNode }) {
    return <h3 className="text-sm font-semibold text-foreground">{children}</h3>
}

export function StringList({ label, items, onChange }: { label: string; items: string[]; onChange: (items: string[]) => void }) {
    const update = (i: number, val: string) => onChange(items.map((item, idx) => idx === i ? val : item))
    const remove = (i: number) => onChange(items.filter((_, idx) => idx !== i))
    return (
        <div className="space-y-1">
            <label className="text-xs font-medium text-muted-foreground">{label}</label>
            <div className="space-y-1.5">
                {items.map((item, i) => (
                    <div key={i} className="flex gap-1.5">
                        <input value={item} onChange={e => update(i, e.target.value)}
                            className="flex-1 rounded-lg border border-border bg-background px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30" />
                        <button type="button" onClick={() => remove(i)} className="rounded-md p-1.5 text-muted-foreground hover:text-destructive hover:bg-destructive/10">
                            <Trash2 className="h-3.5 w-3.5" />
                        </button>
                    </div>
                ))}
                <button type="button" onClick={() => onChange([...items, ''])} className="flex items-center gap-1 text-xs text-primary hover:underline">
                    <Plus className="h-3 w-3" />Dodaj
                </button>
            </div>
        </div>
    )
}

export function PanelHeader({ title, onClose }: { title: string; onClose: () => void }) {
    return (
        <div className="flex items-center justify-between border-b border-border px-4 py-3">
            <h2 className="text-sm font-semibold text-foreground">{title}</h2>
            <button type="button" onClick={onClose} className="rounded-md p-1 text-muted-foreground hover:text-foreground"><X className="h-4 w-4" /></button>
        </div>
    )
}

export function SaveBar({ onSave, onClose }: { onSave: () => void; onClose: () => void }) {
    return (
        <div className="flex items-center gap-2 border-t border-border px-4 py-3 bg-card">
            <Button size="sm" onClick={onSave} className="flex-1">Zapisz</Button>
            <Button size="sm" variant="outline" onClick={onClose}>Anuluj</Button>
        </div>
    )
}

export function SimpleEditor({ title, children, onSave, onClose }: { title: string; children: ReactNode; onSave: () => void; onClose: () => void }) {
    return (
        <div className="flex flex-col h-full">
            <PanelHeader title={title} onClose={onClose} />
            <div className="flex-1 overflow-y-auto p-4 space-y-3">{children}</div>
            <SaveBar onSave={onSave} onClose={onClose} />
        </div>
    )
}

export function StandardTextPanel({ title, message = 'Ta sekcja zawiera tekst standardowy.', onClose }: {
    title: string
    message?: string
    onClose: () => void
}) {
    return (
        <div className="flex flex-col h-full">
            <PanelHeader title={title} onClose={onClose} />
            <div className="flex-1 flex items-center justify-center p-4">
                <p className="text-sm text-muted-foreground text-center">{message}</p>
            </div>
            <div className="border-t border-border px-4 py-3">
                <Button variant="outline" size="sm" onClick={onClose} className="w-full">Zamknij</Button>
            </div>
        </div>
    )
}

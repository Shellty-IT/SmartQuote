'use client'

import { X } from 'lucide-react'

export function Field({ label, value, onChange, placeholder, type = 'text' }: {
    label: string
    value: string
    onChange: (v: string) => void
    placeholder?: string
    type?: string
}) {
    return (
        <div className="space-y-1">
            <label className="block text-xs font-medium text-muted-foreground">{label}</label>
            <input
                type={type}
                value={value}
                onChange={(e) => onChange(e.target.value)}
                placeholder={placeholder}
                className="w-full rounded-md border border-border bg-background px-3 py-1.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
            />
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
            <label className="block text-xs font-medium text-muted-foreground">{label}</label>
            <textarea
                value={value}
                onChange={(e) => onChange(e.target.value)}
                rows={rows}
                className="w-full rounded-md border border-border bg-background px-3 py-1.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 resize-y"
            />
        </div>
    )
}

export function SectionTitle({ value, onChange }: { value: string; onChange: (v: string) => void }) {
    return <Field label="Tytuł sekcji" value={value} onChange={onChange} />
}

export function PanelHeader({ title, onClose }: { title: string; onClose: () => void }) {
    return (
        <div className="flex items-center justify-between border-b border-border px-4 py-3 bg-card flex-shrink-0">
            <h3 className="text-sm font-semibold text-foreground">{title}</h3>
            <button type="button" onClick={onClose} className="rounded-md p-1 text-muted-foreground hover:bg-secondary/60 hover:text-foreground">
                <X className="h-4 w-4" />
            </button>
        </div>
    )
}

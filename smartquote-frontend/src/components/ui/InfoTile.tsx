import type { ElementType, ReactNode } from 'react';

export function InfoTile({ icon: Icon, label, children }: {
    icon: ElementType;
    label: string;
    children: ReactNode;
}) {
    return (
        <div className="rounded-xl border border-border bg-surface-subtle p-4">
            <div className="mb-1.5 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                <Icon className="h-3 w-3" /> {label}
            </div>
            <div className="text-sm font-semibold">{children}</div>
        </div>
    );
}

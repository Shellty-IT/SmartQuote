'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { ListPlus, Pencil, Plus, Trash2 } from 'lucide-react';
import { ConfirmDialog, Input } from '@/components/ui';
import { Button } from '@/components/ui/Button';
import EmptyState from '@/components/ui/EmptyState';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import { useToast } from '@/contexts/ToastContext';
import { useTranslations } from '@/i18n';
import { offerTemplatesApi } from '@/lib/api';
import type { OfferTemplate } from '@/types';

const NEW_TEMPLATE_PATH = '/dashboard/offer-templates/new';

function matchesSearch(template: OfferTemplate, search: string): boolean {
    return [template.name, template.category, template.description]
        .some((text) => text?.toLowerCase().includes(search));
}

export function ItemTemplates() {
    const router = useRouter();
    const toast = useToast();
    const tr = useTranslations('offerTemplatesPage');
    const commonTr = useTranslations('common');
    const [search, setSearch] = useState('');
    const [templateToDelete, setTemplateToDelete] = useState<OfferTemplate | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);

    const { data, isLoading, error, refetch } = useQuery({
        queryKey: ['offerTemplates'],
        queryFn: () => offerTemplatesApi.list({ limit: 50 }),
        staleTime: 0,
    });
    const templates = data?.data ?? [];
    const visibleTemplates = templates.filter((template) => matchesSearch(template, search.trim().toLowerCase()));

    async function deleteTemplate() {
        if (!templateToDelete) return;
        setIsDeleting(true);
        try {
            await offerTemplatesApi.delete(templateToDelete.id);
            toast.success(tr.toasts.deleted, tr.toasts.deletedDesc.replace('{name}', templateToDelete.name));
            setTemplateToDelete(null);
            await refetch();
        } catch (err) {
            toast.error(commonTr.errorTitle, err instanceof Error ? err.message : undefined);
        } finally {
            setIsDeleting(false);
        }
    }

    function renderList() {
        if (isLoading) return <div className="flex justify-center py-12"><LoadingSpinner /></div>;
        if (error) return <p role="alert" className="py-8 text-center text-sm text-destructive">{error.message}</p>;
        if (visibleTemplates.length === 0) {
            return (
                <div className="rounded-2xl border border-border bg-card shadow-card">
                    <EmptyState
                        icon={<ListPlus className="h-8 w-8" />}
                        title={search ? tr.noResults : tr.noTemplates}
                        description={search ? tr.noResultsDesc : tr.createFirst}
                        action={search ? undefined : { label: tr.createBtn, onClick: () => router.push(NEW_TEMPLATE_PATH) }}
                    />
                </div>
            );
        }
        return (
            <ul className="divide-y divide-border rounded-2xl border border-border bg-card shadow-card">
                {visibleTemplates.map((template) => (
                    <li key={template.id} className="flex items-center gap-3 p-4">
                        <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                                <span className="break-words text-sm font-medium text-foreground">{template.name}</span>
                                {template.category && (
                                    <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">
                                        {template.category}
                                    </span>
                                )}
                            </div>
                            {template.description && (
                                <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">{template.description}</p>
                            )}
                            <p className="mt-1 text-xs text-muted-foreground">
                                {tr.itemsCount.replace('{n}', String(template.items.length))}
                                {' · '}
                                {tr.itemsDays.replace('{n}', String(template.defaultPaymentDays))}
                            </p>
                        </div>
                        <Button asChild variant="ghost" size="icon">
                            <Link
                                href={`/dashboard/offer-templates/${template.id}`}
                                aria-label={`${commonTr.edit}: ${template.name}`}
                            >
                                <Pencil />
                            </Link>
                        </Button>
                        <Button
                            variant="ghost"
                            size="icon"
                            aria-label={`${commonTr.delete}: ${template.name}`}
                            onClick={() => setTemplateToDelete(template)}
                        >
                            <Trash2 className="text-destructive" />
                        </Button>
                    </li>
                ))}
            </ul>
        );
    }

    return (
        <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h2 className="text-base font-semibold text-foreground">{tr.itemSetsSection}</h2>
                    <p className="mt-0.5 text-xs text-muted-foreground">{tr.itemSetsSectionSub}</p>
                </div>
                <Button asChild size="sm">
                    <Link href={NEW_TEMPLATE_PATH}>
                        <Plus />
                        {tr.newTemplate}
                    </Link>
                </Button>
            </div>

            {templates.length > 0 && (
                <Input
                    type="search"
                    aria-label={tr.searchPlaceholder}
                    placeholder={tr.searchPlaceholder}
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                />
            )}

            {renderList()}

            <ConfirmDialog
                isOpen={!!templateToDelete}
                onClose={() => setTemplateToDelete(null)}
                onConfirm={deleteTemplate}
                title={tr.deleteTitle}
                description={tr.deleteDesc.replace('{name}', templateToDelete?.name ?? '')}
                confirmLabel={commonTr.delete}
                isLoading={isDeleting}
            />
        </section>
    );
}

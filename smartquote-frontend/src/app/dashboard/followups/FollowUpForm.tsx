'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useClients } from '@/hooks/useClients';
import { useOffers } from '@/hooks/useOffers';
import { useContracts } from '@/hooks/useContracts';
import { Button, Input, Select, Textarea } from '@/components/ui';
import { useTranslations } from '@/i18n';
import type { FollowUpStatus, FollowUpType, Priority } from '@/types';

const EDITABLE_STATUSES = ['PENDING', 'COMPLETED', 'CANCELLED'] as const;

export interface FollowUpFormData {
    title: string;
    description?: string | null;
    type: FollowUpType;
    status?: FollowUpStatus;
    priority?: Priority;
    dueDate: string;
    notes?: string | null;
    clientId?: string | null;
    offerId?: string | null;
    contractId?: string | null;
}

interface FollowUpFormProps {
    initialData: FollowUpFormData;
    title: string;
    subtitle: string;
    submitLabel: string;
    onSubmit: (data: FollowUpFormData) => Promise<void>;
}

function FormSection({ title, children }: { title: string; children: React.ReactNode }) {
    return (
        <div className="mb-6 rounded-2xl border border-border bg-card p-6 shadow-card">
            <h2 className="text-lg font-semibold text-foreground mb-4">{title}</h2>
            {children}
        </div>
    );
}

export function FollowUpForm({ initialData, title, subtitle, submitLabel, onSubmit }: FollowUpFormProps) {
    const router = useRouter();
    const tr = useTranslations('followupNew');
    const followupsTr = useTranslations('followups');

    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [formData, setFormData] = useState(initialData);
    const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

    const { clients = [] } = useClients({ limit: 100 });
    const { offers = [] } = useOffers({ limit: 100 });
    const { contracts = [] } = useContracts({ limit: 100 });

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        setFormData((prev) => ({ ...prev, [name]: value }));
        if (fieldErrors[name]) {
            setFieldErrors((prev) => ({ ...prev, [name]: '' }));
        }
    };

    const validateForm = (): boolean => {
        const errors: Record<string, string> = {};

        if (formData.title.length < 2) {
            errors.title = tr.validation.titleTooShort;
        }

        if (!formData.dueDate) {
            errors.dueDate = tr.validation.dueDateRequired;
        }

        setFieldErrors(errors);
        return Object.keys(errors).length === 0;
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!validateForm()) return;

        setIsLoading(true);
        setError(null);

        try {
            const { title, type, dueDate, ...optional } = formData;
            const emptyAsNull = Object.fromEntries(Object.entries(optional).map(([key, value]) => [key, value || null]));
            await onSubmit({ title, type, dueDate, ...emptyAsNull });
        } catch (err) {
            setError(err instanceof Error ? err.message : tr.unexpectedError);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="p-4 md:p-8 max-w-3xl mx-auto">
            <div className="mb-8">
                <button
                    onClick={() => router.back()}
                    className="flex items-center gap-2 text-muted-foreground hover:text-foreground mb-4"
                >
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                    </svg>
                    {tr.back}
                </button>
                <h1 className="text-3xl font-bold tracking-tight">{title}</h1>
                <p className="text-muted-foreground mt-1">{subtitle}</p>
            </div>

            {error && (
                <div className="mb-6 p-4 bg-destructive/10 border border-destructive/25 rounded-lg text-destructive">
                    {error}
                </div>
            )}

            <form onSubmit={handleSubmit}>
                <FormSection title={tr.basicInfo}>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="md:col-span-2">
                            <Input
                                label={tr.titleLabel}
                                name="title"
                                value={formData.title}
                                onChange={handleChange}
                                error={fieldErrors.title}
                                required
                                placeholder={tr.titlePlaceholder}
                            />
                        </div>
                        <Select
                            label={tr.typeLabel}
                            name="type"
                            value={formData.type}
                            onChange={handleChange}
                            options={Object.entries(tr.types).map(([value, label]) => ({ value, label }))}
                        />
                        {initialData.status && (
                            <Select
                                label={followupsTr.statusLabel}
                                name="status"
                                value={formData.status}
                                onChange={handleChange}
                                options={EDITABLE_STATUSES.map((value) => ({ value, label: followupsTr.statuses[value] }))}
                            />
                        )}
                        <Select
                            label={tr.priorityLabel}
                            name="priority"
                            value={formData.priority}
                            onChange={handleChange}
                            options={Object.entries(followupsTr.priorities).map(([value, label]) => ({ value, label }))}
                        />
                        <Input
                            label={tr.dueDateLabel}
                            name="dueDate"
                            type="date"
                            value={formData.dueDate}
                            onChange={handleChange}
                            error={fieldErrors.dueDate}
                            required
                        />
                    </div>
                </FormSection>

                <FormSection title={tr.descSection}>
                    <Textarea
                        name="description"
                        value={formData.description || ''}
                        onChange={handleChange}
                        placeholder={tr.descPlaceholder}
                        rows={3}
                    />
                </FormSection>

                <FormSection title={tr.linksSection}>
                    <div className="grid grid-cols-1 gap-4">
                        <Select
                            label={tr.clientLabel}
                            name="clientId"
                            value={formData.clientId || ''}
                            onChange={handleChange}
                            options={[
                                { value: '', label: tr.noLink },
                                ...clients.map((c) => ({ value: c.id, label: c.name })),
                            ]}
                        />
                        <Select
                            label={tr.offerLabel}
                            name="offerId"
                            value={formData.offerId || ''}
                            onChange={handleChange}
                            options={[
                                { value: '', label: tr.noLink },
                                ...offers.map((o) => ({ value: o.id, label: `${o.number} - ${o.title}` })),
                            ]}
                        />
                        <Select
                            label={tr.contractLabel}
                            name="contractId"
                            value={formData.contractId || ''}
                            onChange={handleChange}
                            options={[
                                { value: '', label: tr.noLink },
                                ...contracts.map((c) => ({ value: c.id, label: `${c.number} - ${c.title}` })),
                            ]}
                        />
                    </div>
                </FormSection>

                <FormSection title={tr.notesSection}>
                    <Textarea
                        name="notes"
                        value={formData.notes || ''}
                        onChange={handleChange}
                        placeholder={tr.notesPlaceholder}
                        rows={3}
                    />
                </FormSection>

                <div className="flex flex-col sm:flex-row justify-end gap-3">
                    <Button type="button" variant="outline" onClick={() => router.back()}>
                        {tr.cancel}
                    </Button>
                    <Button type="submit" isLoading={isLoading}>
                        {submitLabel}
                    </Button>
                </div>
            </form>
        </div>
    );
}

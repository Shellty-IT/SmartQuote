// src/app/dashboard/followups/[id]/edit/page.tsx
'use client';

import { use } from 'react';
import { useRouter } from 'next/navigation';
import { useFollowUp } from '@/hooks/useFollowUps';
import { followUpsApi } from '@/lib/api';
import { Button } from '@/components/ui';
import { PageLoader } from '@/components/ui/LoadingSpinner';
import { useTranslations } from '@/i18n';
import { FollowUpForm, type FollowUpFormData } from '../../FollowUpForm';

export default function EditFollowUpPage({ params }: { params: Promise<{ id: string }> }) {
    const tr = useTranslations('followupNew');
    const offerDetailTr = useTranslations('offerDetail');
    const commonTr = useTranslations('common');
    const { id } = use(params);
    const router = useRouter();
    const { followUp, loading: loadingFollowUp, error: fetchError } = useFollowUp(id);

    const updateFollowUp = async (data: FollowUpFormData) => {
        await followUpsApi.update(id, data);
        router.push(`/dashboard/followups/${id}`);
    };

    if (loadingFollowUp) return <PageLoader />;

    if (fetchError || !followUp) {
        return (
            <div className="mx-auto max-w-[1400px] space-y-6 px-4 py-8 sm:px-6">
                <div className="rounded-2xl border border-border bg-card p-6 shadow-card">
                    <div className="text-center py-12">
                        <p className="text-status-rejected mb-4">{fetchError || 'Nie znaleziono follow-upa'}</p>
                        <Button onClick={() => router.push('/dashboard/followups')}>{offerDetailTr.backToList}</Button>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <FollowUpForm
            key={followUp.updatedAt}
            initialData={{
                title: followUp.title,
                description: followUp.description || undefined,
                type: followUp.type,
                status: followUp.status,
                priority: followUp.priority,
                dueDate: followUp.dueDate.split('T')[0],
                notes: followUp.notes || undefined,
                clientId: followUp.clientId || undefined,
                offerId: followUp.offerId || undefined,
                contractId: followUp.contractId || undefined,
            }}
            title={commonTr.edit}
            subtitle={tr.editSubtitle}
            submitLabel={commonTr.saveChanges}
            onSubmit={updateFollowUp}
        />
    );
}

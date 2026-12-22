// src/app/dashboard/followups/new/page.tsx
'use client';

import { Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { followUpsApi } from '@/lib/api';
import { useTranslations } from '@/i18n';
import { FollowUpForm, type FollowUpFormData } from '../FollowUpForm';

function NewFollowUpForm() {
    const router = useRouter();
    const tr = useTranslations('followupNew');
    const searchParams = useSearchParams();

    const createFollowUp = async (data: FollowUpFormData) => {
        await followUpsApi.create(data);
        router.push('/dashboard/followups');
    };

    return (
        <FollowUpForm
            initialData={{
                title: '',
                type: 'TASK',
                priority: 'MEDIUM',
                dueDate: new Date().toISOString().split('T')[0],
                clientId: searchParams.get('clientId') || undefined,
                offerId: searchParams.get('offerId') || undefined,
                contractId: searchParams.get('contractId') || undefined,
            }}
            title={tr.title}
            subtitle={tr.subtitle}
            submitLabel={tr.submit}
            onSubmit={createFollowUp}
        />
    );
}

function NewFollowUpLoading() {
    const commonTr = useTranslations('common');
    return (
        <div className="flex flex-col items-center justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            <p className="mt-4 text-muted-foreground">{commonTr.loading}</p>
        </div>
    );
}

export default function NewFollowUpPage() {
    return (
        <Suspense fallback={<NewFollowUpLoading />}>
            <NewFollowUpForm />
        </Suspense>
    );
}

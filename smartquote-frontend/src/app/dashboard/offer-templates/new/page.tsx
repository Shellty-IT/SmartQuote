// src/app/dashboard/offer-templates/new/page.tsx
'use client';

import { useRouter } from 'next/navigation';
import { offerTemplatesApi } from '@/lib/api';
import { useToast } from '@/contexts/ToastContext';
import { useTranslations } from '@/i18n';
import type { CreateOfferTemplateInput } from '@/types';
import { OfferTemplateForm } from '../OfferTemplateForm';

export default function NewOfferTemplatePage() {
    const router = useRouter();
    const toast = useToast();
    const tr = useTranslations('offerTemplateForm');

    async function createTemplate(data: CreateOfferTemplateInput) {
        const response = await offerTemplatesApi.create(data);
        if (response.data?.id) {
            toast.success(tr.toasts.created, `"${data.name}" ${tr.toasts.created}`);
            router.push('/dashboard/offer-templates');
        }
    }

    return (
        <OfferTemplateForm
            title={tr.newTitle}
            subtitle={tr.newSubtitle}
            submitLabel={tr.save}
            onSubmit={createTemplate}
        />
    );
}

// src/app/dashboard/offer-templates/[id]/page.tsx
'use client';

import { use, useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { PageLoader } from '@/components/ui/LoadingSpinner';
import { offerTemplatesApi, ApiError } from '@/lib/api';
import { useToast } from '@/contexts/ToastContext';
import { useTranslations } from '@/i18n';
import type { CreateOfferTemplateInput, OfferTemplate } from '@/types';
import { OfferTemplateForm } from '../OfferTemplateForm';

interface PageProps {
    params: Promise<{ id: string }>;
}

export default function EditOfferTemplatePage({ params }: PageProps) {
    const { id } = use(params);
    const router = useRouter();
    const toast = useToast();
    const tr = useTranslations('offerTemplateForm');
    const commonTr = useTranslations('common');

    const [template, setTemplate] = useState<OfferTemplate | null>(null);
    const [isLoading, setIsLoading] = useState(true);

    const loadTemplate = useCallback(async () => {
        setIsLoading(true);
        try {
            const response = await offerTemplatesApi.get(id);
            if (response.data) {
                setTemplate(response.data);
            }
        } catch (err) {
            if (err instanceof ApiError) {
                toast.error(commonTr.errorTitle, err.message);
                router.push('/dashboard/offer-templates');
            }
        } finally {
            setIsLoading(false);
        }
    }, [id, toast, router, commonTr.errorTitle]);

    useEffect(() => {
        loadTemplate();
    }, [loadTemplate]);

    async function updateTemplate(data: CreateOfferTemplateInput) {
        await offerTemplatesApi.update(id, data);
        toast.success(tr.toasts.updated, `"${data.name}" ${tr.toasts.updated}`);
        router.push('/dashboard/offer-templates');
    }

    if (isLoading) return <PageLoader />;
    if (!template) return null;

    return (
        <OfferTemplateForm
            template={template}
            title={tr.editTitle}
            subtitle={tr.editSubtitle}
            submitLabel={commonTr.saveChanges}
            onSubmit={updateTemplate}
        />
    );
}

// SmartQuote-AI/src/app/offer/views/[token]/page.tsx

'use client';

import { useState, useEffect, use } from 'react';
import { publicOffersApi, ApiError } from '@/lib/api';
import { DocumentLoading, DocumentMessage } from '@/components/public/DocumentLoadStates';
import type { PublicOfferData } from '@/types';
import InteractiveOffer from '@/components/publicOffer/InteractiveOffer';
import { useTranslations } from '@/i18n';

interface PageProps {
    params: Promise<{ token: string }>;
}

export default function PublicOfferPage({ params }: PageProps) {
    const { token } = use(params);
    const tr = useTranslations('offerPublic');

    const [data, setData] = useState<PublicOfferData | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        async function loadOffer() {
            setIsLoading(true);
            setError(null);

            try {
                const response = await publicOffersApi.get(token);
                setData(response.data ?? null);
            } catch (err) {
                if (err instanceof ApiError) {
                    if (err.status === 404) {
                        setError('NOT_FOUND');
                    } else {
                        setError(err.message);
                    }
                } else {
                    setError('LOAD_ERROR');
                }
            } finally {
                setIsLoading(false);
            }
        }

        if (token) {
            loadOffer();
        }
    }, [token]);

    if (isLoading) {
        return <DocumentLoading label={tr.loading} spinnerClassName="border-cyan-200 border-t-cyan-500" />;
    }

    if (error === 'NOT_FOUND' || !data) {
        return <DocumentMessage variant="notFound" title={tr.notFound} message={tr.notFoundDesc} />;
    }

    if (error) {
        return (
            <DocumentMessage variant="error" title={tr.error} message={error === 'LOAD_ERROR' ? tr.loadError : error}>
                <button
                    onClick={() => window.location.reload()}
                    className="px-6 py-3 bg-cyan-500 text-white font-medium rounded-xl hover:bg-cyan-600 transition-colors"
                >
                    {tr.tryAgain}
                </button>
            </DocumentMessage>
        );
    }

    return <InteractiveOffer token={token} data={data} />;
}
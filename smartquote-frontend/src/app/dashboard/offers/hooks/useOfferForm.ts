// src/app/dashboard/offers/hooks/useOfferForm.ts

import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useClients } from '@/hooks/useClients';
import { useLeads } from '@/hooks/useLeads';
import { offersApi, ApiError } from '@/lib/api';
import { useToast } from '@/contexts/ToastContext';
import { useTranslations } from '@/i18n';
import type { Client, CreateOfferInput, OfferTemplate, Offer } from '@/types';
import type { Lead } from '@/types/lead.types';
import type { Step } from '../new/constants';
import type { ExtendedOfferItem, OfferDetails, OfferTotalsData } from '../new/types';
import { emptyItem, defaultOfferDetails } from '../new/types';
import type { OfferDocumentTemplate } from '@/lib/document-pdf';
import { loadClassicOfferSettings, loadDefaultOfferBlocks } from '@/lib/default-templates';
import type { OfferBlocks, OfferBlockTemplate } from '@/lib/pdf/offer-block-registry';
import { resolveTemplatePrice } from '@/lib/offer-template-price';
import { round2 } from '@/lib/pdf/money';
import { getSteps } from '../new/constants';

const TITLE_PREFIXES: Record<OfferDocumentTemplate, string> = {
    classic: 'Oferta',
    proposal: 'Propozycja',
    shop: 'Sklep',
    website_v2: 'Strona WWW',
    website_v3: 'Strona WWW v3',
    support: 'Wsparcie IT',
    mobile_app: 'Aplikacja mobilna',
    mobile_simple: 'Aplikacja mobilna',
    universal: 'Oferta',
};

export function calculateItemTotal(item: ExtendedOfferItem): OfferTotalsData {
    const quantity = item.quantity || 0;
    const unitPrice = item.unitPrice || 0;
    const discount = item.discount || 0;
    const vatRate = item.vatRate ?? 23;

    const discountMultiplier = 1 - discount / 100;
    const totalNet = quantity * unitPrice * discountMultiplier;
    const totalVat = totalNet * (vatRate / 100);

    return {
        totalNet: round2(totalNet),
        totalVat: round2(totalVat),
        totalGross: round2(totalNet + totalVat),
    };
}

function sumItems(items: ExtendedOfferItem[]): OfferTotalsData {
    return items.reduce(
        (acc, item) => {
            const itemTotals = calculateItemTotal(item);
            return {
                totalNet: acc.totalNet + itemTotals.totalNet,
                totalVat: acc.totalVat + itemTotals.totalVat,
                totalGross: acc.totalGross + itemTotals.totalGross,
            };
        },
        { totalNet: 0, totalVat: 0, totalGross: 0 }
    );
}

export function getUniqueVariants(items: ExtendedOfferItem[]): string[] {
    const variants = items
        .map((i) => i.variantName.trim())
        .filter((v) => v.length > 0);
    return [...new Set(variants)];
}

export function useOfferForm(options?: { initialData?: Offer }) {
    const router = useRouter();
    const searchParams = useSearchParams();
    const toast = useToast();
    const tr = useTranslations('offerNew');
    const commonTr = useTranslations('common');

    const isEditMode = !!options?.initialData;
    const offerId = options?.initialData?.id;
    const preselectedClientId = searchParams.get('clientId');
    const preselectedLeadId = searchParams.get('leadId');
    const preselectedTitle = searchParams.get('title');

    const { clients, isLoading: isLoadingClients } = useClients({ limit: 100 });
    const { leads, isLoading: isLoadingLeads } = useLeads({ limit: 200 });

    const [currentStep, setCurrentStep] = useState<Step>('client');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [templateSelectorOpen, setTemplateSelectorOpen] = useState(false);
    const [documentBlocks, setDocumentBlocks] = useState(loadDefaultOfferBlocks);
    const updateDocumentBlocks = useCallback(
        <K extends OfferBlockTemplate>(type: K, blocks: OfferBlocks[K]) =>
            setDocumentBlocks((prev) => ({ ...prev, [type]: blocks })),
        []
    );

    const [selectedClient, setSelectedClient] = useState<Client | null>(() => {
        return options?.initialData?.client || null;
    });
    const [selectedLead, setSelectedLead] = useState<Lead | null>(() => {
        return options?.initialData?.lead || null;
    });

    const [offerDetails, setOfferDetails] = useState<OfferDetails>(() => {
        if (options?.initialData) {
            return {
                title: options.initialData.title,
                description: options.initialData.description || '',
                validUntil: options.initialData.validUntil
                    ? options.initialData.validUntil.split('T')[0]
                    : '',
                notes: options.initialData.notes || '',
                terms: options.initialData.terms || '',
                paymentDays: options.initialData.paymentDays,
                requireAuditTrail: options.initialData.requireAuditTrail || false,
                templateType: 'classic',
            };
        }
        return {
            ...defaultOfferDetails,
            ...loadClassicOfferSettings(),
            ...(preselectedTitle ? { title: preselectedTitle } : {}),
        };
    });

    const [items, setItems] = useState<ExtendedOfferItem[]>(() => {
        if (options?.initialData?.items) {
            return options.initialData.items.map((item) => ({
                name: item.name,
                description: item.description || '',
                quantity: Number(item.quantity),
                unit: item.unit,
                unitPrice: Number(item.unitPrice),
                vatRate: Number(item.vatRate),
                discount: Number(item.discount),
                isOptional: item.isOptional || false,
                minQuantity: item.minQuantity || 1,
                maxQuantity: item.maxQuantity || 100,
                variantName: item.variantName || '',
            }));
        }
        return [{ ...emptyItem }];
    });

    // Guard prevents this one-shot init from re-running on every TanStack Query background refetch
    // (each refetch returns a new clients array reference, which would re-trigger the effect and
    // reset the wizard step back to type_choice even after the user has progressed further).
    const preselectedApplied = useRef(false);

    useEffect(() => {
        if (preselectedApplied.current) return;
        if (!isEditMode && preselectedClientId && clients.length > 0) {
            const client = clients.find((c) => c.id === preselectedClientId);
            if (client) {
                preselectedApplied.current = true;
                setSelectedClient(client);
                setSelectedLead(null);
                setCurrentStep('type_choice');
            }
        } else if (!isEditMode && preselectedLeadId && leads.length > 0) {
            const lead = leads.find((l) => l.id === preselectedLeadId);
            if (lead) {
                preselectedApplied.current = true;
                setSelectedLead(lead);
                setSelectedClient(null);
                setCurrentStep('type_choice');
            }
        }
    }, [isEditMode, preselectedClientId, preselectedLeadId, clients, leads]);

    const totals = useMemo(() => sumItems(items), [items]);

    const uniqueVariants = useMemo(() => getUniqueVariants(items), [items]);

    const entityName = selectedClient?.name ?? selectedLead?.name ?? 'Klient';
    const { templateType } = offerDetails;
    const submittedTitle = offerDetails.title.trim() || `${TITLE_PREFIXES[templateType]} — ${entityName}`;
    const submittedBlocks = templateType === 'classic' ? null : documentBlocks[templateType];

    const templatePrice = useMemo(
        () => resolveTemplatePrice(submittedBlocks, templateType),
        [submittedBlocks, templateType],
    );

    const summaryItems = useMemo<ExtendedOfferItem[]>(() => {
        if (templateType === 'classic') return items;
        return [{
            ...emptyItem,
            name: submittedTitle,
            unitPrice: templatePrice?.net ?? 0,
            vatRate: templatePrice?.vatRate ?? 23,
        }];
    }, [items, templateType, submittedTitle, templatePrice]);

    const summaryTotals = useMemo(() => {
        return templatePrice
            ? { totalNet: templatePrice.net, totalVat: templatePrice.vat, totalGross: templatePrice.gross }
            : sumItems(summaryItems);
    }, [summaryItems, templatePrice]);

    const stepIds = getSteps(isEditMode);

    const goToStep = useCallback((step: Step) => setCurrentStep(step), []);

    const goNext = useCallback(() => {
        const currentIndex = stepIds.indexOf(currentStep);
        if (currentIndex < stepIds.length - 1) {
            setCurrentStep(stepIds[currentIndex + 1]);
        }
    }, [currentStep, stepIds]);

    const goBack = useCallback(() => {
        const currentIndex = stepIds.indexOf(currentStep);
        if (currentIndex > 0) {
            setCurrentStep(stepIds[currentIndex - 1]);
        }
    }, [currentStep, stepIds]);

    const addItem = useCallback(() => {
        setItems((prev) => [...prev, { ...emptyItem }]);
    }, []);

    const removeItem = useCallback((index: number) => {
        setItems((prev) => {
            if (prev.length > 1) {
                return prev.filter((_, i) => i !== index);
            }
            return prev;
        });
    }, []);

    const updateItem = useCallback(
        (index: number, field: keyof ExtendedOfferItem, value: string | number | boolean) => {
            setItems((prev) => {
                const newItems = [...prev];
                newItems[index] = { ...newItems[index], [field]: value };
                return newItems;
            });
        },
        []
    );

    const updateDetails = useCallback(
        <K extends keyof OfferDetails>(field: K, value: OfferDetails[K]) => {
            setOfferDetails((prev) => ({ ...prev, [field]: value }));
        },
        []
    );

    const applyTemplate = useCallback(
        (template: OfferTemplate) => {
            const templateItems: ExtendedOfferItem[] = template.items.map((item) => ({
                name: item.name,
                description: item.description ?? '',
                quantity: Number(item.quantity),
                unit: item.unit,
                unitPrice: Number(item.unitPrice),
                vatRate: Number(item.vatRate),
                discount: Number(item.discount),
                isOptional: item.isOptional,
                minQuantity: 1,
                maxQuantity: 100,
                variantName: item.variantName ?? '',
            }));

            setItems((prev) => [...prev.filter((item) => item.name.trim()), ...templateItems]);

            setOfferDetails((prev) => {
                const hasDefaultPaymentDays = prev.paymentDays === defaultOfferDetails.paymentDays;
                const hasDefaultTerms = !prev.terms || prev.terms === tr.details.termsDefault;
                return {
                    ...prev,
                    paymentDays: hasDefaultPaymentDays ? template.defaultPaymentDays : prev.paymentDays,
                    terms: (hasDefaultTerms && template.defaultTerms) || prev.terms,
                    notes: prev.notes || template.defaultNotes || '',
                };
            });

            toast.success(
                tr.toasts.templateApplied,
                tr.toasts.templateAppliedDesc
                    .replace('{n}', String(template.items.length))
                    .replace('{name}', template.name)
            );
        },
        [toast, tr.details.termsDefault, tr.toasts.templateApplied, tr.toasts.templateAppliedDesc]
    );

    const canProceed = useCallback(() => {
        switch (currentStep) {
            case 'client':
                return selectedClient !== null || selectedLead !== null;
            case 'type_choice':
                return true; // template type always has a default value
            case 'details':
                return offerDetails.title.length >= 3;
            case 'items':
                return items.every(
                    (item) => item.name && item.quantity > 0 && item.unitPrice >= 0
                );
            default:
                return true;
        }
    }, [currentStep, selectedClient, selectedLead, offerDetails.title, items]);

    const handleSubmit = useCallback(async () => {
        if (!selectedClient && !selectedLead) return;

        setIsSubmitting(true);

        try {
            const emptyValue = isEditMode ? null : undefined;
            const data: CreateOfferInput = {
                clientId: selectedClient?.id ?? null,
                leadId: selectedLead?.id ?? null,
                title: submittedTitle,
                description: offerDetails.description || emptyValue,
                validUntil: offerDetails.validUntil || emptyValue,
                notes: offerDetails.notes || emptyValue,
                terms: offerDetails.terms || emptyValue,
                paymentDays: offerDetails.paymentDays,
                requireAuditTrail: offerDetails.requireAuditTrail,
                templateType,
                blocks: submittedBlocks,
                items: summaryItems.map((item) => ({
                    name: item.name,
                    description: item.description || undefined,
                    quantity: item.quantity,
                    unit: item.unit,
                    unitPrice: item.unitPrice,
                    vatRate: item.vatRate,
                    discount: item.discount,
                    isOptional: item.isOptional,
                    minQuantity: item.isOptional ? item.minQuantity : undefined,
                    maxQuantity: item.isOptional ? item.maxQuantity : undefined,
                    variantName: item.variantName.trim() || undefined,
                })),
            };

            if (isEditMode && offerId) {
                await offersApi.update(offerId, data);
                toast.success(tr.toasts.updated, tr.toasts.updatedDesc);
                router.push(`/dashboard/offers/${offerId}`);
            } else {
                const response = await offersApi.create(data);
                if (response.data?.id) {
                    toast.success(tr.toasts.created);
                    router.push(`/dashboard/offers/${response.data.id}`);
                } else {
                    throw new Error(tr.toasts.createError);
                }
            }
        } catch (err) {
            if (err instanceof ApiError) {
                toast.error(
                    isEditMode ? tr.toasts.updateError : tr.toasts.createError,
                    err.message
                );
            } else {
                toast.error(commonTr.errorTitle, tr.toasts.unknownError);
            }
            setIsSubmitting(false);
        }
    }, [isEditMode, offerId, selectedClient, selectedLead, offerDetails, templateType, submittedTitle, submittedBlocks, summaryItems, toast, router, tr.toasts, commonTr.errorTitle]);

    return {
        clients,
        isLoadingClients,
        leads,
        isLoadingLeads,
        currentStep,
        isSubmitting,
        isEditMode,
        selectedClient,
        setSelectedClient,
        selectedLead,
        setSelectedLead,
        offerDetails,
        updateDetails,
        items,
        summaryItems,
        addItem,
        removeItem,
        updateItem,
        totals,
        summaryTotals,
        uniqueVariants,
        stepIds,
        goToStep,
        goNext,
        goBack,
        canProceed,
        handleSubmit,
        applyTemplate,
        templateSelectorOpen,
        setTemplateSelectorOpen,
        documentBlocks,
        updateDocumentBlocks,
        router,
    };
}

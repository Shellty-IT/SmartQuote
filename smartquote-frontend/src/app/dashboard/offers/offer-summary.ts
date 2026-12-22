import { resolveTemplatePrice } from '@/lib/offer-template-price';
import type { Offer } from '@/types';

const CLOSED_STATUSES = ['EXPIRED', 'ACCEPTED', 'REJECTED'];

export function getOfferSummary(offer: Offer) {
    const templatePrice = resolveTemplatePrice(offer.blocks, offer.templateType);

    return {
        totalGross: templatePrice?.gross ?? Number(offer.totalGross),
        totalNet: templatePrice?.net ?? Number(offer.totalNet),
        recipient: offer.client ?? offer.lead,
        isExpired:
            !!offer.validUntil &&
            new Date(offer.validUntil) < new Date() &&
            !CLOSED_STATUSES.includes(offer.status),
        hasInvoice: !!offer.invoiceSentAt,
    };
}

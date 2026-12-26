// Mirrors a block-based offer's headline price override onto the offer totals
// (totalNet / totalVat / totalGross) so the list, details and PDF all agree.
//
// Document-template offers (proposal, shop, mobile_simple, universal, website*)
// are created WITHOUT line items — the price is typed into the block editor as a
// `priceOverride`. Each template keeps that override under a different block key,
// so the lookup is templateType-aware. Returns null when there is no usable
// override (then the caller keeps the line-item totals, which is correct for
// classic offers).

// templateType → block holding `{ priceOverride, priceType?, vat? }` and the price
// type assumed when the block does not store one.
const PRICE_BLOCK: Record<string, { key: string; defaultType: 'net' | 'gross' }> = {
    proposal: { key: 'pricingExtra', defaultType: 'gross' },
    shop: { key: 'pricing', defaultType: 'gross' },
    website_v2: { key: 'pricing', defaultType: 'gross' },
    website_v3: { key: 'pricing', defaultType: 'gross' },
    support: { key: 'pricing', defaultType: 'net' },
    mobile_app: { key: 'pricing', defaultType: 'net' },
    mobile_simple: { key: 'process', defaultType: 'net' },
    universal: { key: 'pricing', defaultType: 'net' },
};

const DEFAULT_VAT_RATE = 23;

export interface BlockTotals {
    totalNet: number;
    totalVat: number;
    totalGross: number;
    vatRate: number;
}

function toVatRate(value: unknown): number {
    return typeof value === 'number' && value >= 0 ? value : DEFAULT_VAT_RATE;
}

export function syncTotalsFromBlocks(
    blocks: Record<string, unknown>,
    templateType?: string | null,
): BlockTotals | null {
    try {
        // Fall back to the proposal path so existing callers that don't pass a
        // templateType keep their previous behaviour.
        const source = PRICE_BLOCK[templateType ?? 'proposal'];
        if (!source) return null;

        const block = blocks[source.key] as Record<string, unknown> | undefined;
        if (!block || block.priceOverride == null) return null;

        const override = Number(block.priceOverride);
        if (isNaN(override) || override <= 0) return null;

        const isNet = (block.priceType ?? source.defaultType) === 'net';
        const vatRate = toVatRate(block.vat);
        const multiplier = 1 + vatRate / 100;
        const totalGross = isNet ? Math.round(override * multiplier * 100) / 100 : override;
        const totalNet = isNet ? override : Math.round((override / multiplier) * 100) / 100;
        const totalVat = Math.round((totalGross - totalNet) * 100) / 100;

        return { totalNet, totalVat, totalGross, vatRate };
    } catch {
        return null;
    }
}

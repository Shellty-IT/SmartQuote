const NET_PRICE_FIELD: Record<string, { block: string; field: string }> = {
    short: { block: 'payment', field: 'netAmount' },
    services: { block: 'payment', field: 'netAmount' },
    dedicated: { block: 'payment', field: 'totalNet' },
    mobile: { block: 'payment', field: 'totalNet' },
    sla: { block: 'package', field: 'monthlyFee' },
};

export interface ContractPrice {
    unitPrice: number;
    vatRate: number;
}

function parseNumber(value: unknown): number | null {
    const text = String(value ?? '').replace(/\s|zł|PLN|%/gi, '').replace(',', '.');
    return /^\d+(\.\d+)?$/.test(text) ? Number(text) : null;
}

export function contractPriceFromBlocks(blocks: unknown, templateType?: string | null): ContractPrice | null {
    const source = NET_PRICE_FIELD[templateType ?? 'classic'];
    if (!source || !blocks || typeof blocks !== 'object') return null;

    const block = (blocks as Record<string, Record<string, unknown> | undefined>)[source.block];
    const unitPrice = parseNumber(block?.[source.field]);
    if (!unitPrice) return null;

    const isVatExempt = /^\s*zw/i.test(String(block?.vatRate ?? ''));
    return { unitPrice, vatRate: isVatExempt ? 0 : parseNumber(block?.vatRate) ?? 23 };
}

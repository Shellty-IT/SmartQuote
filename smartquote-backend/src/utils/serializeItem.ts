import { Prisma } from '@prisma/client';

type Amount = Prisma.Decimal | number;

interface PricedItem {
    name: string;
    description: string | null;
    quantity: Amount;
    unit: string;
    unitPrice: Amount;
    vatRate: Amount;
    discount: Amount;
    totalNet: Amount;
    totalVat: Amount;
    totalGross: Amount;
}

export function serializeItem(item: PricedItem) {
    return {
        name: item.name,
        description: item.description,
        quantity: Number(item.quantity),
        unit: item.unit,
        unitPrice: Number(item.unitPrice),
        vatRate: Number(item.vatRate),
        discount: Number(item.discount),
        totalNet: Number(item.totalNet),
        totalVat: Number(item.totalVat),
        totalGross: Number(item.totalGross),
    };
}

import { contractPriceFromBlocks } from '../utils/contractPriceFromBlocks';

describe('contractPriceFromBlocks', () => {
    it.each([
        ['short', { payment: { netAmount: '8 000,00', vatRate: '23%' } }],
        ['services', { payment: { netAmount: '8000', vatRate: '23' } }],
        ['dedicated', { payment: { totalNet: '8 000 zł', vatRate: '23%' } }],
        ['mobile', { payment: { totalNet: '8\u00a0000,00', vatRate: '23 %' } }],
        ['sla', { package: { monthlyFee: '8000.00', vatRate: '23%' } }],
    ])('reads the net price typed into the %s contract', (templateType, blocks) => {
        expect(contractPriceFromBlocks(blocks, templateType)).toEqual({ unitPrice: 8000, vatRate: 23 });
    });

    it('keeps other VAT rates and the VAT exemption', () => {
        const price = (vatRate: string) =>
            contractPriceFromBlocks({ payment: { netAmount: '100', vatRate } }, 'short')?.vatRate;

        expect(price('8%')).toBe(8);
        expect(price('0%')).toBe(0);
        expect(price('zwolniony')).toBe(0);
        expect(price('zw.')).toBe(0);
        expect(price('')).toBe(23);
    });

    it.each(['', '0', 'do ustalenia', undefined])('returns null when the net price is %p', (netAmount) => {
        expect(contractPriceFromBlocks({ payment: { netAmount } }, 'short')).toBeNull();
    });

    it('ignores classic contracts and missing blocks', () => {
        expect(contractPriceFromBlocks({ payment: { netAmount: '100' } }, 'classic')).toBeNull();
        expect(contractPriceFromBlocks(null, 'short')).toBeNull();
    });
});

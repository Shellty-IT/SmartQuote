jest.mock('../lib/prisma', () => ({
    __esModule: true,
    default: { offer: { findFirst: jest.fn(), update: jest.fn() } },
}));
jest.mock('../config', () => ({
    config: { ksef: { masterUrl: 'https://ksef.example.test', masterApiKey: 'key', availabilityCacheTtlMs: 1000 } },
}));

import prisma from '../lib/prisma';
import { ksefBridgeService } from '../services/ksef-bridge.service';

const db = prisma as unknown as { offer: { findFirst: jest.Mock; update: jest.Mock } };
const fetchMock = jest.fn();
const OFFER = {
    id: 'offer-1',
    number: 'OFF/2026/001',
    title: 'Oferta',
    invoiceSentAt: null,
    totalNet: 100,
    totalVat: 23,
    totalGross: 123,
    currency: 'PLN',
    paymentDays: 14,
    client: { name: 'Nabywca', nip: '1234567890', address: null, city: null, postalCode: null },
    user: { companyInfo: { name: 'Sprzedawca', nip: '0987654321', address: null, city: null, postalCode: null } },
    items: [{
        name: 'Strona', description: null, quantity: 1, unit: 'szt.', unitPrice: 100,
        vatRate: 23, discount: 0, totalNet: 100, totalVat: 23, totalGross: 123,
    }],
};
const send = () => ksefBridgeService.sendToKsefMaster('offer-1', 'user-1', '2026-01-01', '2026-01-15');

beforeEach(() => {
    jest.resetAllMocks();
    global.fetch = fetchMock;
});

describe('KsefBridgeService.sendToKsefMaster', () => {
    it.each([
        ['NOT_FOUND', 404, null],
        ['ALREADY_SENT', 409, { ...OFFER, invoiceSentAt: new Date() }],
        ['SELLER_NIP_MISSING', 400, { ...OFFER, user: { companyInfo: null } }],
        ['BUYER_CLIENT_REQUIRED', 400, { ...OFFER, client: null }],
        ['BUYER_NIP_MISSING', 400, { ...OFFER, client: { ...OFFER.client, nip: null } }],
        ['NO_ITEMS', 400, { ...OFFER, items: [] }],
    ])('rejects with %s before calling KSeF Master', async (code, statusCode, offer) => {
        db.offer.findFirst.mockResolvedValue(offer);

        await expect(send()).rejects.toMatchObject({ code, statusCode });
        expect(fetchMock).not.toHaveBeenCalled();
    });

    it('sends the invoice and stores the draft id', async () => {
        db.offer.findFirst.mockResolvedValue(OFFER);
        fetchMock.mockResolvedValue({ ok: true, status: 200, text: async () => '{"draftId":"draft-1"}' });

        await expect(send()).resolves.toEqual({ success: true, draftId: 'draft-1' });

        const payload = JSON.parse(fetchMock.mock.calls[0][1].body);
        expect(payload.seller).toEqual({ name: 'Sprzedawca', nip: '0987654321', address: '', city: '', postalCode: '' });
        expect(payload.items).toEqual([OFFER.items[0]]);
        expect(db.offer.update).toHaveBeenCalledWith(expect.objectContaining({
            data: { invoiceSentAt: expect.any(Date), invoiceExternalId: 'draft-1' },
        }));
    });

    it('reports an unreachable KSeF Master without marking the invoice as sent', async () => {
        db.offer.findFirst.mockResolvedValue(OFFER);
        fetchMock.mockRejectedValue(new Error('ECONNREFUSED'));

        await expect(send()).rejects.toMatchObject({ code: 'KSEF_ERROR', statusCode: 502 });
        expect(db.offer.update).not.toHaveBeenCalled();
    });
});

describe('KsefBridgeService.getPreviewData', () => {
    it('responds with 404 when the offer has no client', async () => {
        db.offer.findFirst.mockResolvedValue({ ...OFFER, client: null });

        await expect(ksefBridgeService.getPreviewData('offer-1', 'user-1'))
            .rejects.toMatchObject({ code: 'NOT_FOUND', statusCode: 404 });
    });
});

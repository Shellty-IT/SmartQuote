jest.mock('../repositories/contracts.repository', () => ({
    contractsRepository: { findByPublicToken: jest.fn(), sign: jest.fn() },
}));
jest.mock('../services/notification.service', () => ({ notificationService: { contractSigned: jest.fn() } }));
jest.mock('../services/email', () => ({ emailService: { sendSignatureConfirmation: jest.fn() } }));
jest.mock('../services/settings.service', () => ({ getUserEmailConfig: jest.fn() }));
jest.mock('../services/pdf', () => ({ pdfService: { generateContractPDF: jest.fn() } }));

import { publicContractService } from '../services/publicContract.service';
import { contractsRepository } from '../repositories/contracts.repository';
import { notificationService } from '../services/notification.service';
import { emailService } from '../services/email';
import { getUserEmailConfig } from '../services/settings.service';

const repo = contractsRepository as jest.Mocked<typeof contractsRepository>;
const TOKEN = 'public-token';
const SIGNER = {
    signerName: 'Jan Kowalski',
    signerEmail: 'jan@example.com',
    signatureImage: 'data:image/png;base64,AAAA',
    ipAddress: '127.0.0.1',
    userAgent: 'jest',
};
const CONTRACT = {
    id: 'contract-1',
    userId: 'user-1',
    number: 'UMW/2026/001',
    title: 'Umowa',
    status: 'PENDING_SIGNATURE',
    templateType: null,
    blocks: null,
    totalNet: 100,
    totalVat: 23,
    totalGross: 123,
    currency: 'PLN',
    items: [{
        id: 'item-1', name: 'Strona', description: null, quantity: 1, unit: 'szt.', unitPrice: 100,
        vatRate: 23, discount: 0, totalNet: 100, totalVat: 23, totalGross: 123, position: 0,
    }],
    client: { id: 'client-1', name: 'Klient', notes: 'wewnętrzna notatka' },
    user: { id: 'user-1', email: 'seller@example.com', name: 'Sprzedawca', phone: null, companyInfo: null },
    signatureLog: null,
};

function mockContract(overrides: Partial<Record<keyof typeof CONTRACT, unknown>> = {}) {
    repo.findByPublicToken.mockResolvedValue({ ...CONTRACT, ...overrides } as never);
}

beforeEach(() => {
    jest.resetAllMocks();
    repo.sign.mockImplementation(async (_id, signature) => ({ ...signature, signedAt: new Date() }) as never);
});

describe('PublicContractService.getContractByToken', () => {
    it('exposes only the public fields of the contract and its client', async () => {
        mockContract();

        const result = await publicContractService.getContractByToken(TOKEN);

        expect(result).toMatchObject({ id: 'contract-1', templateType: 'classic', totalGross: 123, signatureLog: null });
        expect(result).not.toHaveProperty('userId');
        expect(result.client).not.toHaveProperty('id');
        expect(result.client).not.toHaveProperty('notes');
    });

    it('does not expose the signer IP address', async () => {
        mockContract({ signatureLog: { ...SIGNER, signedAt: new Date(), contentHash: 'hash' } });

        const { signatureLog } = await publicContractService.getContractByToken(TOKEN);

        expect(signatureLog).toMatchObject({ signerName: SIGNER.signerName, contentHash: 'hash' });
        expect(signatureLog).not.toHaveProperty('ipAddress');
    });

    it('responds with 404 for an unknown token', async () => {
        repo.findByPublicToken.mockResolvedValue(null);

        await expect(publicContractService.getContractByToken(TOKEN))
            .rejects.toMatchObject({ code: 'NOT_FOUND', statusCode: 404 });
    });
});

describe('PublicContractService.signContract', () => {
    it('stores the signature with a content hash and notifies the seller', async () => {
        mockContract();

        const result = await publicContractService.signContract(TOKEN, SIGNER);

        expect(result.contentHash).toMatch(/^[a-f0-9]{64}$/);
        expect(repo.sign).toHaveBeenCalledWith('contract-1', expect.objectContaining({
            signerName: SIGNER.signerName,
            ipAddress: SIGNER.ipAddress,
            contentHash: result.contentHash,
        }));
        expect(notificationService.contractSigned).toHaveBeenCalledWith('user-1', expect.objectContaining({
            contractId: 'contract-1',
        }));
    });

    it('keeps the signature when the confirmation email fails', async () => {
        mockContract();
        (getUserEmailConfig as jest.Mock).mockResolvedValue({ provider: 'smtp', config: { from: 'a@example.com' } });
        (emailService.sendSignatureConfirmation as jest.Mock).mockRejectedValue(new Error('smtp down'));

        await expect(publicContractService.signContract(TOKEN, SIGNER)).resolves.toMatchObject({
            signerName: SIGNER.signerName,
        });
    });

    it.each([
        ['ALREADY_SIGNED', 409, { signatureLog: { id: 'log-1' } }],
        ['INVALID_STATUS', 400, { status: 'DRAFT' }],
    ])('rejects with %s', async (code, statusCode, overrides) => {
        mockContract(overrides);

        await expect(publicContractService.signContract(TOKEN, SIGNER)).rejects.toMatchObject({ code, statusCode });
        expect(repo.sign).not.toHaveBeenCalled();
    });
});

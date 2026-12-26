jest.mock('../repositories/contracts.repository', () => ({
    contractsRepository: {
        validateRelations: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        updateWithItems: jest.fn(),
        findById: jest.fn(),
        findByIdWithUser: jest.fn(),
    },
}));
jest.mock('../utils/documentNumber', () => ({ generateContractNumber: jest.fn() }));
jest.mock('../services/pdf', () => ({ pdfService: { generateContractPDF: jest.fn() } }));

import { contractsService } from '../services/contracts.service';
import { contractsRepository } from '../repositories/contracts.repository';
import { generateContractNumber } from '../utils/documentNumber';
import { NotFoundError, ValidationError } from '../errors/domain.errors';
import { updateContractSchema } from '../validators/contracts.validator';

const repo = contractsRepository as jest.Mocked<typeof contractsRepository>;
const nextNumber = generateContractNumber as jest.Mock;
const USER_ID = 'user-1';

afterEach(() => jest.resetAllMocks());

describe('ContractsService.createContract', () => {
    const input = {
        title: 'Umowa',
        clientId: 'client-1',
        items: [{ name: 'Strona', quantity: 2, unitPrice: 100, discount: 10 }],
    };

    it('takes a new number when a concurrent request used the first one', async () => {
        nextNumber.mockResolvedValueOnce('UMW/2026/001').mockResolvedValueOnce('UMW/2026/002');
        repo.create.mockRejectedValueOnce({ code: 'P2002' }).mockResolvedValueOnce({ id: 'c-1' } as never);

        await contractsService.createContract(USER_ID, input);

        expect(repo.create.mock.calls.map(([data]) => data.number)).toEqual(['UMW/2026/001', 'UMW/2026/002']);
    });

    it('calculates item and contract totals with default VAT', async () => {
        nextNumber.mockResolvedValue('UMW/2026/001');
        repo.create.mockResolvedValue({ id: 'c-1' } as never);

        await contractsService.createContract(USER_ID, input);

        const data = repo.create.mock.calls[0][0];
        expect(data.totalNet).toBeCloseTo(180);
        expect(data.totalVat).toBeCloseTo(41.4);
        expect(data.totalGross).toBeCloseTo(221.4);
        expect(data.items[0]).toMatchObject({ vatRate: 23, unit: 'szt.', position: 0 });
    });

    it('sums amounts already rounded per item, like offers', async () => {
        nextNumber.mockResolvedValue('UMW/2026/001');
        repo.create.mockResolvedValue({ id: 'c-1' } as never);
        const item = { name: 'Usługa', quantity: 0.333, unitPrice: 9.99 };

        await contractsService.createContract(USER_ID, { ...input, items: [item, item, item] });

        const data = repo.create.mock.calls[0][0];
        expect(data.items[0]).toMatchObject({ totalNet: 3.33, totalVat: 0.77, totalGross: 4.09 });
        expect(data.totalNet).toBeCloseTo(9.99, 5);
        expect(data.totalVat).toBeCloseTo(2.31, 5);
        expect(data.totalGross).toBeCloseTo(12.27, 5);
    });
});

describe('ContractsService document price', () => {
    const blocks = { payment: { netAmount: '8 000,00', vatRate: '8%' } };
    const placeholder = { name: 'Umowa', description: null, quantity: 1, unit: 'szt.', unitPrice: 0, vatRate: 23, discount: 0, position: 0 };

    it('uses the price from the document when a template contract is created', async () => {
        nextNumber.mockResolvedValue('UMW/2026/001');
        repo.create.mockResolvedValue({ id: 'c-1' } as never);

        await contractsService.createContract(USER_ID, {
            title: 'Umowa',
            clientId: 'client-1',
            templateType: 'short',
            blocks,
            items: [{ name: 'Umowa', quantity: 1, unitPrice: 0 }],
        });

        const data = repo.create.mock.calls[0][0];
        expect(Number(data.totalNet)).toBe(8000);
        expect(Number(data.totalVat)).toBe(640);
        expect(Number(data.totalGross)).toBe(8640);
        expect(data.items[0]).toMatchObject({ name: 'Umowa', unitPrice: 8000, vatRate: 8 });
    });

    it('updates the totals when the price in the document changes', async () => {
        repo.findById.mockResolvedValue({ templateType: 'short', items: [placeholder] } as never);
        repo.updateWithItems.mockResolvedValue({ id: 'c-1' } as never);

        await contractsService.updateContract('c-1', USER_ID, { blocks });

        const [, , data, items] = repo.updateWithItems.mock.calls[0];
        expect(Number(data.totalGross)).toBe(8640);
        expect(items).toHaveLength(1);
        expect(items[0]).toMatchObject({ name: 'Umowa', unitPrice: 8000, vatRate: 8 });
    });

    it('leaves the items alone when the document has no price', async () => {
        repo.findById.mockResolvedValue({ templateType: 'short', items: [placeholder] } as never);
        repo.update.mockResolvedValue({ id: 'c-1' } as never);

        await contractsService.updateContract('c-1', USER_ID, { blocks: { payment: { netAmount: '' } } });

        expect(repo.update).toHaveBeenCalled();
        expect(repo.updateWithItems).not.toHaveBeenCalled();
    });
});

describe('ContractsService.updateContract', () => {
    const existing = { clientId: 'client-1', offerId: 'offer-1', startDate: new Date('2026-01-01'), endDate: null, items: [] };

    it('checks and saves a changed client', async () => {
        repo.findById.mockResolvedValue(existing as never);
        repo.update.mockResolvedValue({ id: 'c-1' } as never);

        await contractsService.updateContract('c-1', USER_ID, { clientId: 'client-2' });

        expect(repo.validateRelations).toHaveBeenCalledWith(USER_ID, 'client-2', 'offer-1');
        expect(repo.update).toHaveBeenCalledWith('c-1', USER_ID, expect.objectContaining({ clientId: 'client-2' }));
    });

    it('does not save a client that fails the check', async () => {
        repo.findById.mockResolvedValue(existing as never);
        repo.validateRelations.mockRejectedValue(new ValidationError('Klient'));

        await expect(contractsService.updateContract('c-1', USER_ID, { clientId: 'client-2' })).rejects.toThrow(ValidationError);
        expect(repo.update).not.toHaveBeenCalled();
    });

    it('clears a removed date', async () => {
        repo.findById.mockResolvedValue(existing as never);
        repo.update.mockResolvedValue({ id: 'c-1' } as never);
        const { body } = updateContractSchema.parse({ params: { id: 'c-1' }, body: { startDate: '' } });

        await contractsService.updateContract('c-1', USER_ID, body);

        const [, , data] = repo.update.mock.calls[0];
        expect(data.startDate).toBeNull();
        expect(data.endDate).toBeUndefined();
    });
});

describe('ContractsService.updateContractStatus', () => {
    it('records the send date when the contract goes out for signature', async () => {
        repo.update.mockResolvedValue({ id: 'c-1' } as never);

        await contractsService.updateContractStatus('c-1', USER_ID, 'PENDING_SIGNATURE');

        expect(repo.update).toHaveBeenCalledWith('c-1', USER_ID, {
            status: 'PENDING_SIGNATURE',
            sentAt: expect.any(Date),
            signedAt: undefined,
        });
    });

    it('rejects a contract that does not belong to the user', async () => {
        repo.update.mockResolvedValue(null);

        await expect(contractsService.updateContractStatus('c-1', USER_ID, 'ACTIVE')).rejects.toThrow(NotFoundError);
    });
});

describe('ContractsService.generatePDF', () => {
    it('refuses to render a template contract with the classic layout', async () => {
        repo.findByIdWithUser.mockResolvedValue({ templateType: 'sla' } as never);

        await expect(contractsService.generatePDF('c-1', USER_ID)).rejects.toThrow(ValidationError);
    });
});

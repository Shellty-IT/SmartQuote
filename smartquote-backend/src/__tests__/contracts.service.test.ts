jest.mock('../repositories/contracts.repository', () => ({
    contractsRepository: {
        validateRelations: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        findByIdWithUser: jest.fn(),
    },
}));
jest.mock('../utils/documentNumber', () => ({ generateContractNumber: jest.fn() }));
jest.mock('../services/pdf', () => ({ pdfService: { generateContractPDF: jest.fn() } }));

import { contractsService } from '../services/contracts.service';
import { contractsRepository } from '../repositories/contracts.repository';
import { generateContractNumber } from '../utils/documentNumber';
import { NotFoundError, ValidationError } from '../errors/domain.errors';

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

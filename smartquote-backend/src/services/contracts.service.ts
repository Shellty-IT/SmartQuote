// src/services/contracts.service.ts
import { ContractStatus, Prisma } from '@prisma/client';
import { randomBytes } from 'crypto';
import { config } from '../config';
import {
    contractsRepository,
    ContractItemData,
    UpdateContractData,
} from '../repositories/contracts.repository';
import {
    ContractItemInput,
    CreateContractInput,
    UpdateContractInput,
    GetContractsParams,
} from '../types';
import { NotFoundError, ValidationError } from '../errors/domain.errors';
import { pdfService } from './pdf';
import { mapToPDFContract } from './pdf/data-mapper';
import { generateContractNumber } from '../utils/documentNumber';
import { retryOnUniqueViolation } from '../utils/prismaErrors';

function toDate(value: Date | string | undefined | null): Date | null {
    if (!value) return null;
    const date = value instanceof Date ? value : new Date(value);
    if (!Number.isFinite(date.getTime())) throw new ValidationError('Nieprawidłowa data');
    return date;
}

function validateDateRange(startDate: Date | null, endDate: Date | null): void {
    if (startDate && endDate && endDate < startDate) {
        throw new ValidationError('Data zakończenia nie może poprzedzać daty rozpoczęcia');
    }
}

function calculateItem(item: ContractItemInput): ContractItemData {
    const quantity = Number(item.quantity);
    const unitPrice = Number(item.unitPrice);
    const vatRate = Number(item.vatRate ?? 23);
    const discount = Number(item.discount ?? 0);

    const netBeforeDiscount = quantity * unitPrice;
    const discountAmount = netBeforeDiscount * (discount / 100);
    const totalNet = netBeforeDiscount - discountAmount;
    const totalVat = totalNet * (vatRate / 100);
    const totalGross = totalNet + totalVat;

    return {
        name: item.name,
        description: item.description,
        quantity,
        unit: item.unit ?? 'szt.',
        unitPrice,
        vatRate,
        discount,
        totalNet,
        totalVat,
        totalGross,
        position: item.position ?? 0,
    };
}

function sumItems(items: ContractItemData[]) {
    return {
        totalNet: items.reduce((sum, i) => sum + i.totalNet, 0),
        totalVat: items.reduce((sum, i) => sum + i.totalVat, 0),
        totalGross: items.reduce((sum, i) => sum + i.totalGross, 0),
    };
}

function toBlocksValue(blocks: unknown): UpdateContractData['blocks'] {
    if (blocks === undefined) return undefined;
    return blocks === null ? Prisma.JsonNull : (blocks as Prisma.InputJsonValue);
}

function calculateItems(items: ContractItemInput[]): ContractItemData[] {
    return items.map((item, index) => ({ ...calculateItem(item), position: item.position ?? index }));
}

export class ContractsService {
    async getContracts(params: GetContractsParams) {
        const { userId, page = 1, limit = 10, status, clientId, search } = params;

        const result = await contractsRepository.findAll({
            userId,
            page,
            limit,
            status: status as ContractStatus | undefined,
            clientId,
            search,
        });

        return {
            data: result.contracts,
            pagination: {
                page: result.page,
                limit: result.limit,
                total: result.total,
                totalPages: Math.ceil(result.total / result.limit),
            },
        };
    }

    async getContractById(id: string, userId: string) {
        const contract = await contractsRepository.findById(id, userId);
        if (!contract) throw new NotFoundError('Umowa');
        return contract;
    }

    async generatePDF(id: string, userId: string): Promise<{ buffer: Buffer; filename: string }> {
        const contract = await contractsRepository.findByIdWithUser(id, userId);
        if (!contract) throw new NotFoundError('Umowa');
        if ((contract.templateType ?? 'classic') !== 'classic') {
            throw new ValidationError('Ta umowa musi być generowana w zapisanym szablonie');
        }

        return {
            buffer: await pdfService.generateContractPDF(mapToPDFContract(contract)),
            filename: `umowa-${contract.number}.pdf`,
        };
    }

    async createContract(userId: string, data: CreateContractInput) {
        await contractsRepository.validateRelations(userId, data.clientId, data.offerId);
        const startDate = toDate(data.startDate);
        const endDate = toDate(data.endDate);
        validateDateRange(startDate, endDate);

        const items = calculateItems(data.items);
        const contract = {
            title: data.title,
            description: data.description,
            clientId: data.clientId,
            offerId: data.offerId,
            userId,
            startDate,
            endDate,
            terms: data.terms,
            paymentTerms: data.paymentTerms,
            paymentDays: data.paymentDays ?? 14,
            notes: data.notes,
            templateType: data.templateType ?? 'classic',
            blocks: toBlocksValue(data.blocks),
            ...sumItems(items),
            items,
        };

        return retryOnUniqueViolation(async () =>
            contractsRepository.create({ ...contract, number: await generateContractNumber(userId) }),
        );
    }

    async updateContract(id: string, userId: string, data: UpdateContractInput) {
        const existing = await contractsRepository.findById(id, userId);
        if (!existing) throw new NotFoundError('Umowa');

        if (data.templateType !== undefined && data.templateType !== (existing.templateType ?? 'classic')) {
            throw new ValidationError('Nie można zmienić szablonu istniejącej umowy');
        }

        const nextStartDate = data.startDate !== undefined ? toDate(data.startDate) : existing.startDate;
        const nextEndDate = data.endDate !== undefined ? toDate(data.endDate) : existing.endDate;
        validateDateRange(nextStartDate, nextEndDate);

        const updateData: UpdateContractData = {
            title: data.title,
            description: data.description,
            status: data.status as ContractStatus | undefined,
            startDate: data.startDate !== undefined ? nextStartDate : undefined,
            endDate: data.endDate !== undefined ? nextEndDate : undefined,
            signedAt: data.signedAt !== undefined ? toDate(data.signedAt) : undefined,
            terms: data.terms,
            paymentTerms: data.paymentTerms,
            paymentDays: data.paymentDays,
            notes: data.notes,
            blocks: toBlocksValue(data.blocks),
        };

        const items = data.items?.length ? calculateItems(data.items) : null;
        const result = items
            ? await contractsRepository.updateWithItems(id, userId, { ...updateData, ...sumItems(items) }, items)
            : await contractsRepository.update(id, userId, updateData);
        if (!result) throw new NotFoundError('Umowa');
        return result;
    }

    async updateContractStatus(id: string, userId: string, status: ContractStatus) {
        const result = await contractsRepository.update(id, userId, {
            status,
            signedAt: status === 'ACTIVE' ? new Date() : undefined,
            sentAt: status === 'PENDING_SIGNATURE' ? new Date() : undefined,
        });
        if (!result) throw new NotFoundError('Umowa');
        return result;
    }

    async deleteContract(id: string, userId: string) {
        const existing = await contractsRepository.findById(id, userId);
        if (!existing) throw new NotFoundError('Umowa');
        await contractsRepository.delete(id, userId);
        return true;
    }

    async createContractFromOffer(offerId: string, userId: string) {
        const offer = await contractsRepository.findOfferForContract(offerId, userId);
        if (!offer) throw new NotFoundError('Oferta');
        if (!offer.clientId) throw new ValidationError('Najpierw skonwertuj lead na klienta, aby utworzyć umowę');

        return this.createContract(userId, {
            title: `Umowa - ${offer.title}`,
            description: offer.description ?? undefined,
            clientId: offer.clientId,
            offerId: offer.id,
            terms: offer.terms ?? undefined,
            paymentDays: offer.paymentDays,
            items: offer.items.map((item) => ({
                name: item.name,
                description: item.description ?? undefined,
                quantity: Number(item.quantity),
                unit: item.unit,
                unitPrice: Number(item.unitPrice),
                vatRate: Number(item.vatRate),
                discount: Number(item.discount),
                position: item.position,
            })),
        });
    }

    async getContractsStats(userId: string) {
        const [byStatus, values, activeContracts] = await Promise.all([
            contractsRepository.groupByStatus(userId),
            contractsRepository.aggregateTotalGross(userId),
            contractsRepository.aggregateTotalGross(userId, 'ACTIVE'),
        ]);
        const total = byStatus.reduce((sum, item) => sum + item._count.status, 0);

        const statusCounts: Record<string, number> = {
            DRAFT: 0,
            PENDING_SIGNATURE: 0,
            ACTIVE: 0,
            COMPLETED: 0,
            TERMINATED: 0,
            EXPIRED: 0,
        };

        byStatus.forEach((item) => {
            statusCounts[item.status] = item._count.status;
        });

        return {
            total,
            byStatus: statusCounts,
            totalValue: Number(values._sum.totalGross ?? 0),
            activeValue: Number(activeContracts._sum.totalGross ?? 0),
        };
    }

    async publishContract(id: string, userId: string) {
        const contract = await contractsRepository.findPublicToken(id, userId);
        if (!contract) throw new NotFoundError('Umowa');

        if (contract.publicToken) {
            return {
                publicToken: contract.publicToken,
                publicUrl: `${config.frontendUrl}/contract/view/${contract.publicToken}`,
                alreadyPublished: true,
            };
        }

        const token = randomBytes(32).toString('hex');
        await contractsRepository.update(id, userId, { publicToken: token });

        return {
            publicToken: token,
            publicUrl: `${config.frontendUrl}/contract/view/${token}`,
            alreadyPublished: false,
        };
    }

    async unpublishContract(id: string, userId: string) {
        const contract = await contractsRepository.findById(id, userId);
        if (!contract) throw new NotFoundError('Umowa');

        await contractsRepository.update(id, userId, { publicToken: null });
        return { unpublished: true };
    }
}

export const contractsService = new ContractsService();

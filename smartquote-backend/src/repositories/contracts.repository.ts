// src/repositories/contracts.repository.ts

import { Prisma, ContractStatus } from '@prisma/client';
import prisma from '../lib/prisma';
import { validateOwnedRelations } from './ownership.repository';
import { userWithCompanySelect } from './userWithCompany.select';
import { ValidationError } from '../errors/domain.errors';

export interface ContractsFilter {
    userId: string;
    page?: number;
    limit?: number;
    status?: ContractStatus;
    clientId?: string;
    search?: string;
}

export interface ContractItemData {
    name: string;
    description?: string | null;
    quantity: number;
    unit: string;
    unitPrice: number;
    vatRate: number;
    discount: number;
    totalNet: number;
    totalVat: number;
    totalGross: number;
    position: number;
}

export interface CreateContractData {
    number: string;
    title: string;
    description?: string | null;
    clientId: string;
    offerId?: string | null;
    userId: string;
    startDate?: Date | null;
    endDate?: Date | null;
    terms?: string | null;
    paymentTerms?: string | null;
    paymentDays: number;
    notes?: string | null;
    templateType?: string | null;
    blocks?: Prisma.InputJsonValue | typeof Prisma.JsonNull;
    totalNet: number;
    totalVat: number;
    totalGross: number;
    items: ContractItemData[];
}

export interface UpdateContractData {
    clientId?: string;
    title?: string;
    description?: string | null;
    status?: ContractStatus;
    startDate?: Date | null;
    endDate?: Date | null;
    signedAt?: Date | null;
    sentAt?: Date | null;
    terms?: string | null;
    paymentTerms?: string | null;
    paymentDays?: number;
    notes?: string | null;
    templateType?: string | null;
    blocks?: Prisma.InputJsonValue | typeof Prisma.JsonNull;
    totalNet?: number;
    totalVat?: number;
    totalGross?: number;
    publicToken?: string | null;
}

const contractWithClientInclude = {
    client: true,
    _count: { select: { items: true } as const },
} as const;

const contractFullInclude = {
    client: true,
    offer: true,
    items: { orderBy: { position: 'asc' } as const },
    signatureLog: true,
} as const;

const contractWithUserInclude = {
    client: true,
    items: { orderBy: { position: 'asc' } as const },
    signatureLog: true,
    user: { select: userWithCompanySelect },
} as const;

export class ContractsRepository {
    async validateRelations(userId: string, clientId: string, offerId?: string | null): Promise<void> {
        await validateOwnedRelations(userId, { clientId, offerId });

        if (offerId) {
            const offer = await prisma.offer.findFirst({
                where: { id: offerId, userId },
                select: { clientId: true },
            });
            if (offer?.clientId !== clientId) {
                throw new ValidationError('Oferta i umowa muszą dotyczyć tego samego klienta');
            }
        }
    }

    async findAll(filter: ContractsFilter) {
        const page = filter.page ?? 1;
        const limit = filter.limit ?? 10;

        const where: Prisma.ContractWhereInput = { userId: filter.userId };

        if (filter.status) where.status = filter.status;
        if (filter.clientId) where.clientId = filter.clientId;

        if (filter.search) {
            where.OR = [
                { number: { contains: filter.search, mode: 'insensitive' } },
                { title: { contains: filter.search, mode: 'insensitive' } },
                { client: { name: { contains: filter.search, mode: 'insensitive' } } },
            ];
        }

        const [contracts, total] = await Promise.all([
            prisma.contract.findMany({
                where,
                include: contractWithClientInclude,
                orderBy: { createdAt: 'desc' },
                skip: (page - 1) * limit,
                take: limit,
            }),
            prisma.contract.count({ where }),
        ]);

        return { contracts, total, page, limit };
    }

    async findById(id: string, userId: string) {
        return prisma.contract.findFirst({
            where: { id, userId },
            include: contractFullInclude,
        });
    }

    async findByIdWithUser(id: string, userId: string) {
        return prisma.contract.findFirst({
            where: { id, userId },
            include: contractWithUserInclude,
        });
    }

    async findPublicToken(id: string, userId: string) {
        return prisma.contract.findFirst({
            where: { id, userId },
            select: { id: true, publicToken: true },
        });
    }

    async findByPublicToken(publicToken: string) {
        return prisma.contract.findUnique({
            where: { publicToken },
            include: contractWithUserInclude,
        });
    }

    async sign(id: string, signature: Omit<Prisma.ContractSignatureLogUncheckedCreateInput, 'contractId'>) {
        return prisma.$transaction(async (tx) => {
            const signatureLog = await tx.contractSignatureLog.create({
                data: { ...signature, contractId: id },
            });
            await tx.contract.update({
                where: { id },
                data: { status: 'ACTIVE', signedAt: new Date() },
            });
            return signatureLog;
        });
    }

    async create(data: CreateContractData) {
        const { items, ...contractData } = data;

        return prisma.contract.create({
            data: {
                ...contractData,
                items: { create: items },
            },
            include: {
                client: true,
                items: true,
            },
        });
    }

    async update(id: string, userId: string, data: UpdateContractData) {
        return prisma.$transaction(async (tx) => {
            const record = await tx.contract.findFirst({ where: { id, userId }, select: { id: true } });
            if (!record) return null;
            return tx.contract.update({
                where: { id },
                data,
                include: {
                    client: true,
                    items: { orderBy: { position: 'asc' } as const },
                },
            });
        });
    }

    async updateWithItems(
        id: string,
        userId: string,
        data: UpdateContractData,
        items: ContractItemData[],
    ) {
        return prisma.$transaction(async (tx) => {
            const record = await tx.contract.findFirst({ where: { id, userId }, select: { id: true } });
            if (!record) return null;

            await tx.contractItem.deleteMany({ where: { contractId: id } });

            return tx.contract.update({
                where: { id },
                data: {
                    ...data,
                    items: { create: items },
                },
                include: {
                    client: true,
                    items: { orderBy: { position: 'asc' } as const },
                },
            });
        });
    }

    async delete(id: string, userId: string): Promise<boolean> {
        const result = await prisma.contract.deleteMany({ where: { id, userId } });
        return result.count > 0;
    }

    async groupByStatus(userId: string) {
        return prisma.contract.groupBy({
            by: ['status'],
            where: { userId },
            _count: { status: true },
        });
    }

    async aggregateTotalGross(userId: string, statusFilter?: ContractStatus) {
        return prisma.contract.aggregate({
            where: { userId, ...(statusFilter ? { status: statusFilter } : {}) },
            _sum: { totalGross: true },
        });
    }

    async findOfferForContract(offerId: string, userId: string) {
        return prisma.offer.findFirst({
            where: { id: offerId, userId },
            include: {
                client: true,
                items: { orderBy: { position: 'asc' } as const },
            },
        });
    }
}

export const contractsRepository = new ContractsRepository();

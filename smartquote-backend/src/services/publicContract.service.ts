// smartquote_backend/src/services/publicContract.service.ts
import { createHash } from 'crypto';
import { Prisma } from '@prisma/client';
import { config } from '../config';
import { DomainError } from '../errors/domain.errors';
import { createModuleLogger } from '../lib/logger';
import { contractsRepository } from '../repositories/contracts.repository';
import { serializeItem } from '../utils/serializeItem';
import { emailService } from './email';
import { notificationService } from './notification.service';
import { pdfService } from './pdf';
import { mapToPDFContract, mapToPDFUser } from './pdf/data-mapper';
import { getUserEmailConfig } from './settings.service';

const log = createModuleLogger('public-contract');

interface SignContractInput {
    signerName: string;
    signerEmail: string;
    signatureImage: string;
    ipAddress: string;
    userAgent: string;
}

function generateContractContentHash(
    items: Array<{ name: string; quantity: number; unitPrice: number; totalGross: number }>,
    totals: { totalNet: number; totalVat: number; totalGross: number },
    currency: string
): string {
    const sortedItems = [...items].sort((a, b) => a.name.localeCompare(b.name));
    const content = JSON.stringify({
        items: sortedItems.map(i => ({
            name: i.name,
            quantity: i.quantity,
            unitPrice: i.unitPrice,
            totalGross: i.totalGross,
        })),
        totals,
        currency,
    });
    return createHash('sha256').update(content).digest('hex');
}

type PublicContract = NonNullable<Awaited<ReturnType<typeof contractsRepository.findByPublicToken>>>;

function serializeTotals(contract: PublicContract) {
    return {
        totalNet: Number(contract.totalNet),
        totalVat: Number(contract.totalVat),
        totalGross: Number(contract.totalGross),
    };
}

class PublicContractService {
    async getContractByToken(token: string) {
        const contract = await this.findOrThrow(token);
        const { client, signatureLog } = contract;

        return {
            id: contract.id,
            number: contract.number,
            title: contract.title,
            description: contract.description,
            status: contract.status,
            templateType: contract.templateType ?? 'classic',
            blocks: contract.blocks ?? null,
            ...serializeTotals(contract),
            currency: contract.currency,
            startDate: contract.startDate,
            endDate: contract.endDate,
            signedAt: contract.signedAt,
            terms: contract.terms,
            paymentTerms: contract.paymentTerms,
            paymentDays: contract.paymentDays,
            createdAt: contract.createdAt,
            items: contract.items.map((item) => ({
                id: item.id,
                ...serializeItem(item),
                position: item.position,
            })),
            client: {
                name: client.name,
                company: client.company,
                email: client.email,
                phone: client.phone,
                nip: client.nip,
                address: client.address,
                city: client.city,
                postalCode: client.postalCode,
            },
            seller: mapToPDFUser(contract.user),
            signatureLog: signatureLog && {
                signerName: signatureLog.signerName,
                signerEmail: signatureLog.signerEmail,
                signedAt: signatureLog.signedAt,
                contentHash: signatureLog.contentHash,
                signatureImage: signatureLog.signatureImage,
            },
        };
    }

    async generatePDF(token: string): Promise<{ buffer: Buffer; filename: string }> {
        const contract = await this.findOrThrow(token);
        return {
            buffer: await pdfService.generateContractPDF(mapToPDFContract(contract)),
            filename: `umowa-${contract.number}.pdf`,
        };
    }

    async signContract(token: string, input: SignContractInput) {
        const contract = await this.findOrThrow(token);

        if (contract.signatureLog) {
            throw new DomainError('ALREADY_SIGNED', 'Umowa została już podpisana', 409);
        }

        if (contract.status !== 'PENDING_SIGNATURE') {
            throw new DomainError('INVALID_STATUS', 'Umowa nie oczekuje na podpis', 400);
        }

        const items = contract.items.map(serializeItem);
        const totals = serializeTotals(contract);
        const signedData = {
            items,
            totals,
            currency: contract.currency,
            contractNumber: contract.number,
            contractTitle: contract.title,
            clientName: contract.client.name,
        };

        const signature = await contractsRepository.sign(contract.id, {
            ipAddress: input.ipAddress,
            userAgent: input.userAgent,
            contentHash: generateContractContentHash(items, totals, contract.currency),
            signatureImage: input.signatureImage,
            signerName: input.signerName,
            signerEmail: input.signerEmail,
            signedData: signedData as Prisma.InputJsonValue,
            totalNet: contract.totalNet,
            totalVat: contract.totalVat,
            totalGross: contract.totalGross,
            currency: contract.currency,
        });

        void notificationService.contractSigned(contract.user.id, {
            contractId: contract.id,
            contractNumber: contract.number,
            contractTitle: contract.title,
            signerName: input.signerName,
            signerEmail: input.signerEmail,
        });
        void this.sendSignatureConfirmation(contract, signature, token);

        return {
            signedAt: signature.signedAt,
            contentHash: signature.contentHash,
            signerName: signature.signerName,
        };
    }

    private async findOrThrow(token: string): Promise<PublicContract> {
        const contract = await contractsRepository.findByPublicToken(token);
        if (!contract) {
            throw new DomainError('NOT_FOUND', 'Umowa nie została znaleziona lub link jest nieaktywny', 404);
        }
        return contract;
    }

    private async sendSignatureConfirmation(
        contract: PublicContract,
        signature: Awaited<ReturnType<typeof contractsRepository.sign>>,
        token: string,
    ): Promise<void> {
        try {
            const emailConfig = await getUserEmailConfig(contract.user.id);
            if (!emailConfig) return;

            await emailService.sendSignatureConfirmation(
                signature.signerEmail,
                {
                    contractNumber: contract.number,
                    contractTitle: contract.title,
                    signerName: signature.signerName,
                    totalGross: Number(contract.totalGross),
                    currency: contract.currency,
                    contentHash: signature.contentHash,
                    signedAt: signature.signedAt.toISOString(),
                    publicUrl: `${config.frontendUrl}/contract/view/${token}`,
                    sellerName: contract.user.name || 'SmartQuote',
                    companyName: contract.user.companyInfo?.name || null,
                },
                emailConfig,
            );
        } catch (err: unknown) {
            log.error({ err, contractId: contract.id }, 'Signature email error');
        }
    }
}

export const publicContractService = new PublicContractService();

// src/services/offers.service.ts
import { randomBytes } from 'crypto';
import { OfferStatus, Prisma } from '@prisma/client';
import { Decimal } from '@prisma/client/runtime/library';
import { config } from '../config';
import { createModuleLogger } from '../lib/logger';
import { offersRepository, CreateOfferData, OfferItemData, UpdateOfferData } from '../repositories/offers.repository';
import { clientsRepository } from '../repositories/clients.repository';
import { leadsRepository } from '../repositories/leads.repository';
import { CreateOfferInput, UpdateOfferInput, OfferItemInput } from '../types';
import { generateOfferNumber } from '../utils/documentNumber';
import { retryOnUniqueViolation } from '../utils/prismaErrors';
import { emailService } from './email';
import { getUserEmailConfig } from './settings.service';
import { buildItemWithTotals, calculateOfferTotals, ItemWithTotals } from './shared/offer-calculations';
import { triggerPostMortem } from './shared/postmortem.utils';
import { NotFoundError, ValidationError, ExternalServiceError } from '../errors/domain.errors';
import { mapToPDFOffer } from './pdf/data-mapper';
import { safePdfFilename } from './pdf/helpers';
import { pdfService } from './pdf';
import { BlockTotals, syncTotalsFromBlocks } from '../utils/syncTotalsFromBlocks';
import { sanitizeRichText } from '../utils/sanitizeHtml';

const logger = createModuleLogger('offers-service');

function buildItemsWithTotals(items: OfferItemInput[]): ItemWithTotals[] {
    return items.map((item, index) => buildItemWithTotals(item, index));
}

function splitTotalNet(item: Pick<OfferItemData, 'quantity' | 'discount'>, totalNet: number) {
    const quantity = Number(item.quantity) || 1;
    const discount = Number(item.discount) || 0;
    const divisor = quantity * (1 - discount / 100);
    return { quantity, discount, unitPrice: divisor > 0 ? totalNet / divisor : totalNet };
}

function syncSinglePlaceholderItem(
    item: Omit<OfferItemData, 'unitPrice' | 'vatRate' | 'totalNet' | 'totalVat' | 'totalGross' | 'position'>,
    totals: BlockTotals,
): ItemWithTotals {
    return buildItemWithTotals({
        name: item.name,
        description: item.description ?? undefined,
        unit: item.unit,
        ...splitTotalNet(item, totals.totalNet),
        vatRate: totals.vatRate,
        isOptional: item.isOptional,
        minQuantity: item.minQuantity ?? undefined,
        maxQuantity: item.maxQuantity ?? undefined,
        variantName: item.variantName ?? undefined,
    }, 0);
}

function toBlocksValue(blocks: unknown): NonNullable<UpdateOfferData['blocks']> {
    return blocks != null ? (blocks as Prisma.InputJsonValue) : Prisma.JsonNull;
}

function offerPublicUrl(publicToken: string): string {
    return `${config.frontendUrl}/offer/view/${publicToken}`;
}

type OfferWithBlockTotals = {
    templateType: string | null;
    blocks: Prisma.JsonValue | null;
    totalNet: Decimal;
    totalVat: Decimal;
    totalGross: Decimal;
    items?: Array<{
        quantity: Decimal | number;
        discount: Decimal | number;
        unitPrice: Decimal;
        vatRate: Decimal;
        totalNet: Decimal;
        totalVat: Decimal;
        totalGross: Decimal;
    }>;
};

function normalizeOfferFromBlockTotals<T extends OfferWithBlockTotals>(offer: T): T {
    if (!offer.blocks || typeof offer.blocks !== 'object' || Array.isArray(offer.blocks)) {
        return offer;
    }

    const totals = syncTotalsFromBlocks(
        offer.blocks as Record<string, unknown>,
        offer.templateType ?? 'classic',
    );
    if (!totals) return offer;

    const normalized = {
        ...offer,
        totalNet: new Decimal(totals.totalNet),
        totalVat: new Decimal(totals.totalVat),
        totalGross: new Decimal(totals.totalGross),
    };

    if (offer.items?.length !== 1) return normalized;

    const item = offer.items[0];
    const { unitPrice } = splitTotalNet(item, totals.totalNet);

    return {
        ...normalized,
        items: [{
            ...item,
            unitPrice: new Decimal(unitPrice).toDecimalPlaces(2),
            vatRate: new Decimal(totals.vatRate),
            totalNet: new Decimal(totals.totalNet),
            totalVat: new Decimal(totals.totalVat),
            totalGross: new Decimal(totals.totalGross),
        }],
    };
}

const STATUS_TIMESTAMP_KEY: Partial<Record<string, 'sentAt' | 'viewedAt' | 'acceptedAt' | 'rejectedAt'>> = {
    SENT: 'sentAt',
    VIEWED: 'viewedAt',
    ACCEPTED: 'acceptedAt',
    REJECTED: 'rejectedAt',
};

export class OffersService {
    async create(userId: string, data: CreateOfferInput) {
        if (Boolean(data.clientId) === Boolean(data.leadId)) {
            throw new ValidationError('Należy wskazać klienta albo leada');
        }

        if (data.clientId && !(await clientsRepository.existsForUser(data.clientId, userId))) {
            throw new NotFoundError('Klient');
        }

        if (data.leadId && !(await leadsRepository.findById(data.leadId, userId))) {
            throw new NotFoundError('Lead');
        }

        let itemsWithTotals = buildItemsWithTotals(data.items);
        let offerTotals = calculateOfferTotals(itemsWithTotals);

        // Document-template offers carry no line items — their price is typed into
        // the block editor. Mirror that block price override onto the offer totals
        // so the list, details and PDF all show the same value from the start.
        if (data.blocks != null) {
            const fromBlocks = syncTotalsFromBlocks(
                data.blocks as Record<string, unknown>,
                data.templateType ?? 'classic',
            );
            if (fromBlocks) {
                offerTotals = {
                    totalNet: new Decimal(fromBlocks.totalNet),
                    totalVat: new Decimal(fromBlocks.totalVat),
                    totalGross: new Decimal(fromBlocks.totalGross),
                };
                if (itemsWithTotals.length === 1) {
                    itemsWithTotals = [syncSinglePlaceholderItem(itemsWithTotals[0], fromBlocks)];
                }
            }
        }

        return this.createWithNumber({
            title: data.title,
            description: sanitizeRichText(data.description),
            validUntil: data.validUntil ? new Date(data.validUntil) : null,
            notes: data.notes,
            terms: sanitizeRichText(data.terms),
            paymentDays: data.paymentDays ?? 14,
            requireAuditTrail: data.requireAuditTrail ?? false,
            ...offerTotals,
            userId,
            clientId: data.clientId ?? null,
            leadId: data.leadId ?? null,
            items: itemsWithTotals,
            templateType: data.templateType ?? 'classic',
            blocks: toBlocksValue(data.blocks),
        });
    }

    private createWithNumber(data: Omit<CreateOfferData, 'number'>) {
        return retryOnUniqueViolation(async () => {
            const number = await generateOfferNumber(data.userId);
            logger.info({ userId: data.userId, offerNumber: number }, 'Creating offer');
            return offersRepository.create({ ...data, number });
        });
    }

    async findById(id: string, userId: string) {
        const offer = await offersRepository.findById(id, userId);
        if (!offer) throw new NotFoundError('Oferta');
        return normalizeOfferFromBlockTotals(offer);
    }

    async findAll(userId: string, query: Record<string, string | undefined>) {
        const result = await offersRepository.findAll({ userId, ...query });
        return {
            ...result,
            offers: result.offers.map(normalizeOfferFromBlockTotals),
        };
    }

    async update(id: string, userId: string, data: UpdateOfferInput) {
        const existing = await offersRepository.findById(id, userId);
        if (!existing) throw new NotFoundError('Oferta');

        const previousStatus = existing.status;

        const updateData: UpdateOfferData = {
            title: data.title,
            description: sanitizeRichText(data.description),
            validUntil: data.validUntil ? new Date(data.validUntil) : data.validUntil === undefined ? undefined : null,
            notes: data.notes,
            terms: sanitizeRichText(data.terms),
            paymentDays: data.paymentDays,
        };

        if (data.clientId && data.clientId !== existing.clientId) {
            if (!(await clientsRepository.existsForUser(data.clientId, userId))) throw new NotFoundError('Klient');
            updateData.clientId = data.clientId;
            updateData.leadId = null;
        }

        if (data.requireAuditTrail !== undefined) {
            updateData.requireAuditTrail = data.requireAuditTrail;
        }

        if (data.templateType !== undefined && data.templateType !== (existing.templateType ?? 'classic')) {
            throw new ValidationError('Nie można zmienić szablonu istniejącej oferty');
        }

        if (data.blocks !== undefined) {
            updateData.blocks = toBlocksValue(data.blocks);
        }

        let items: ItemWithTotals[] | undefined;
        if (data.items && data.items.length > 0) {
            items = buildItemsWithTotals(data.items);
            Object.assign(updateData, calculateOfferTotals(items));
        } else if (data.blocks != null) {
            // When a block template has a priceOverride, sync it to the offer totals
            // so all views (list, details, PDF) show the same price. The block key
            // holding the override differs per template, hence existing.templateType.
            // Document-template offers never populate `items` (no items step in their
            // wizard), so the frontend sends `items: []` on every block-only save —
            // an empty array is truthy, so this must check length, not just presence.
            const totals = syncTotalsFromBlocks(
                data.blocks as Record<string, unknown>,
                existing.templateType,
            );
            if (totals) {
                const { totalNet, totalVat, totalGross } = totals;
                Object.assign(updateData, { totalNet, totalVat, totalGross });

                // Doc-template offers carry a single placeholder item mirroring
                // the headline price. Without this, the items table shows a
                // stale price (usually 0) while the totals just below it
                // already reflect the newly synced value.
                if (existing.items.length === 1) {
                    items = [syncSinglePlaceholderItem(existing.items[0], totals)];
                }
            }
        }

        if (data.status) {
            updateData.status = data.status as OfferStatus;
            const timestampKey = STATUS_TIMESTAMP_KEY[data.status];
            if (timestampKey) updateData[timestampKey] = new Date();
        }

        const result = items
            ? await offersRepository.updateWithItems(id, userId, updateData, items)
            : await offersRepository.update(id, userId, updateData);
        if (!result) throw new NotFoundError('Oferta');

        const isTerminalChange =
            data.status &&
            (data.status === 'ACCEPTED' || data.status === 'REJECTED') &&
            previousStatus !== data.status;

        if (isTerminalChange) {
            logger.info({ offerId: id, status: data.status }, 'Triggering post-mortem');
            triggerPostMortem(userId, id, data.status as 'ACCEPTED' | 'REJECTED', 'manual');
        }

        return result;
    }

    async delete(id: string, userId: string) {
        const deleted = await offersRepository.delete(id, userId);
        if (!deleted) throw new NotFoundError('Oferta');
    }

    async getStats(userId: string) {
        const [statuses, valueRowsWithoutBlocks, blockOffers] = await Promise.all([
            offersRepository.groupByStatus(userId),
            offersRepository.groupByStatusValueWithoutBlocks(userId),
            offersRepository.findBlockOffersForStats(userId),
        ]);

        const total = statuses.reduce((sum, status) => sum + status._count.status, 0);

        const valueByStatus: Partial<Record<OfferStatus, number>> = {};
        for (const row of valueRowsWithoutBlocks) {
            valueByStatus[row.status] = (valueByStatus[row.status] ?? 0) + Number(row._sum.totalGross ?? 0);
        }

        const normalizedBlockOffers = blockOffers.map(normalizeOfferFromBlockTotals);
        for (const offer of normalizedBlockOffers) {
            valueByStatus[offer.status] = (valueByStatus[offer.status] ?? 0) + Number(offer.totalGross);
        }

        const sumGross = (status?: OfferStatus) =>
            Object.entries(valueByStatus).reduce((sum, [key, value]) => {
                if (status && key !== status) return sum;
                return sum + (value ?? 0);
            }, 0);

        return {
            total,
            byStatus: statuses.reduce(
                (acc, s) => {
                    acc[s.status] = {
                        count: s._count.status,
                        value: valueByStatus[s.status] ?? 0,
                    };
                    return acc;
                },
                {} as Record<string, { count: number; value: number }>,
            ),
            totalValue: sumGross(),
            acceptedValue: sumGross('ACCEPTED'),
        };
    }

    async duplicate(id: string, userId: string) {
        const original = await offersRepository.findForDuplicate(id, userId);
        if (!original) throw new NotFoundError('Oferta');

        logger.info({ userId, originalId: id }, 'Duplicating offer');

        return this.createWithNumber({
            title: `${original.title} (kopia)`,
            description: original.description,
            validUntil: null,
            notes: original.notes,
            terms: original.terms,
            paymentDays: original.paymentDays,
            requireAuditTrail: original.requireAuditTrail,
            totalNet: original.totalNet,
            totalVat: original.totalVat,
            totalGross: original.totalGross,
            userId,
            clientId: original.clientId,
            leadId: original.leadId,
            templateType: original.templateType ?? 'classic',
            blocks: toBlocksValue(original.blocks),
            items: original.items.map((item) => ({ ...item, isSelected: true })),
        });
    }

    async publishOffer(offerId: string, userId: string) {
        const offer = await offersRepository.findByIdPublicFields(offerId, userId);
        if (!offer) throw new NotFoundError('Oferta');

        if (offer.publicToken && offer.isInteractive) {
            return {
                publicToken: offer.publicToken,
                publicUrl: offerPublicUrl(offer.publicToken),
                alreadyPublished: true,
            };
        }

        const publicToken = randomBytes(16).toString('base64url');

        const updated = await offersRepository.update(offerId, userId, {
            publicToken,
            isInteractive: true,
            status: offer.status === 'DRAFT' ? 'SENT' : (offer.status as OfferStatus),
            sentAt: offer.status === 'DRAFT' ? new Date() : undefined,
        });
        if (!updated) throw new NotFoundError('Oferta');

        logger.info({ offerId, publicToken }, 'Offer published');

        return {
            publicToken,
            publicUrl: offerPublicUrl(publicToken),
            alreadyPublished: false,
        };
    }

    async unpublishOffer(offerId: string, userId: string) {
        const offer = await offersRepository.findById(offerId, userId);
        if (!offer) throw new NotFoundError('Oferta');

        await offersRepository.update(offerId, userId, {
            publicToken: null,
            isInteractive: false,
        });

        logger.info({ offerId }, 'Offer unpublished');

        return true;
    }

    async generatePDF(offerId: string, userId: string): Promise<{ buffer: Buffer; filename: string }> {
        const offer = await offersRepository.findByIdWithUser(offerId, userId);
        if (!offer) throw new NotFoundError('Oferta');
        if ((offer.templateType ?? 'classic') !== 'classic') {
            throw new ValidationError('Ta oferta musi być generowana w zapisanym szablonie');
        }

        return {
            buffer: await pdfService.generateOfferPDF(mapToPDFOffer(offer)),
            filename: safePdfFilename(`Oferta_${offer.number}.pdf`),
        };
    }

    async sendOfferToClient(
        offerId: string,
        userId: string,
    ): Promise<{ sent: boolean; email: string }> {
        const offer = await offersRepository.findByIdForEmail(offerId, userId);
        if (!offer) throw new NotFoundError('Oferta');

        const recipient = offer.client ?? offer.lead;
        if (!recipient?.email) {
            throw new ValidationError('Odbiorca nie ma podanego adresu email');
        }

        const emailConfig = await getUserEmailConfig(userId);
        if (!emailConfig) {
            throw new ValidationError('Skonfiguruj sposób wysyłki e-maili w ustawieniach');
        }

        // Reserve the public link before sending, but defer the DRAFT→SENT
        // status flip until the email actually goes out. Flipping it here (as
        // this used to, via publishOffer) meant a failed send still left the
        // offer marked SENT with a sentAt timestamp — the dashboard would
        // claim the client was notified when they never received anything.
        let publicToken: string;
        if (offer.publicToken && offer.isInteractive) {
            publicToken = offer.publicToken;
        } else {
            publicToken = randomBytes(16).toString('base64url');
            const updated = await offersRepository.update(offerId, userId, {
                publicToken,
                isInteractive: true,
            });
            if (!updated) throw new NotFoundError('Oferta');
        }

        const publicUrl = offerPublicUrl(publicToken);

        const sent = await emailService.sendOfferLink(
            recipient.email,
            {
                offerNumber: offer.number,
                offerTitle: offer.title,
                clientName: recipient.name,
                totalGross: Number(offer.totalGross),
                currency: offer.currency,
                validUntil: offer.validUntil ? offer.validUntil.toISOString() : null,
                publicUrl,
                sellerName: offer.user.name ?? offer.user.email,
                companyName: offer.user.companyInfo?.name ?? null,
            },
            emailConfig,
        );

        if (!sent) {
            throw new ExternalServiceError('SMTP', 'Nie udało się wysłać emaila. Sprawdź konfigurację SMTP');
        }

        if (offer.status === 'DRAFT') {
            await offersRepository.update(offerId, userId, {
                status: 'SENT',
                sentAt: new Date(),
            });
        }

        logger.info({ offerId, clientEmail: recipient.email }, 'Offer email sent');

        return { sent: true, email: recipient.email };
    }

    async getOfferAnalytics(offerId: string, userId: string) {
        const offer = await offersRepository.findForAnalytics(offerId, userId);
        if (!offer) throw new NotFoundError('Oferta');

        const uniqueIps = new Set(
            offer.views.filter((v) => v.ipAddress).map((v) => v.ipAddress),
        );

        return {
            ...offer,
            uniqueVisitors: uniqueIps.size,
            publicUrl: offer.publicToken ? offerPublicUrl(offer.publicToken) : null,
        };
    }

    async getOfferComments(offerId: string, userId: string) {
        const offer = await offersRepository.findById(offerId, userId);
        if (!offer) throw new NotFoundError('Oferta');
        return offersRepository.findComments(offerId);
    }

    async addSellerComment(offerId: string, userId: string, content: string) {
        const offer = await offersRepository.findById(offerId, userId);
        if (!offer) throw new NotFoundError('Oferta');
        return offersRepository.createCommentWithInteraction(offerId, content);
    }
}

export const offersService = new OffersService();

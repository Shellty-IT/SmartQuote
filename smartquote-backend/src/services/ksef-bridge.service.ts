// src/services/ksef-bridge.service.ts

import crypto from 'crypto';
import { Client, CompanyInfo, Prisma } from '@prisma/client';
import prisma from '../lib/prisma';
import { config } from '../config';
import { createModuleLogger } from '../lib/logger';
import { DomainError, ExternalServiceError } from '../errors/domain.errors';
import { serializeItem } from '../utils/serializeItem';

const log = createModuleLogger('ksef-bridge');

interface KsefMasterResponse {
    draftId?: string;
    message?: string;
    success?: boolean;
}

interface KsefExistsResponse {
    success: boolean;
    exists: boolean;
    companyName?: string;
    message?: string;
}

export interface AvailabilityResult {
    available: boolean;
    reason?:
        | 'NO_SELLER_NIP'
        | 'KSEF_ACCOUNT_NOT_FOUND'
        | 'KSEF_NOT_CONFIGURED'
        | 'KSEF_UNREACHABLE';
    sellerNip?: string;
    companyName?: string;
}

// Fix #6 – bounded cache: max 2000 entries, periodic eviction of expired items.
const AVAILABILITY_CACHE_MAX = 2000;
const availabilityCache = new Map<string, { result: AvailabilityResult; expiresAt: number }>();

function evictExpiredCache(): void {
    // Fast-path: only scan when the map has grown large enough to warrant cleanup.
    if (availabilityCache.size < AVAILABILITY_CACHE_MAX / 2) return;
    const now = Date.now();
    for (const [key, entry] of availabilityCache) {
        if (entry.expiresAt <= now) availabilityCache.delete(key);
    }
    // If still over the cap (all entries are fresh), evict oldest by expiry time.
    if (availabilityCache.size >= AVAILABILITY_CACHE_MAX) {
        const sorted = [...availabilityCache.entries()].sort((a, b) => a[1].expiresAt - b[1].expiresAt);
        const toDelete = sorted.slice(0, availabilityCache.size - Math.floor(AVAILABILITY_CACHE_MAX * 0.8));
        for (const [key] of toDelete) availabilityCache.delete(key);
    }
}

const ksefOfferInclude = {
    client: true,
    items: { where: { isSelected: true }, orderBy: { position: 'asc' } },
    user: { select: { companyInfo: true } },
} satisfies Prisma.OfferInclude;

type KsefOffer = Prisma.OfferGetPayload<{ include: typeof ksefOfferInclude }>;

function mapParty(party: Pick<CompanyInfo | Client, 'name' | 'nip' | 'address' | 'city' | 'postalCode'> | null) {
    return {
        name: party?.name || '',
        nip: party?.nip || '',
        address: party?.address || '',
        city: party?.city || '',
        postalCode: party?.postalCode || '',
    };
}

function mapInvoiceData(offer: KsefOffer) {
    return {
        seller: mapParty(offer.user.companyInfo),
        buyer: mapParty(offer.client),
        items: offer.items.map(serializeItem),
    };
}

function offerNotFound(): DomainError {
    return new DomainError('NOT_FOUND', 'Oferta nie znaleziona lub nie ma statusu ACCEPTED', 404);
}

function calculateDueDate(paymentDays: number): string {
    const date = new Date();
    date.setDate(date.getDate() + paymentDays);
    return date.toISOString().split('T')[0];
}

// Fix #4 – HMAC verification for incoming webhooks from KSeF Master.
// KSeF Master signs: HMAC-SHA256(secret, "${timestamp}.${smartQuoteId}.${action}")
// and sends X-Timestamp + X-Signature headers. We verify both the signature and
// that the timestamp is within a 5-minute window (prevents replay attacks).
export function verifyWebhookHmac(
    secret: string,
    timestamp: string,
    smartQuoteId: string,
    action: string,
    signature: string,
): boolean {
    try {
        const MAX_AGE_SECONDS = 5 * 60;
        const ts = parseInt(timestamp, 10);
        if (isNaN(ts) || Math.abs(Date.now() / 1000 - ts) > MAX_AGE_SECONDS) {
            log.warn({ timestamp }, 'Webhook timestamp outside 5-min window');
            return false;
        }

        const expected = crypto
            .createHmac('sha256', secret)
            .update(`${timestamp}.${smartQuoteId}.${action}`)
            .digest('hex');

        // Constant-time comparison prevents timing attacks.
        const sigBuf = Buffer.from(signature, 'hex');
        const expBuf = Buffer.from(expected, 'hex');
        if (sigBuf.length !== expBuf.length) return false;
        return crypto.timingSafeEqual(sigBuf, expBuf);
    } catch {
        return false;
    }
}

export class KsefBridgeService {
    // Fix #15 – TTL from config instead of hardcoded constant.
    private get cacheTtl(): number {
        return config.ksef.availabilityCacheTtlMs;
    }

    async checkAvailability(userId: string, forceRefresh = false): Promise<AvailabilityResult> {
        evictExpiredCache(); // Fix #6 – clean up before adding new entries

        if (!forceRefresh) {
            const cached = availabilityCache.get(userId);
            if (cached && cached.expiresAt > Date.now()) return cached.result;
        }

        const result = await this.computeAvailability(userId);
        availabilityCache.set(userId, { result, expiresAt: Date.now() + this.cacheTtl });
        return result;
    }

    // Fix #5 – expose so settings service can call this when NIP changes.
    invalidateAvailability(userId: string): void {
        availabilityCache.delete(userId);
        log.debug({ userId }, 'KSeF availability cache invalidated');
    }

    private async computeAvailability(userId: string): Promise<AvailabilityResult> {
        const companyInfo = await prisma.companyInfo.findUnique({
            where: { userId },
            select: { nip: true },
        });

        const nip = companyInfo?.nip?.trim();
        if (!nip || !/^\d{10}$/.test(nip)) {
            return { available: false, reason: 'NO_SELLER_NIP' };
        }

        const { masterUrl, masterApiKey } = config.ksef;
        if (!masterUrl || !masterApiKey) {
            return { available: false, reason: 'KSEF_NOT_CONFIGURED', sellerNip: nip };
        }

        try {
            const response = await fetch(
                `${masterUrl}/api/v1/import/companies/exists?nip=${encodeURIComponent(nip)}`,
                { method: 'GET', headers: { 'X-API-Key': masterApiKey } }
            );

            if (!response.ok) {
                return { available: false, reason: 'KSEF_UNREACHABLE', sellerNip: nip };
            }

            const data = (await response.json()) as KsefExistsResponse;
            if (!data.exists) {
                return { available: false, reason: 'KSEF_ACCOUNT_NOT_FOUND', sellerNip: nip };
            }

            return { available: true, sellerNip: nip, companyName: data.companyName };
        } catch {
            return { available: false, reason: 'KSEF_UNREACHABLE', sellerNip: nip };
        }
    }

    async getPreviewData(offerId: string, userId: string) {
        const offer = await this.findAcceptedOffer(offerId, userId);
        if (!offer?.client) throw offerNotFound();

        const today = new Date().toISOString().split('T')[0];

        return {
            offer: {
                id: offer.id,
                number: offer.number,
                title: offer.title,
                totalNet: Number(offer.totalNet),
                totalVat: Number(offer.totalVat),
                totalGross: Number(offer.totalGross),
                currency: offer.currency,
                paymentDays: offer.paymentDays,
                invoiceSentAt: offer.invoiceSentAt?.toISOString() || null,
            },
            suggestedIssueDate: today,
            suggestedDueDate: calculateDueDate(offer.paymentDays),
            ...mapInvoiceData(offer),
        };
    }

    async sendToKsefMaster(
        offerId: string,
        userId: string,
        issueDate: string,
        dueDate: string
    ) {
        const offer = await this.findAcceptedOffer(offerId, userId);

        if (!offer) throw offerNotFound();
        if (offer.invoiceSentAt) {
            throw new DomainError('ALREADY_SENT', 'Faktura została już przesłana do KSeF Master', 409);
        }
        if (!offer.user.companyInfo?.nip) {
            throw new DomainError('SELLER_NIP_MISSING', 'Brak NIP sprzedawcy - uzupełnij dane firmy w ustawieniach', 400);
        }
        if (!offer.client) {
            throw new DomainError('BUYER_CLIENT_REQUIRED', 'Oferta nie ma przypisanego klienta', 400);
        }
        if (!offer.client.nip) {
            throw new DomainError('BUYER_NIP_MISSING', 'Brak NIP nabywcy - uzupełnij dane klienta', 400);
        }
        if (offer.items.length === 0) {
            throw new DomainError('NO_ITEMS', 'Oferta nie zawiera zaznaczonych pozycji', 400);
        }

        const { masterUrl: ksefMasterUrl, masterApiKey: apiKey } = config.ksef;

        if (!ksefMasterUrl || !apiKey) {
            throw new DomainError('KSEF_NOT_CONFIGURED', 'Integracja KSeF Master nie jest skonfigurowana', 400);
        }

        const payload = {
            smartQuoteId: offer.id,
            offerNumber: offer.number,
            issueDate,
            dueDate,
            ...mapInvoiceData(offer),
            totalNet: Number(offer.totalNet),
            totalVat: Number(offer.totalVat),
            totalGross: Number(offer.totalGross),
            currency: offer.currency,
            paymentDays: offer.paymentDays,
        };

        const response = await fetch(`${ksefMasterUrl}/api/v1/import/smartquote`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-API-Key': apiKey,
            },
            body: JSON.stringify(payload),
        }).catch((err: unknown) => {
            throw new ExternalServiceError(
                'KSEF',
                'Nie udało się przesłać faktury do KSeF Master',
                err instanceof Error ? err.message : String(err),
            );
        });

        let parsed: KsefMasterResponse | null = null;
        const rawBody = await response.text().catch(() => '');
        try {
            parsed = rawBody ? (JSON.parse(rawBody) as KsefMasterResponse) : null;
        } catch {
            parsed = null;
        }

        if (response.status === 409) {
            const draftId = parsed?.draftId ?? (await this.lookupExistingDraftId(offer.id, ksefMasterUrl, apiKey));
            await prisma.offer.update({
                where: { id: offerId },
                data: { invoiceSentAt: new Date(), invoiceExternalId: draftId ?? null },
            });
            return { success: true, draftId: draftId ?? undefined, idempotent: true };
        }

        if (!response.ok) {
            throw new ExternalServiceError(
                'KSEF',
                'Nie udało się przesłać faktury do KSeF Master',
                parsed?.message || `HTTP ${response.status}`,
            );
        }

        await prisma.offer.update({
            where: { id: offerId },
            data: {
                invoiceSentAt: new Date(),
                invoiceExternalId: parsed?.draftId || null,
            },
        });

        return { success: true, draftId: parsed?.draftId };
    }

    private findAcceptedOffer(offerId: string, userId: string) {
        return prisma.offer.findFirst({
            where: { id: offerId, userId, status: 'ACCEPTED' },
            include: ksefOfferInclude,
        });
    }

    // Fix #12 – log errors instead of silently swallowing them.
    private async lookupExistingDraftId(
        smartQuoteId: string,
        masterUrl: string,
        apiKey: string
    ): Promise<string | undefined> {
        try {
            const res = await fetch(
                `${masterUrl}/api/v1/import/drafts/by-smartquote/${encodeURIComponent(smartQuoteId)}`,
                { method: 'GET', headers: { 'X-API-Key': apiKey } }
            );
            if (!res.ok) {
                log.warn({ smartQuoteId, status: res.status }, 'Draft ID lookup returned non-OK status');
                return undefined;
            }
            const body = (await res.json()) as { draftId?: string };
            return body.draftId;
        } catch (err) {
            log.warn({ err, smartQuoteId }, 'Draft ID lookup failed');
            return undefined;
        }
    }

    async handleWebhook(
        smartQuoteId: string,
        action: string,
        externalId?: string
    ) {
        const offer = await prisma.offer.findFirst({
            where: { id: smartQuoteId },
            select: { id: true, invoiceSentAt: true },
        });

        if (!offer) throw new DomainError('NOT_FOUND', 'Oferta nie znaleziona', 404);

        if (action === 'rejected') {
            await prisma.offer.update({
                where: { id: smartQuoteId },
                data: {
                    invoiceSentAt: null,
                    invoiceExternalId: null,
                },
            });
        } else if (action === 'approved' && externalId) {
            await prisma.offer.update({
                where: { id: smartQuoteId },
                data: {
                    invoiceExternalId: externalId,
                },
            });
        }

        return { acknowledged: true };
    }
}

export const ksefBridgeService = new KsefBridgeService();

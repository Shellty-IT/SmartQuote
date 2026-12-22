// src/services/public-offer/notifier.ts
import { Logger } from 'pino';
import { notificationService } from '../notification.service';
import { emailService } from '../email';
import { getUserEmailConfig } from '../settings.service';
import { triggerPostMortem } from '../shared/postmortem.utils';

interface DecidedOffer {
    number: string;
    title: string;
    currency: string;
    client: { name: string } | null;
    lead: { name: string } | null;
    user: { email: string };
}

export class PublicOfferNotifier {
    constructor(
        private logger: Logger,
        private frontendUrl: string,
    ) {}

    fireViewed(userId: string, data: {
        offerId: string;
        offerNumber: string;
        offerTitle: string;
        clientName: string;
    }): void {
        notificationService
            .offerViewed(userId, data)
            .catch((err: unknown) => {
                this.logger.error({ err, userId, offerId: data.offerId }, 'Failed to send viewed notification');
            });
    }

    fireAccepted(userId: string, offerId: string, totalGross: number, offer: DecidedOffer): void {
        triggerPostMortem(userId, offerId, 'ACCEPTED', 'public');
        const recipient = offer.client ?? offer.lead ?? { name: 'Odbiorca' };

        notificationService
            .offerAccepted(userId, offer.user.email, {
                offerId,
                offerNumber: offer.number,
                offerTitle: offer.title,
                clientName: recipient.name,
                totalGross,
                currency: offer.currency,
            })
            .catch((err: unknown) => {
                this.logger.error({ err, userId, offerId }, 'Failed to send acceptance notification');
            });
    }

    fireRejected(userId: string, offerId: string, reason: string | undefined, offer: DecidedOffer): void {
        triggerPostMortem(userId, offerId, 'REJECTED', 'public');
        const recipient = offer.client ?? offer.lead ?? { name: 'Odbiorca' };

        notificationService
            .offerRejected(userId, offer.user.email, {
                offerId,
                offerNumber: offer.number,
                offerTitle: offer.title,
                clientName: recipient.name,
                reason,
            })
            .catch((err: unknown) => {
                this.logger.error({ err, userId, offerId }, 'Failed to send rejection notification');
            });
    }

    fireComment(userId: string, userEmail: string, data: {
        offerId: string;
        offerNumber: string;
        offerTitle: string;
        clientName: string;
        commentPreview: string;
    }): void {
        notificationService
            .offerComment(userId, userEmail, data)
            .catch((err: unknown) => {
                this.logger.error({ err, userId, offerId: data.offerId }, 'Failed to send comment notification');
            });
    }

    fireAcceptanceEmail(userId: string, clientEmail: string | null, data: {
        offerNumber: string;
        offerTitle: string;
        clientName: string;
        totalGross: number;
        currency: string;
        contentHash: string;
        acceptedAt: string;
        selectedVariant?: string | null;
        publicToken: string;
        sellerName: string;
        companyName: string | null;
    }): void {
        if (!clientEmail) {
            this.logger.warn({ userId, offerNumber: data.offerNumber }, 'No client email for acceptance confirmation');
            return;
        }

        getUserEmailConfig(userId)
            .then(async (emailConfig) => {
                if (!emailConfig) {
                    this.logger.warn({ userId }, 'Email provider not configured');
                    return;
                }

                const { publicToken, ...emailData } = data;
                const sent = await emailService.sendAcceptanceConfirmation(
                    clientEmail,
                    { ...emailData, publicUrl: `${this.frontendUrl}/offer/view/${publicToken}` },
                    emailConfig,
                );
                if (sent) {
                    this.logger.info({ userId, offerNumber: data.offerNumber }, 'Acceptance email sent');
                }
            })
            .catch((err: unknown) => {
                this.logger.error({ err, userId, clientEmail }, 'Failed to send acceptance email');
            });
    }
}

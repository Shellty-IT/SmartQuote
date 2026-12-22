// smartquote_backend/src/services/email/index.ts
import { config } from '../../config';
import type { EmailProviderConfig } from '../../types';
import { sendEmail } from './email-transport';
import {
    emailTemplates,
    type AcceptanceConfirmationEmailData,
    type CommentEmailData,
    type FollowUpReminderEmailData,
    type OfferAcceptedEmailData,
    type OfferLinkEmailData,
    type OfferRejectedEmailData,
    type SignatureConfirmationEmailData,
} from './templates';

function dashboardOfferUrl(offerId: string): string {
    return `${config.frontendUrl}/dashboard/offers/${offerId}`;
}

class EmailService {
    private async send(
        to: string,
        message: { subject: string; html: string },
        emailConfig: EmailProviderConfig,
    ): Promise<boolean> {
        const { status } = await sendEmail({ from: emailConfig.config.from, to, ...message }, emailConfig);
        return status === 'SENT';
    }

    sendOfferAccepted(to: string, data: OfferAcceptedEmailData, emailConfig: EmailProviderConfig) {
        return this.send(to, emailTemplates.offerAccepted(data, dashboardOfferUrl(data.offerId)), emailConfig);
    }

    sendOfferRejected(to: string, data: OfferRejectedEmailData, emailConfig: EmailProviderConfig) {
        return this.send(to, emailTemplates.offerRejected(data, dashboardOfferUrl(data.offerId)), emailConfig);
    }

    sendNewComment(to: string, data: CommentEmailData, emailConfig: EmailProviderConfig) {
        return this.send(to, emailTemplates.newComment(data, dashboardOfferUrl(data.offerId)), emailConfig);
    }

    sendOfferLink(to: string, data: OfferLinkEmailData, emailConfig: EmailProviderConfig) {
        return this.send(to, emailTemplates.offerLink(data), emailConfig);
    }

    sendAcceptanceConfirmation(to: string, data: AcceptanceConfirmationEmailData, emailConfig: EmailProviderConfig) {
        return this.send(to, emailTemplates.acceptanceConfirmation(data), emailConfig);
    }

    sendSignatureConfirmation(to: string, data: SignatureConfirmationEmailData, emailConfig: EmailProviderConfig) {
        return this.send(to, emailTemplates.signatureConfirmation(data), emailConfig);
    }

    sendFollowUpReminder(to: string, data: FollowUpReminderEmailData, emailConfig: EmailProviderConfig) {
        return this.send(to, emailTemplates.followUpReminder(data, `${config.frontendUrl}/dashboard/followups`), emailConfig);
    }
}

export const emailService = new EmailService();

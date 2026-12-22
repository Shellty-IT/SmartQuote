// src/services/email-composer.service.ts
import { emailComposerRepository } from '../repositories/email-composer.repository';
import { NotFoundError, ValidationError } from '../errors/domain.errors';
import { createModuleLogger } from '../lib/logger';
import { resolveAttachments } from './email/email-attachment-resolver';
import { getUserEmailConfig } from './settings.service';
import {
    sendEmail,
    buildHtmlBody,
    htmlToPlainText,
    appendLinksToBody,
} from './email/email-transport';
import type {
    SendEmailInput,
    UpdateDraftInput,
    EmailAttachment,
    CreateEmailTemplateInput,
    UpdateEmailTemplateInput,
    GetEmailLogsParams,
    EmailLogStatus,
    EmailProviderConfig,
} from '../types';

const logger = createModuleLogger('email-composer');

interface SendResult {
    id: string;
    status: EmailLogStatus;
    errorMessage?: string;
}

async function getEmailConfigOrThrow(userId: string): Promise<EmailProviderConfig> {
    const userEmailConfig = await getUserEmailConfig(userId);
    if (!userEmailConfig) {
        throw new ValidationError('Skonfiguruj sposób wysyłki e-maili w ustawieniach');
    }
    logger.debug({ userId, provider: userEmailConfig.provider }, 'Using user email config for delivery');
    return userEmailConfig;
}

async function deliver(
    userId: string,
    message: { to: string; toName?: string | null; subject: string; body: string; attachments: EmailAttachment[] },
) {
    const emailConfig = await getEmailConfigOrThrow(userId);
    const { mailAttachments, linkLines } = await resolveAttachments(message.attachments, userId);
    const body = appendLinksToBody(message.body, linkLines);

    return sendEmail(
        {
            from: emailConfig.config.from,
            to: message.toName ? `"${message.toName}" <${message.to}>` : message.to,
            subject: message.subject,
            html: buildHtmlBody(body),
            text: htmlToPlainText(body),
            attachments: mailAttachments,
        },
        emailConfig,
    );
}

class EmailComposerService {
    async sendEmail(userId: string, input: SendEmailInput): Promise<SendResult> {
        await emailComposerRepository.validateRelations(userId, input);

        const attachments = input.attachments ?? [];
        const logData = {
            userId,
            to: input.to,
            toName: input.toName,
            subject: input.subject,
            body: input.body,
            attachments,
            clientId: input.clientId,
            offerId: input.offerId,
            contractId: input.contractId,
            templateId: input.templateId,
            templateName: input.templateName,
        };

        if (input.saveAsDraft) {
            const log = await emailComposerRepository.createLog({ ...logData, status: 'DRAFT' });
            logger.info({ userId, to: input.to }, 'Email saved as draft');
            return { id: log.id, status: 'DRAFT' };
        }

        const { status, errorMessage } = await deliver(userId, { ...input, attachments });
        const log = await emailComposerRepository.createLog({ ...logData, status, errorMessage });

        return { id: log.id, status, errorMessage };
    }

    async sendDraft(userId: string, draftId: string): Promise<SendResult> {
        const draft = await emailComposerRepository.findDraftById(draftId, userId);
        if (!draft) throw new NotFoundError('Szkic');

        const { status, errorMessage } = await deliver(userId, {
            to: draft.to,
            toName: draft.toName,
            subject: draft.subject,
            body: draft.body,
            attachments: (draft.attachments as unknown as EmailAttachment[]) ?? [],
        });

        const updated = await emailComposerRepository.updateLog(draftId, {
            status,
            errorMessage,
            sentAt: status === 'SENT' ? new Date() : undefined,
        });

        logger.info({ userId, draftId, status }, 'Draft sent');
        return { id: updated.id, status, errorMessage };
    }

    async updateDraft(userId: string, draftId: string, input: UpdateDraftInput): Promise<{ id: string }> {
        const draft = await emailComposerRepository.findDraftById(draftId, userId);
        if (!draft) throw new NotFoundError('Szkic');
        await emailComposerRepository.validateRelations(userId, input);

        const updated = await emailComposerRepository.updateLog(draftId, {
            to: input.to,
            toName: input.toName,
            subject: input.subject,
            body: input.body,
            clientId: input.clientId,
            offerId: input.offerId,
            contractId: input.contractId,
            templateId: input.templateId,
            templateName: input.templateName,
            attachments: input.attachments,
        });

        return { id: updated.id };
    }

    async deleteEmailLog(userId: string, logId: string): Promise<void> {
        const log = await emailComposerRepository.findLogById(logId, userId);
        if (!log) throw new NotFoundError('Wiadomość');
        await emailComposerRepository.deleteLog(logId);
    }

    async getEmailLogs(params: GetEmailLogsParams) {
        const result = await emailComposerRepository.findLogs(params);
        return {
            items: result.items,
            meta: {
                page: result.page,
                limit: result.limit,
                total: result.total,
                totalPages: Math.ceil(result.total / result.limit),
            },
        };
    }

    async getEmailLogById(userId: string, logId: string) {
        const log = await emailComposerRepository.findLogById(logId, userId);
        if (!log) throw new NotFoundError('Wiadomość');
        return log;
    }

    async createTemplate(userId: string, input: CreateEmailTemplateInput) {
        return emailComposerRepository.createTemplate(userId, input);
    }

    async updateTemplate(userId: string, templateId: string, input: UpdateEmailTemplateInput) {
        const template = await emailComposerRepository.findTemplateById(templateId, userId);
        if (!template) throw new NotFoundError('Szablon');
        if (template.isBuiltIn) throw new ValidationError('Nie można edytować wbudowanego szablonu');
        return emailComposerRepository.updateTemplate(templateId, input);
    }

    async deleteTemplate(userId: string, templateId: string): Promise<void> {
        const template = await emailComposerRepository.findTemplateById(templateId, userId);
        if (!template) throw new NotFoundError('Szablon');
        if (template.isBuiltIn) throw new ValidationError('Nie można usunąć wbudowanego szablonu');
        await emailComposerRepository.deleteTemplate(templateId);
    }

    async getTemplates(userId: string) {
        return emailComposerRepository.findTemplates(userId);
    }

    async getTemplateById(userId: string, templateId: string) {
        const template = await emailComposerRepository.findTemplateById(templateId, userId);
        if (!template) throw new NotFoundError('Szablon');
        return template;
    }
}

export const emailComposerService = new EmailComposerService();

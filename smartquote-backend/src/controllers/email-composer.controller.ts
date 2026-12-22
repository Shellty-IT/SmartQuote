// src/controllers/email-composer.controller.ts
import { NextFunction, Response } from 'express';
import { emailComposerService } from '../services/email-composer.service';
import { successResponse } from '../utils/apiResponse';
import { parseQueryInt } from '../utils/queryParsers';
import type { AuthenticatedRequest, EmailLogStatus } from '../types';

export const emailComposerController = {
    async sendEmail(req: AuthenticatedRequest, res: Response, next: NextFunction) {
        try {
            const result = await emailComposerService.sendEmail(req.user!.id, req.body);

            if (result.status === 'FAILED') {
                return successResponse(res, {
                    id: result.id,
                    status: result.status,
                    warning: 'Wiadomość nie została wysłana - sprawdź konfigurację SMTP',
                    errorDetail: result.errorMessage,
                });
            }

            return successResponse(res, result, 201);
        } catch (err) {
            next(err);
        }
    },

    async sendDraft(req: AuthenticatedRequest, res: Response, next: NextFunction) {
        try {
            const result = await emailComposerService.sendDraft(req.user!.id, req.params.id);
            return successResponse(res, result);
        } catch (err) {
            next(err);
        }
    },

    async updateDraft(req: AuthenticatedRequest, res: Response, next: NextFunction) {
        try {
            const result = await emailComposerService.updateDraft(req.user!.id, req.params.id, req.body);
            return successResponse(res, result);
        } catch (err) {
            next(err);
        }
    },

    async deleteEmailLog(req: AuthenticatedRequest, res: Response, next: NextFunction) {
        try {
            await emailComposerService.deleteEmailLog(req.user!.id, req.params.id);
            return successResponse(res, { deleted: true });
        } catch (err) {
            next(err);
        }
    },

    async getEmailLogs(req: AuthenticatedRequest, res: Response, next: NextFunction) {
        try {
            const { page, limit, status, clientId, offerId, contractId, search } =
                req.query as Record<string, string | undefined>;

            const result = await emailComposerService.getEmailLogs({
                userId: req.user!.id,
                page: parseQueryInt(page, 1),
                limit: parseQueryInt(limit, 20, 50),
                status: status as EmailLogStatus | undefined,
                clientId,
                offerId,
                contractId,
                search,
            });

            return successResponse(res, result.items, 200, result.meta);
        } catch (err) {
            next(err);
        }
    },

    async getEmailLogById(req: AuthenticatedRequest, res: Response, next: NextFunction) {
        try {
            const log = await emailComposerService.getEmailLogById(req.user!.id, req.params.id);
            return successResponse(res, log);
        } catch (err) {
            next(err);
        }
    },

    async getTemplates(req: AuthenticatedRequest, res: Response, next: NextFunction) {
        try {
            const templates = await emailComposerService.getTemplates(req.user!.id);
            return successResponse(res, templates);
        } catch (err) {
            next(err);
        }
    },

    async getTemplateById(req: AuthenticatedRequest, res: Response, next: NextFunction) {
        try {
            const template = await emailComposerService.getTemplateById(req.user!.id, req.params.id);
            return successResponse(res, template);
        } catch (err) {
            next(err);
        }
    },

    async createTemplate(req: AuthenticatedRequest, res: Response, next: NextFunction) {
        try {
            const template = await emailComposerService.createTemplate(req.user!.id, req.body);
            return successResponse(res, template, 201);
        } catch (err) {
            next(err);
        }
    },

    async updateTemplate(req: AuthenticatedRequest, res: Response, next: NextFunction) {
        try {
            const template = await emailComposerService.updateTemplate(req.user!.id, req.params.id, req.body);
            return successResponse(res, template);
        } catch (err) {
            next(err);
        }
    },

    async deleteTemplate(req: AuthenticatedRequest, res: Response, next: NextFunction) {
        try {
            await emailComposerService.deleteTemplate(req.user!.id, req.params.id);
            return successResponse(res, { deleted: true });
        } catch (err) {
            next(err);
        }
    },
};

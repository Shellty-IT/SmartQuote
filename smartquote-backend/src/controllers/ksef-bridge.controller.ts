// src/controllers/ksef-bridge.controller.ts

import { NextFunction, Request, Response } from 'express';
import { AuthenticatedRequest } from '../types';
import { ksefBridgeService, verifyWebhookHmac } from '../services/ksef-bridge.service';
import { ksefSendSchema, ksefWebhookSchema } from '../validators/ksef-bridge.validator';
import { successResponse, errorResponse } from '../utils/apiResponse';
import { config } from '../config';
import { createModuleLogger } from '../lib/logger';

const log = createModuleLogger('ksef-bridge-ctrl');

export class KsefBridgeController {
    async getPreview(req: AuthenticatedRequest, res: Response, next: NextFunction) {
        try {
            const data = await ksefBridgeService.getPreviewData(req.params.offerId, req.user!.id);
            return successResponse(res, data);
        } catch (err) {
            next(err);
        }
    }

    async availability(req: AuthenticatedRequest, res: Response, next: NextFunction) {
        try {
            const forceRefresh = req.query.refresh === '1' || req.query.refresh === 'true';
            const result = await ksefBridgeService.checkAvailability(req.user!.id, forceRefresh);
            return successResponse(res, result);
        } catch (err) {
            next(err);
        }
    }

    async send(req: AuthenticatedRequest, res: Response, next: NextFunction) {
        try {
            const parsed = ksefSendSchema.safeParse({ body: req.body, query: req.query, params: req.params });
            if (!parsed.success) {
                const firstError = parsed.error.issues[0];
                return errorResponse(res, 'VALIDATION_ERROR', firstError.message, 400);
            }

            const { offerId, issueDate, dueDate } = parsed.data.body;
            const result = await ksefBridgeService.sendToKsefMaster(offerId, req.user!.id, issueDate, dueDate);
            return successResponse(res, result);
        } catch (err) {
            next(err);
        }
    }

    async webhook(req: Request, res: Response, next: NextFunction) {
        try {
            const apiKey = req.headers['x-api-key'] as string;
            const expectedKey = config.ksef.masterApiKey;

            if (!expectedKey || apiKey !== expectedKey) {
                return errorResponse(res, 'UNAUTHORIZED', 'Invalid API key', 401);
            }

            // Fix #4 – HMAC verification: prevents spoofed callbacks and replay attacks.
            // KSeF Master must include X-Timestamp and X-Signature headers.
            // Existing deployments without HMAC headers are rejected after this change.
            const timestamp = req.headers['x-timestamp'] as string | undefined;
            const signature = req.headers['x-signature'] as string | undefined;

            if (!timestamp || !signature) {
                log.warn({ ip: req.ip }, 'Webhook missing HMAC headers');
                return errorResponse(res, 'UNAUTHORIZED', 'Missing HMAC signature headers', 401);
            }

            // Body must be parsed before schema validation to extract fields for HMAC.
            const bodyForHmac = req.body as { smartQuoteId?: string; action?: string };
            if (!bodyForHmac.smartQuoteId || !bodyForHmac.action) {
                return errorResponse(res, 'VALIDATION_ERROR', 'Missing required fields', 400);
            }

            if (!verifyWebhookHmac(expectedKey, timestamp, bodyForHmac.smartQuoteId, bodyForHmac.action, signature)) {
                log.warn({ ip: req.ip, smartQuoteId: bodyForHmac.smartQuoteId }, 'Webhook HMAC verification failed');
                return errorResponse(res, 'UNAUTHORIZED', 'Invalid HMAC signature', 401);
            }

            const parsed = ksefWebhookSchema.safeParse({ body: req.body, query: req.query, params: req.params });
            if (!parsed.success) {
                const firstError = parsed.error.issues[0];
                return errorResponse(res, 'VALIDATION_ERROR', firstError.message, 400);
            }

            const { smartQuoteId, action, externalId } = parsed.data.body;
            const result = await ksefBridgeService.handleWebhook(smartQuoteId, action, externalId);
            return successResponse(res, result);
        } catch (err) {
            next(err);
        }
    }
}

export const ksefBridgeController = new KsefBridgeController();
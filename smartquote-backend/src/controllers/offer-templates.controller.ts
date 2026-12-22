// src/controllers/offer-templates.controller.ts

import { NextFunction, Response } from 'express';
import { AuthenticatedRequest } from '../types';
import { offerTemplatesService } from '../services/offer-templates.service';
import { successResponse, errorResponse, paginatedResponse } from '../utils/apiResponse';
import { createOfferTemplateSchema, updateOfferTemplateSchema, getOfferTemplatesSchema } from '../validators/offer-templates.validator';

export class OfferTemplatesController {
    async create(req: AuthenticatedRequest, res: Response, next: NextFunction) {
        try {
            const parsed = createOfferTemplateSchema.safeParse({ body: req.body, query: req.query, params: req.params });
            if (!parsed.success) {
                return errorResponse(res, 'VALIDATION_ERROR', parsed.error.issues[0].message, 400);
            }

            const template = await offerTemplatesService.create(req.user!.id, parsed.data.body);
            return successResponse(res, template, 201);
        } catch (err) {
            next(err);
        }
    }

    async findById(req: AuthenticatedRequest, res: Response, next: NextFunction) {
        try {
            const template = await offerTemplatesService.findById(req.params.id, req.user!.id);
            if (!template) {
                return errorResponse(res, 'NOT_FOUND', 'Szablon nie znaleziony', 404);
            }
            return successResponse(res, template);
        } catch (err) {
            next(err);
        }
    }

    async findAll(req: AuthenticatedRequest, res: Response, next: NextFunction) {
        try {
            const parsed = getOfferTemplatesSchema.safeParse({ body: req.body, query: req.query, params: req.params });
            if (!parsed.success) {
                return errorResponse(res, 'VALIDATION_ERROR', parsed.error.issues[0].message, 400);
            }

            const { templates, total, page, limit } = await offerTemplatesService.findAll(
                req.user!.id,
                parsed.data.query
            );
            return paginatedResponse(res, templates, total, page, limit);
        } catch (err) {
            next(err);
        }
    }

    async getCategories(req: AuthenticatedRequest, res: Response, next: NextFunction) {
        try {
            const categories = await offerTemplatesService.getCategories(req.user!.id);
            return successResponse(res, categories);
        } catch (err) {
            next(err);
        }
    }

    async update(req: AuthenticatedRequest, res: Response, next: NextFunction) {
        try {
            const parsed = updateOfferTemplateSchema.safeParse({ body: req.body, query: req.query, params: req.params });
            if (!parsed.success) {
                return errorResponse(res, 'VALIDATION_ERROR', parsed.error.issues[0].message, 400);
            }

            const template = await offerTemplatesService.update(req.params.id, req.user!.id, parsed.data.body);
            if (!template) {
                return errorResponse(res, 'NOT_FOUND', 'Szablon nie znaleziony', 404);
            }
            return successResponse(res, template);
        } catch (err) {
            next(err);
        }
    }

    async delete(req: AuthenticatedRequest, res: Response, next: NextFunction) {
        try {
            const template = await offerTemplatesService.delete(req.params.id, req.user!.id);
            if (!template) {
                return errorResponse(res, 'NOT_FOUND', 'Szablon nie znaleziony', 404);
            }
            return successResponse(res, { message: 'Szablon usunięty' });
        } catch (err) {
            next(err);
        }
    }
}

export const offerTemplatesController = new OfferTemplatesController();
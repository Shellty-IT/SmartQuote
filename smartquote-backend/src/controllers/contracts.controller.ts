// src/controllers/contracts.controller.ts
import { Request, Response, NextFunction } from 'express';
import { contractsService } from '../services/contracts.service';
import { successResponse, paginatedResponse, pdfResponse } from '../utils/apiResponse';
import { ContractStatus } from '@prisma/client';
import { parseQueryInt } from '../utils/queryParsers';

export class ContractsController {
    async getContracts(req: Request, res: Response, next: NextFunction) {
        try {
            const userId = req.user!.id;
            const { page, limit, status, clientId, search } = req.query;

            const result = await contractsService.getContracts({
                userId,
                page: parseQueryInt(page as string | undefined, 1),
                limit: parseQueryInt(limit as string | undefined, 10, 100),
                status: status as ContractStatus | undefined,
                clientId: clientId as string | undefined,
                search: search as string | undefined,
            });

            return paginatedResponse(
                res,
                result.data,
                result.pagination.total,
                result.pagination.page,
                result.pagination.limit,
            );
        } catch (err) {
            next(err);
        }
    }

    async getContractsStats(req: Request, res: Response, next: NextFunction) {
        try {
            const stats = await contractsService.getContractsStats(req.user!.id);
            return successResponse(res, stats);
        } catch (err) {
            next(err);
        }
    }

    async getContractById(req: Request, res: Response, next: NextFunction) {
        try {
            const contract = await contractsService.getContractById(req.params.id, req.user!.id);
            return successResponse(res, contract);
        } catch (err) {
            next(err);
        }
    }

    async generateContractPDF(req: Request, res: Response, next: NextFunction) {
        try {
            const { buffer, filename } = await contractsService.generatePDF(req.params.id, req.user!.id);
            return pdfResponse(res, buffer, filename);
        } catch (err) {
            next(err);
        }
    }

    async createContract(req: Request, res: Response, next: NextFunction) {
        try {
            const contract = await contractsService.createContract(req.user!.id, req.body);
            return successResponse(res, contract, 201);
        } catch (err) {
            next(err);
        }
    }

    async createContractFromOffer(req: Request, res: Response, next: NextFunction) {
        try {
            const contract = await contractsService.createContractFromOffer(
                req.params.offerId,
                req.user!.id,
            );
            return successResponse(res, contract, 201);
        } catch (err) {
            next(err);
        }
    }

    async updateContract(req: Request, res: Response, next: NextFunction) {
        try {
            const contract = await contractsService.updateContract(
                req.params.id,
                req.user!.id,
                req.body,
            );
            return successResponse(res, contract);
        } catch (err) {
            next(err);
        }
    }

    async updateContractStatus(req: Request, res: Response, next: NextFunction) {
        try {
            const { id } = req.params;
            const { status } = req.body as { status: ContractStatus };

            const contract = await contractsService.updateContractStatus(id, req.user!.id, status);
            return successResponse(res, contract);
        } catch (err) {
            next(err);
        }
    }

    async publishContract(req: Request, res: Response, next: NextFunction) {
        try {
            const result = await contractsService.publishContract(req.params.id, req.user!.id);
            return successResponse(res, result);
        } catch (err) {
            next(err);
        }
    }

    async unpublishContract(req: Request, res: Response, next: NextFunction) {
        try {
            const result = await contractsService.unpublishContract(req.params.id, req.user!.id);
            return successResponse(res, result);
        } catch (err) {
            next(err);
        }
    }

    async deleteContract(req: Request, res: Response, next: NextFunction) {
        try {
            await contractsService.deleteContract(req.params.id, req.user!.id);
            return successResponse(res, { message: 'Umowa została usunięta' });
        } catch (err) {
            next(err);
        }
    }
}

export const contractsController = new ContractsController();

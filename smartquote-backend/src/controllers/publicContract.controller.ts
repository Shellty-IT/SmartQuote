// src/controllers/publicContract.controller.ts
import { NextFunction, Request, Response } from 'express';
import { publicContractService } from '../services/publicContract.service';
import { pdfResponse, successResponse } from '../utils/apiResponse';
import { getClientIp } from '../utils/clientIp';

class PublicContractController {
    async getContract(req: Request<{ token: string }>, res: Response, next: NextFunction) {
        try {
            const contract = await publicContractService.getContractByToken(req.params.token);
            return successResponse(res, { contract });
        } catch (err) {
            next(err);
        }
    }

    async downloadPdf(req: Request<{ token: string }>, res: Response, next: NextFunction) {
        try {
            const { buffer, filename } = await publicContractService.generatePDF(req.params.token);
            return pdfResponse(res, buffer, filename);
        } catch (err) {
            next(err);
        }
    }

    async signContract(req: Request<{ token: string }>, res: Response, next: NextFunction) {
        try {
            const { signerName, signerEmail, signatureImage } = req.body;

            const result = await publicContractService.signContract(req.params.token, {
                signerName,
                signerEmail,
                signatureImage,
                ipAddress: getClientIp(req),
                userAgent: req.headers['user-agent'] || 'unknown',
            });

            return successResponse(res, result);
        } catch (err) {
            next(err);
        }
    }
}

export const publicContractController = new PublicContractController();

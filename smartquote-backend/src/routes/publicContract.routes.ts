// smartquote_backend/src/routes/publicContract.routes.ts
import { Router } from 'express';
import { publicContractController } from '../controllers/publicContract.controller';
import { validate } from '../middleware/validate';
import { requireJson } from '../middleware/requireJson';
import { createRateLimiter } from '../middleware/rateLimiter';
import { publicContractTokenSchema, signPublicContractSchema } from '../validators/publicContract.validator';

const router = Router();

router.use(createRateLimiter(100));

router.get('/:token', validate(publicContractTokenSchema), publicContractController.getContract);
router.get('/:token/pdf', validate(publicContractTokenSchema), publicContractController.downloadPdf);
router.post('/:token/sign', requireJson, validate(signPublicContractSchema), publicContractController.signContract);

export default router;

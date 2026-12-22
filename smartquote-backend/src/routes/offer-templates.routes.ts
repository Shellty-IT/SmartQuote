// src/routes/offer-templates.routes.ts

import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import { offerTemplatesController } from '../controllers/offer-templates.controller';

const router = Router();

router.use(authenticate);

router.get('/categories', offerTemplatesController.getCategories);
router.get('/', offerTemplatesController.findAll);
router.get('/:id', offerTemplatesController.findById);
router.post('/', offerTemplatesController.create);
router.put('/:id', offerTemplatesController.update);
router.delete('/:id', offerTemplatesController.delete);

export default router;
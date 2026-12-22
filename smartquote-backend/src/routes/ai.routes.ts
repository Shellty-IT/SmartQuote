// src/routes/ai.routes.ts
import { Router, Request } from 'express';
import { authenticate } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { createRateLimiter } from '../middleware/rateLimiter';
import { aiController } from '../controllers/ai.controller';
import type { AuthenticatedRequest } from '../types';
import {
    chatSchema,
    generateOfferSchema,
    generateEmailSchema,
    analyzeClientSchema,
    priceInsightSchema,
    offerIdParamSchema,
    latestInsightsSchema,
    insightsListSchema,
    generateSectionSchema,
    offerFillSchema,
    priceCheckSchema,
    priceSuggestionSchema,
} from '../validators/ai.validator';

const router = Router();

router.use(authenticate);

// Per-user AI rate limiter — placed after authenticate so req.user is always verified.
router.use(createRateLimiter(30, 'Zbyt wiele żądań AI. Spróbuj ponownie za 15 minut.', {
    validate: { keyGeneratorIpFallback: false },
    keyGenerator: (req: Request) => `ai:user:${(req as AuthenticatedRequest).user!.id}`,
}));

router.post('/chat', validate(chatSchema), aiController.chat.bind(aiController));
router.post('/generate-offer', validate(generateOfferSchema), aiController.generateOffer.bind(aiController));
router.post('/generate-email', validate(generateEmailSchema), aiController.generateEmail.bind(aiController));
router.post('/price-insight', validate(priceInsightSchema), aiController.priceInsight.bind(aiController));
router.post('/generate-section', validate(generateSectionSchema), aiController.generateSection.bind(aiController));
router.post('/offer-fill', validate(offerFillSchema), aiController.offerFill.bind(aiController));
router.post('/price-check', validate(priceCheckSchema), aiController.priceCheck.bind(aiController));
router.post('/price-suggestion', validate(priceSuggestionSchema), aiController.priceSuggestion.bind(aiController));

router.get('/analyze-client/:clientId', validate(analyzeClientSchema), aiController.analyzeClient.bind(aiController));
router.get('/alerts', aiController.getAlerts.bind(aiController));
router.get('/suggestions', aiController.getSuggestions.bind(aiController));
router.get('/context', aiController.getSuggestions.bind(aiController));
router.get('/observer/:offerId', validate(offerIdParamSchema), aiController.observerInsight.bind(aiController));
router.get('/closing-strategy/:offerId', validate(offerIdParamSchema), aiController.closingStrategy.bind(aiController));
router.get('/latest-insights', validate(latestInsightsSchema), aiController.latestInsights.bind(aiController));
router.get('/insights', validate(insightsListSchema), aiController.insightsList.bind(aiController));

router.delete('/history', aiController.clearHistory.bind(aiController));

export default router;
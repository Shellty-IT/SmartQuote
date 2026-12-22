import rateLimit, { Options } from 'express-rate-limit';

const WINDOW_MS = 15 * 60 * 1000;

export function createRateLimiter(
    max: number,
    message = 'Zbyt wiele żądań. Spróbuj ponownie za 15 minut.',
    options: Partial<Options> = {},
) {
    return rateLimit({
        windowMs: WINDOW_MS,
        max,
        standardHeaders: true,
        legacyHeaders: false,
        message: {
            success: false,
            error: { code: 'RATE_LIMIT_EXCEEDED', message },
        },
        ...options,
    });
}

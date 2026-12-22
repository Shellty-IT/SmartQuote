import { Request } from 'express';

export function getClientIp(req: Request): string {
    const forwardedFor = req.headers['x-forwarded-for'];
    const forwarded = Array.isArray(forwardedFor) ? forwardedFor[0] : forwardedFor;
    return forwarded?.split(',')[0]?.trim() || req.socket.remoteAddress || 'unknown';
}

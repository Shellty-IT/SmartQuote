jest.mock('../lib/prisma', () => ({
    __esModule: true,
    default: { user: { findUnique: jest.fn(), update: jest.fn() } },
}));
jest.mock('../config', () => ({ config: { saltRounds: 4 } }));
jest.mock('../lib/auth-cache', () => ({ authCache: { invalidate: jest.fn() } }));
jest.mock('../services/ksef-bridge.service', () => ({ ksefBridgeService: { invalidateAvailability: jest.fn() } }));

import bcrypt from 'bcryptjs';
import prisma from '../lib/prisma';
import { changePassword } from '../services/settings/profile.service';

const db = prisma as unknown as { user: { findUnique: jest.Mock; update: jest.Mock } };

beforeEach(() => jest.resetAllMocks());

describe('changePassword', () => {
    it('responds with a validation error for a wrong current password', async () => {
        db.user.findUnique.mockResolvedValue({ password: await bcrypt.hash('current', 4) });

        await expect(changePassword('user-1', 'wrong', 'new-password'))
            .rejects.toMatchObject({ statusCode: 400, message: 'Nieprawidłowe obecne hasło' });
        expect(db.user.update).not.toHaveBeenCalled();
    });

    it('responds with 404 when the user no longer exists', async () => {
        db.user.findUnique.mockResolvedValue(null);

        await expect(changePassword('user-1', 'current', 'new-password')).rejects.toMatchObject({ statusCode: 404 });
    });
});

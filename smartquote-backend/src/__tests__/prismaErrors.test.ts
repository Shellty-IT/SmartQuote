import { retryOnUniqueViolation } from '../utils/prismaErrors';

const uniqueViolation = { code: 'P2002' };

describe('retryOnUniqueViolation', () => {
    it('retries after a unique constraint conflict', async () => {
        const operation = jest.fn().mockRejectedValueOnce(uniqueViolation).mockResolvedValue('created');

        await expect(retryOnUniqueViolation(operation)).resolves.toBe('created');
        expect(operation).toHaveBeenCalledTimes(2);
    });

    it('does not retry other errors', async () => {
        const operation = jest.fn().mockRejectedValue(new Error('connection lost'));

        await expect(retryOnUniqueViolation(operation)).rejects.toThrow('connection lost');
        expect(operation).toHaveBeenCalledTimes(1);
    });

    it('gives up with the original error after the last attempt', async () => {
        const operation = jest.fn().mockRejectedValue(uniqueViolation);

        await expect(retryOnUniqueViolation(operation, 3)).rejects.toBe(uniqueViolation);
        expect(operation).toHaveBeenCalledTimes(3);
    });
});

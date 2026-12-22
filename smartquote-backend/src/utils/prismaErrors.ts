export function hasPrismaCode(error: unknown, code: string): boolean {
    return (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        (error as { code?: unknown }).code === code
    );
}

export async function retryOnUniqueViolation<T>(operation: () => Promise<T>, maxAttempts = 5): Promise<T> {
    for (let attempt = 1; ; attempt++) {
        try {
            return await operation();
        } catch (error: unknown) {
            if (attempt >= maxAttempts || !hasPrismaCode(error, 'P2002')) throw error;
        }
    }
}

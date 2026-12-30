/**
 * Generates a unique identifier.
 * Uses crypto.randomUUID() when available, otherwise falls back to a pseudo-random string.
 */
export const generateId = (): string => {
    try {
        return crypto.randomUUID();
    } catch {
        return Math.random().toString(36).substring(2, 11);
    }
};

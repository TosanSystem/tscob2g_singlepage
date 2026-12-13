import "server-only";

type AttemptBucket = {
    count: number;
    expiresAt: number;
};

const MAX_ATTEMPTS = 10;
const WINDOW_MS = 15 * 60 * 1000; // 15 minutes

const globalForRateLimit = globalThis as unknown as {
    loginAttempts: Map<string, AttemptBucket> | undefined;
};

const attemptsMap =
    globalForRateLimit.loginAttempts ?? new Map<string, AttemptBucket>();

if (process.env.NODE_ENV !== "production") {
    globalForRateLimit.loginAttempts = attemptsMap;
}

export function checkLoginRateLimit(key: string): {
    allowed: boolean;
    retryAfterSeconds: number;
} {
    const now = Date.now();
    const bucket = attemptsMap.get(key);

    if (!bucket || bucket.expiresAt <= now) {
        if (bucket) attemptsMap.delete(key);
        return { allowed: true, retryAfterSeconds: 0 };
    }

    if (bucket.count >= MAX_ATTEMPTS) {
        return {
            allowed: false,
            retryAfterSeconds: Math.max(
                1,
                Math.ceil((bucket.expiresAt - now) / 1000),
            ),
        };
    }

    return { allowed: true, retryAfterSeconds: 0 };
}

export function recordFailedLogin(key: string) {
    const now = Date.now();
    const bucket = attemptsMap.get(key);

    if (!bucket || bucket.expiresAt <= now) {
        attemptsMap.set(key, {
            count: 1,
            expiresAt: now + WINDOW_MS,
        });
        return;
    }

    bucket.count += 1;
}

export function clearLoginAttempts(key: string) {
    attemptsMap.delete(key);
}

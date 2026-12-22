import "server-only";

type AttemptBucket = {
    count: number;
    expiresAt: number;
};

const MAX_MAP_KEYS = 5000;

const LOGIN_IP_USER_MAX_ATTEMPTS = 10;
const LOGIN_USERNAME_MAX_ATTEMPTS = 20;
const LOGIN_WINDOW_MS = 15 * 60 * 1000; // 15 minutes

const SUBMIT_IP_MAX_ATTEMPTS = 5;
const SUBMIT_IP_WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const SUBMIT_PHONE_MAX_ATTEMPTS = 2;
const SUBMIT_PHONE_WINDOW_MS = 5 * 60 * 1000; // 5 minutes

const globalForRateLimit = globalThis as unknown as {
    loginAttempts: Map<string, AttemptBucket> | undefined;
    loginUsernameAttempts: Map<string, AttemptBucket> | undefined;
    submitIpAttempts: Map<string, AttemptBucket> | undefined;
    submitPhoneAttempts: Map<string, AttemptBucket> | undefined;
};

const attemptsMap =
    globalForRateLimit.loginAttempts ?? new Map<string, AttemptBucket>();
const usernameAttemptsMap =
    globalForRateLimit.loginUsernameAttempts ??
    new Map<string, AttemptBucket>();
const submitIpMap =
    globalForRateLimit.submitIpAttempts ?? new Map<string, AttemptBucket>();
const submitPhoneMap =
    globalForRateLimit.submitPhoneAttempts ?? new Map<string, AttemptBucket>();

globalForRateLimit.loginAttempts = attemptsMap;
globalForRateLimit.loginUsernameAttempts = usernameAttemptsMap;
globalForRateLimit.submitIpAttempts = submitIpMap;
globalForRateLimit.submitPhoneAttempts = submitPhoneMap;

function pruneBuckets(map: Map<string, AttemptBucket>, now: number) {
    if (map.size < MAX_MAP_KEYS) return;

    for (const [key, bucket] of map) {
        if (bucket.expiresAt <= now) {
            map.delete(key);
        }
    }

    if (map.size >= MAX_MAP_KEYS) {
        const overflow = map.size - Math.floor(MAX_MAP_KEYS * 0.8);
        let removed = 0;
        for (const key of map.keys()) {
            map.delete(key);
            removed += 1;
            if (removed >= overflow) break;
        }
    }
}

function isBucketAllowed(
    map: Map<string, AttemptBucket>,
    key: string,
    maxAttempts: number,
    now: number,
): { allowed: boolean; retryAfterSeconds: number } {
    const bucket = map.get(key);

    if (!bucket || bucket.expiresAt <= now) {
        if (bucket) map.delete(key);
        return { allowed: true, retryAfterSeconds: 0 };
    }

    if (bucket.count >= maxAttempts) {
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

function incrementBucket(
    map: Map<string, AttemptBucket>,
    key: string,
    windowMs: number,
    now: number,
) {
    const bucket = map.get(key);

    if (!bucket || bucket.expiresAt <= now) {
        pruneBuckets(map, now);
        map.set(key, {
            count: 1,
            expiresAt: now + windowMs,
        });
        return;
    }

    bucket.count += 1;
}

function normalizePhoneKey(phone: string): string {
    return phone.replace(/[^\d+]/g, "").slice(-10) || phone.trim();
}

export function getTrustedClientIp(request?: Request): string {
    if (!request) return "unknown";

    // Prefer x-real-ip set directly by Nginx ($remote_addr) to resist XFF spoofing
    const realIp = request.headers.get("x-real-ip")?.trim();
    if (realIp) return realIp.slice(0, 64);

    const forwardedFor = request.headers.get("x-forwarded-for");
    if (forwardedFor) {
        const parts = forwardedFor
            .split(",")
            .map((part) => part.trim())
            .filter(Boolean);
        // Use the rightmost entry appended by our reverse proxy when multiple exist
        const lastIp = parts[parts.length - 1];
        if (lastIp) return lastIp.slice(0, 64);
    }

    return "unknown";
}

export function checkLoginRateLimit(
    key: string,
    username?: string,
): {
    allowed: boolean;
    retryAfterSeconds: number;
} {
    const now = Date.now();
    const pairStatus = isBucketAllowed(
        attemptsMap,
        key,
        LOGIN_IP_USER_MAX_ATTEMPTS,
        now,
    );
    if (!pairStatus.allowed) return pairStatus;

    if (username) {
        const userStatus = isBucketAllowed(
            usernameAttemptsMap,
            username.toLowerCase(),
            LOGIN_USERNAME_MAX_ATTEMPTS,
            now,
        );
        if (!userStatus.allowed) return userStatus;
    }

    return { allowed: true, retryAfterSeconds: 0 };
}

export function recordFailedLogin(key: string, username?: string) {
    const now = Date.now();
    incrementBucket(attemptsMap, key, LOGIN_WINDOW_MS, now);
    if (username) {
        incrementBucket(
            usernameAttemptsMap,
            username.toLowerCase(),
            LOGIN_WINDOW_MS,
            now,
        );
    }
}

export function clearLoginAttempts(key: string, username?: string) {
    attemptsMap.delete(key);
    if (username) {
        usernameAttemptsMap.delete(username.toLowerCase());
    }
}

export function checkSubmissionRateLimit(
    ip: string,
    phone: string,
): {
    allowed: boolean;
    retryAfterSeconds: number;
    reason?: "ip" | "phone";
} {
    const now = Date.now();
    const normalizedPhone = normalizePhoneKey(phone);

    const ipStatus = isBucketAllowed(
        submitIpMap,
        ip,
        SUBMIT_IP_MAX_ATTEMPTS,
        now,
    );
    if (!ipStatus.allowed) {
        return { ...ipStatus, reason: "ip" };
    }

    const phoneStatus = isBucketAllowed(
        submitPhoneMap,
        normalizedPhone,
        SUBMIT_PHONE_MAX_ATTEMPTS,
        now,
    );
    if (!phoneStatus.allowed) {
        return { ...phoneStatus, reason: "phone" };
    }

    incrementBucket(submitIpMap, ip, SUBMIT_IP_WINDOW_MS, now);
    incrementBucket(submitPhoneMap, normalizedPhone, SUBMIT_PHONE_WINDOW_MS, now);

    return { allowed: true, retryAfterSeconds: 0 };
}

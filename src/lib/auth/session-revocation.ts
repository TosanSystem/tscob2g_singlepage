import "server-only";

const globalForRevocation = globalThis as unknown as {
    revokedUserSessions: Map<number, number> | undefined;
};

const revokedBeforeMap =
    globalForRevocation.revokedUserSessions ?? new Map<number, number>();

globalForRevocation.revokedUserSessions = revokedBeforeMap;

/**
 * Revoke all currently issued JWT sessions for a user.
 * Any token whose `iat` (issuedAt seconds) is strictly before the recorded
 * revocation timestamp will be rejected by `getAuthenticatedActor()`.
 */
export function revokeUserSessions(userId: number): void {
    revokedBeforeMap.set(userId, Date.now());
}

export function isSessionRevoked(
    userId: number,
    issuedAtSeconds?: number,
): boolean {
    const revokedBeforeMs = revokedBeforeMap.get(userId);
    if (!revokedBeforeMs) return false;

    if (typeof issuedAtSeconds !== "number") return true;

    // JWT iat has 1-second resolution; treat tokens issued before or within the revocation second as revoked
    return issuedAtSeconds * 1000 <= revokedBeforeMs;
}

import "server-only";

import bcrypt from "bcryptjs";

const BCRYPT_SALT_ROUNDS = 12;

// Valid bcrypt hash used for constant-time comparison when a username is not found.
export const DUMMY_PASSWORD_HASH =
    "$2b$12$dDZDfH6qF6PXlf5Rv3tIuOZVuKhhhJeYMjDVEP8CNSHkko6YZcWN.";

export function hashPassword(plainPassword: string): Promise<string> {
    return bcrypt.hash(plainPassword, BCRYPT_SALT_ROUNDS);
}

export function verifyPassword(
    plainPassword: string,
    passwordHash: string,
): Promise<boolean> {
    if (!passwordHash || !passwordHash.startsWith("$2")) {
        return bcrypt.compare(plainPassword, DUMMY_PASSWORD_HASH).then(() => false);
    }

    return bcrypt.compare(plainPassword, passwordHash);
}

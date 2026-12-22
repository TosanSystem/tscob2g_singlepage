import "server-only";

import { SignJWT, jwtVerify } from "jose";

import {
    normalizeUserRole,
    type SessionUser,
} from "@/features/auth/types";

export const SESSION_COOKIE_NAME = "tsco_session";
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 8; // 8 hours

const JWT_ISSUER = "tscob2g";
const JWT_AUDIENCE = "tscob2g-app";

function getJwtSecretKey(): Uint8Array {
    const secret = process.env.JWT_SECRET;
    if (!secret || secret.length < 32) {
        throw new Error(
            "JWT_SECRET environment variable must be set and at least 32 characters long.",
        );
    }
    return new TextEncoder().encode(secret);
}

export async function signSessionToken(user: SessionUser): Promise<string> {
    return new SignJWT({
        username: user.username,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role,
    })
        .setProtectedHeader({ alg: "HS256" })
        .setSubject(String(user.id))
        .setIssuedAt()
        .setIssuer(JWT_ISSUER)
        .setAudience(JWT_AUDIENCE)
        .setExpirationTime(`${SESSION_MAX_AGE_SECONDS}s`)
        .sign(getJwtSecretKey());
}

export async function verifySessionToken(
    token: string,
): Promise<SessionUser | null> {
    try {
        const { payload } = await jwtVerify(token, getJwtSecretKey(), {
            algorithms: ["HS256"],
            issuer: JWT_ISSUER,
            audience: JWT_AUDIENCE,
        });

        const id = Number(payload.sub);
        const role =
            typeof payload.role === "string"
                ? normalizeUserRole(payload.role)
                : null;

        if (
            !Number.isSafeInteger(id) ||
            id <= 0 ||
            typeof payload.username !== "string" ||
            typeof payload.firstName !== "string" ||
            typeof payload.lastName !== "string" ||
            !role
        ) {
            return null;
        }

        return {
            id,
            username: payload.username,
            firstName: payload.firstName,
            lastName: payload.lastName,
            role,
            issuedAt:
                typeof payload.iat === "number" ? payload.iat : undefined,
        };
    } catch {
        return null;
    }
}

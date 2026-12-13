import "server-only";

import { cookies } from "next/headers";

import type { SessionUser } from "@/features/auth/types";
import {
    SESSION_COOKIE_NAME,
    SESSION_MAX_AGE_SECONDS,
    verifySessionToken,
} from "@/lib/auth/jwt";

export async function setSessionCookie(token: string) {
    const cookieStore = await cookies();
    const secureCookie =
        process.env.COOKIE_SECURE !== undefined
            ? process.env.COOKIE_SECURE === "true"
            : process.env.NODE_ENV === "production";

    cookieStore.set(SESSION_COOKIE_NAME, token, {
        httpOnly: true,
        secure: secureCookie,
        sameSite: "lax",
        path: "/",
        maxAge: SESSION_MAX_AGE_SECONDS,
    });
}

export async function clearSessionCookie() {
    const cookieStore = await cookies();
    cookieStore.delete(SESSION_COOKIE_NAME);
}

export async function getCurrentSession(): Promise<SessionUser | null> {
    const cookieStore = await cookies();
    const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;

    if (!token) return null;

    return verifySessionToken(token);
}

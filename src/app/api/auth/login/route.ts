import { NextResponse } from "next/server";

import { loginSchema } from "@/features/auth/schemas/login-schema";
import { normalizeUserRole, type SessionUser } from "@/features/auth/types";
import { recordAuditLog } from "@/lib/audit/log-activity";
import { signSessionToken } from "@/lib/auth/jwt";
import { DUMMY_PASSWORD_HASH, verifyPassword } from "@/lib/auth/password";
import {
    checkLoginRateLimit,
    clearLoginAttempts,
    recordFailedLogin,
} from "@/lib/auth/rate-limit";
import { setSessionCookie } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

function getClientIp(request: Request): string {
    const forwardedFor = request.headers.get("x-forwarded-for");
    if (forwardedFor) {
        const firstIp = forwardedFor.split(",")[0]?.trim();
        if (firstIp) return firstIp;
    }

    const realIp = request.headers.get("x-real-ip")?.trim();
    return realIp || "unknown";
}

export async function POST(request: Request) {
    let body: unknown;

    try {
        body = await request.json();
    } catch {
        return NextResponse.json(
            { error: "بدنه درخواست JSON معتبر نیست." },
            { status: 400 },
        );
    }

    const parsed = loginSchema.safeParse(body);

    if (!parsed.success) {
        return NextResponse.json(
            {
                error: "نام کاربری یا رمز عبور معتبر نیست.",
                issues: parsed.error.flatten().fieldErrors,
            },
            { status: 400 },
        );
    }

    const input = parsed.data;
    const rateLimitKey = `${getClientIp(request)}:${input.username.toLowerCase()}`;
    const rateStatus = checkLoginRateLimit(rateLimitKey);

    if (!rateStatus.allowed) {
        await recordAuditLog({
            actorUsername: input.username,
            actorRole: "unknown",
            action: "AUTH_LOGIN_RATE_LIMITED",
            resource: "auth",
            summary: `مسدودیت موقت ورود برای نام کاربری «${input.username}» به دلیل تلاش‌های ناموفق متعدد`,
            details: { retryAfterSeconds: rateStatus.retryAfterSeconds },
            request,
            severity: "CRITICAL",
        });

        return NextResponse.json(
            {
                error: "تعداد تلاش‌های ناموفق بیش از حد مجاز است. لطفا کمی بعد دوباره تلاش کنید.",
            },
            {
                status: 429,
                headers: {
                    "Retry-After": String(rateStatus.retryAfterSeconds),
                    "Cache-Control": "no-store",
                },
            },
        );
    }

    try {
        const user = await prisma.users.findUnique({
            where: {
                username: input.username,
            },
            include: {
                roles: {
                    include: {
                        role_permissions: {
                            include: {
                                permissions: true,
                            },
                        },
                    },
                },
            },
        });

        const passwordMatches = await verifyPassword(
            input.password,
            user?.password ?? DUMMY_PASSWORD_HASH,
        );

        if (!user || !user.is_active || !passwordMatches) {
            recordFailedLogin(rateLimitKey);

            await recordAuditLog({
                actorUserId: user?.id ?? null,
                actorUsername: input.username,
                actorName: user
                    ? `${user.first_name} ${user.last_name}`.trim()
                    : null,
                actorRole: user?.roles?.name ?? "unknown",
                action: "AUTH_LOGIN_FAILED",
                resource: "auth",
                resourceId: user?.id ?? null,
                summary: `تلاش ناموفق برای ورود با نام کاربری «${input.username}»`,
                details: {
                    reason: !user
                        ? "user_not_found"
                        : !user.is_active
                          ? "inactive_user"
                          : "invalid_password",
                },
                request,
                severity: "WARNING",
            });

            return NextResponse.json(
                { error: "نام کاربری یا رمز عبور اشتباه است." },
                { status: 401, headers: { "Cache-Control": "no-store" } },
            );
        }

        const role = normalizeUserRole(user.roles?.name);

        if (!role) {
            await recordAuditLog({
                actorUserId: user.id,
                actorUsername: user.username,
                actorName: `${user.first_name} ${user.last_name}`.trim(),
                actorRole: "unknown",
                action: "AUTH_LOGIN_FORBIDDEN",
                resource: "auth",
                resourceId: user.id,
                summary: `ممانعت از ورود کاربر «${user.username}» به دلیل نقش نامعتبر`,
                request,
                severity: "WARNING",
            });

            return NextResponse.json(
                { error: "نقش کاربری شما مجاز به ورود نیست." },
                { status: 403, headers: { "Cache-Control": "no-store" } },
            );
        }

        const canAccessDashboard =
            role === "owner" ||
            user.roles.role_permissions.some(
                (rp) => rp.permissions.code === "dashboard:view",
            );

        if (!canAccessDashboard) {
            await recordAuditLog({
                actorUserId: user.id,
                actorUsername: user.username,
                actorName: `${user.first_name} ${user.last_name}`.trim(),
                actorRole: role,
                action: "AUTH_LOGIN_FORBIDDEN",
                resource: "auth",
                resourceId: user.id,
                summary: `ممانعت از ورود «${user.username}» به دلیل نداشتن مجوز داشبورد`,
                request,
                severity: "WARNING",
            });

            return NextResponse.json(
                { error: "نقش کاربری شما مجوز ورود به پنل را ندارد." },
                { status: 403, headers: { "Cache-Control": "no-store" } },
            );
        }

        clearLoginAttempts(rateLimitKey);

        const sessionUser: SessionUser = {
            id: user.id,
            username: user.username,
            firstName: user.first_name,
            lastName: user.last_name,
            role,
        };

        const token = await signSessionToken(sessionUser);
        await setSessionCookie(token);

        await recordAuditLog({
            actorUserId: user.id,
            actorUsername: user.username,
            actorName: `${user.first_name} ${user.last_name}`.trim(),
            actorRole: role,
            action: "AUTH_LOGIN_SUCCESS",
            resource: "auth",
            resourceId: user.id,
            summary: `ورود موفق کاربر «${user.username}» (نقش: ${role})`,
            request,
            severity: "INFO",
        });

        return NextResponse.json(
            { user: sessionUser },
            { status: 200, headers: { "Cache-Control": "no-store" } },
        );
    } catch (error) {
        console.error("[POST /api/auth/login]", error);

        return NextResponse.json(
            { error: "ورود انجام نشد. لطفا دوباره تلاش کنید." },
            { status: 500, headers: { "Cache-Control": "no-store" } },
        );
    }
}

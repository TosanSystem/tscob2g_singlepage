import "server-only";

import type { audit_logs_severity, Prisma } from "@/../generated/prisma/client";
import type { AuthActor } from "@/features/auth/types";
import { prisma } from "@/lib/prisma";

export function getRequestClientMeta(request?: Request): {
    ipAddress: string | null;
    userAgent: string | null;
} {
    if (!request) {
        return { ipAddress: null, userAgent: null };
    }

    const forwardedFor = request.headers.get("x-forwarded-for");
    const firstIp = forwardedFor?.split(",")[0]?.trim();
    const realIp = request.headers.get("x-real-ip")?.trim();
    const ipAddress = (firstIp || realIp || "").slice(0, 64) || null;
    const userAgent =
        request.headers.get("user-agent")?.trim().slice(0, 300) || null;

    return { ipAddress, userAgent };
}

type RecordAuditLogInput = {
    actor?: Pick<
        AuthActor,
        "id" | "username" | "firstName" | "lastName" | "role"
    > | null;
    actorUserId?: number | null;
    actorUsername?: string;
    actorName?: string | null;
    actorRole?: string;
    action: string;
    resource: string;
    resourceId?: string | number | null;
    summary: string;
    details?: Record<string, unknown> | null;
    request?: Request;
    severity?: audit_logs_severity;
};

export async function recordAuditLog({
    actor,
    actorUserId,
    actorUsername,
    actorName,
    actorRole,
    action,
    resource,
    resourceId,
    summary,
    details,
    request,
    severity = "INFO",
}: RecordAuditLogInput): Promise<void> {
    try {
        const { ipAddress, userAgent } = getRequestClientMeta(request);
        const resolvedActorName =
            (actor
                ? `${actor.firstName} ${actor.lastName}`.trim()
                : (actorName ?? "").trim()) || null;

        await prisma.audit_logs.create({
            data: {
                actor_user_id: actor?.id ?? actorUserId ?? null,
                actor_username: (
                    actor?.username ??
                    actorUsername ??
                    "anonymous"
                ).slice(0, 80),
                actor_name: resolvedActorName
                    ? resolvedActorName.slice(0, 200)
                    : null,
                actor_role: (actor?.role ?? actorRole ?? "visitor").slice(
                    0,
                    60,
                ),
                action: action.slice(0, 80),
                resource: resource.slice(0, 80),
                resource_id:
                    resourceId !== undefined && resourceId !== null
                        ? String(resourceId).slice(0, 100)
                        : null,
                summary: summary.slice(0, 500),
                details: details
                    ? (details as Prisma.InputJsonValue)
                    : undefined,
                ip_address: ipAddress,
                user_agent: userAgent,
                severity,
            },
        });
    } catch (error) {
        console.error("[recordAuditLog]", error);
    }
}

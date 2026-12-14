import { NextResponse } from "next/server";

import type { audit_logs_severity, Prisma } from "@/../generated/prisma/client";
import {
    AUDIT_SEVERITIES,
    type AdminAuditLogRow,
    type SecurityStats,
} from "@/features/admin/security-types";
import { getAuthenticatedActor, hasPermission } from "@/lib/auth/access-control";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

const NO_STORE_HEADERS = { "Cache-Control": "no-store" } as const;

export async function GET(request: Request) {
    const actor = await getAuthenticatedActor();
    if (!actor) {
        return NextResponse.json(
            { error: "احراز هویت الزامی است." },
            { status: 401, headers: NO_STORE_HEADERS },
        );
    }

    if (!hasPermission(actor, "security:view")) {
        return NextResponse.json(
            { error: "شما مجوز مشاهده گزارش امنیتی را ندارید." },
            { status: 403, headers: NO_STORE_HEADERS },
        );
    }

    const { searchParams } = new URL(request.url);
    const query = (searchParams.get("q") ?? "").trim();
    const severityParam = searchParams.get("severity") ?? "";
    const resourceParam = (searchParams.get("resource") ?? "").trim();
    const page = Math.max(1, Number(searchParams.get("page") ?? 1) || 1);
    const pageSize = Math.min(
        100,
        Math.max(10, Number(searchParams.get("pageSize") ?? 15) || 15),
    );

    const whereConditions: Prisma.audit_logsWhereInput[] = [];

    if (query) {
        whereConditions.push({
            OR: [
                { actor_username: { contains: query } },
                { actor_name: { contains: query } },
                { summary: { contains: query } },
                { action: { contains: query } },
                { resource_id: { contains: query } },
                { ip_address: { contains: query } },
            ],
        });
    }

    if (
        AUDIT_SEVERITIES.includes(severityParam as audit_logs_severity)
    ) {
        whereConditions.push({
            severity: severityParam as audit_logs_severity,
        });
    }

    if (resourceParam) {
        whereConditions.push({ resource: resourceParam });
    }

    const where: Prisma.audit_logsWhereInput =
        whereConditions.length > 0 ? { AND: whereConditions } : {};

    const since24h = new Date(Date.now() - 24 * 60 * 60 * 1000);

    try {
        const [
            logs,
            totalFiltered,
            totalLogs,
            last24hCount,
            warningOrCriticalCount,
            distinctActors,
        ] = await Promise.all([
            prisma.audit_logs.findMany({
                where,
                include: {
                    users: {
                        select: {
                            first_name: true,
                            last_name: true,
                        },
                    },
                },
                orderBy: { created_at: "desc" },
                skip: (page - 1) * pageSize,
                take: pageSize,
            }),
            prisma.audit_logs.count({ where }),
            prisma.audit_logs.count(),
            prisma.audit_logs.count({
                where: { created_at: { gte: since24h } },
            }),
            prisma.audit_logs.count({
                where: { severity: { in: ["WARNING", "CRITICAL"] } },
            }),
            prisma.audit_logs.groupBy({
                by: ["actor_username"],
            }),
        ]);

        const serializedLogs: AdminAuditLogRow[] = logs.map((row) => {
            const fallbackName = row.users
                ? `${row.users.first_name} ${row.users.last_name}`.trim()
                : null;
            return {
                id: row.id,
                actor_user_id: row.actor_user_id,
                actor_username: row.actor_username,
                actor_name: row.actor_name || fallbackName || null,
                actor_role: row.actor_role,
            action: row.action,
            resource: row.resource,
            resource_id: row.resource_id,
            summary: row.summary,
            details:
                row.details &&
                typeof row.details === "object" &&
                !Array.isArray(row.details)
                    ? (row.details as Record<string, unknown>)
                    : null,
            ip_address: row.ip_address,
            user_agent: row.user_agent,
            severity: row.severity,
            created_at: row.created_at?.toISOString() ?? null,
            };
        });

        const stats: SecurityStats = {
            totalLogs,
            last24hCount,
            warningOrCriticalCount,
            uniqueActorsCount: distinctActors.length,
        };

        return NextResponse.json(
            {
                logs: serializedLogs,
                total: totalFiltered,
                stats,
            },
            { headers: NO_STORE_HEADERS },
        );
    } catch (error) {
        console.error("[GET /api/admin/security]", error);
        return NextResponse.json(
            { error: "دریافت گزارش امنیتی با خطا مواجه شد." },
            { status: 500, headers: NO_STORE_HEADERS },
        );
    }
}

import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { SecurityReport } from "@/components/admin/security-report";
import type {
    AdminAuditLogRow,
    SecurityStats,
} from "@/features/admin/security-types";
import { getAuthenticatedActor, hasPermission } from "@/lib/auth/access-control";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = {
    title: "امنیت و گزارش فعالیت کاربران",
};

export default async function AdminSecurityPage() {
    const actor = await getAuthenticatedActor();

    if (!actor) {
        redirect("/login");
    }

    if (!hasPermission(actor, "security:view")) {
        redirect("/admin");
    }

    const since24h = new Date(Date.now() - 24 * 60 * 60 * 1000);

    const [
        logs,
        totalLogs,
        last24hCount,
        warningOrCriticalCount,
        distinctActors,
    ] = await Promise.all([
        prisma.audit_logs.findMany({
            include: {
                users: {
                    select: {
                        first_name: true,
                        last_name: true,
                    },
                },
            },
            orderBy: { created_at: "desc" },
            take: 200,
        }),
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

    return (
        <SecurityReport
            initialLogs={serializedLogs}
            initialStats={stats}
        />
    );
}

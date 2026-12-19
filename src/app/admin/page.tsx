import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { LatestRequestsList } from "@/components/admin/latest-requests-list";
import { RequestsTable } from "@/components/admin/requests-table";
import {
    StatsGrid,
    type DashboardStats,
} from "@/components/admin/stats-grid";
import {
    StatusPieChart,
    type StatusCountItem,
} from "@/components/admin/status-pie-chart";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
    ADMIN_GIFT_REQUEST_INCLUDE,
    serializeAdminGiftRequests,
} from "@/features/admin/request-serialization";
import {
    buildGiftRequestScopeWhere,
    canReadGiftRequests,
    getAuthenticatedActor,
    hasAllGiftRequestsAccess,
    hasPermission,
} from "@/lib/auth/access-control";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = {
    title: "داشبورد مدیریت",
};

export default async function AdminPage() {
    const actor = await getAuthenticatedActor();

    if (!actor || !hasPermission(actor, "dashboard:view")) {
        redirect("/login");
    }

    const canViewRequests = canReadGiftRequests(actor);
    const hasFullAccess = hasAllGiftRequestsAccess(actor);
    const fullName = `${actor.firstName} ${actor.lastName}`.trim();

    const accessBadgeLabel =
        actor.role === "owner"
            ? "مالک سیستم (Owner)"
            : hasFullAccess
              ? `نقش ${actor.role} — دسترسی کامل`
              : `نقش ${actor.role}${actor.companyName ? ` — ${actor.companyName}` : ""}`;

    if (!canViewRequests) {
        return (
            <div className="flex flex-col gap-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <h1 className="text-xl font-bold text-foreground">
                            داشبورد پنل
                        </h1>
                        <p className="mt-1 text-xs text-muted-foreground">
                            سلام {fullName || actor.username}، به پنل مدیریت
                            تسکو خوش آمدید.
                        </p>
                    </div>

                    <Badge variant="outline" className="text-xs">
                        {accessBadgeLabel}
                    </Badge>
                </div>

                <Card className="py-6">
                    <CardContent className="px-6 text-xs text-muted-foreground">
                        نقش کاربری شما دسترسی به داشبورد دارد، اما مجوز مشاهده
                        درخواست‌های هدیه برای این نقش فعال نشده است.
                    </CardContent>
                </Card>
            </div>
        );
    }

    const scopeWhere = buildGiftRequestScopeWhere(actor);

    const [groupedStatuses, latestRequests, boxSizes] = await Promise.all([
        prisma.gift_requests.groupBy({
            by: ["status"],
            where: scopeWhere,
            _count: {
                _all: true,
            },
        }),
        prisma.gift_requests.findMany({
            where: scopeWhere,
            include: ADMIN_GIFT_REQUEST_INCLUDE,
            orderBy: { submitted_at: "desc" },
            take: 5,
        }),
        prisma.box_sizes.findMany({
            select: { id: true, code: true, name: true },
            orderBy: { id: "asc" },
        }),
    ]);

    const statusCounts: StatusCountItem[] = groupedStatuses.map((row) => ({
        status: row.status,
        count: row._count._all,
    }));

    const countByStatus = new Map(
        statusCounts.map((item) => [item.status, item.count]),
    );

    const stats: DashboardStats = {
        total: statusCounts.reduce((sum, item) => sum + item.count, 0),
        awaitingConfirmation: countByStatus.get("AWAITING_CONFIRMATION") ?? 0,
        confirmed: countByStatus.get("CONFIRMED") ?? 0,
        completed: countByStatus.get("DELIVERED") ?? 0,
    };

    const serializedLatest = serializeAdminGiftRequests(latestRequests);

    return (
        <div className="flex flex-col gap-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h1 className="text-xl font-bold text-foreground">
                        {hasFullAccess ? "داشبورد مدیریت" : "داشبورد شرکت"}
                    </h1>
                    <p className="mt-1 text-xs text-muted-foreground">
                        سلام {fullName || actor.username}، خلاصه وضعیت
                        درخواست‌های هدیه را در اینجا مشاهده می‌کنید.
                    </p>
                </div>

                <Badge variant="outline" className="text-xs">
                    {accessBadgeLabel}
                </Badge>
            </div>

            <StatsGrid stats={stats} />

            <section
                aria-label="تحلیل وضعیت و آخرین درخواست‌ها"
                className="grid grid-cols-1 gap-6 lg:grid-cols-2"
            >
                <StatusPieChart items={statusCounts} />
                <LatestRequestsList requests={latestRequests} actor={actor} />
            </section>

            <RequestsTable
                initialRequests={serializedLatest}
                actor={actor}
                boxSizes={boxSizes}
                compact
            />
        </div>
    );
}

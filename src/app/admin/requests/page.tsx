import type { Metadata } from "next";
import { redirect } from "next/navigation";

import type {
    box_sizes_code,
    gift_requests_status,
    Prisma,
} from "@/../generated/prisma/client";
import { RequestsTable } from "@/components/admin/requests-table";
import {
    ALL_GIFT_STATUSES,
    formatPersianNumber,
} from "@/features/admin/constants";
import {
    ADMIN_GIFT_REQUEST_INCLUDE,
    serializeAdminGiftRequests,
} from "@/features/admin/request-serialization";
import {
    buildGiftRequestScopeWhere,
    canReadGiftRequests,
    getAuthenticatedActor,
} from "@/lib/auth/access-control";
import { prisma } from "@/lib/prisma";

function isValidStatus(value?: string): value is gift_requests_status {
    return (
        typeof value === "string" &&
        ALL_GIFT_STATUSES.includes(value as gift_requests_status)
    );
}

function isValidBoxCode(value?: string): value is box_sizes_code {
    return value === "S" || value === "M" || value === "L";
}

export const metadata: Metadata = {
    title: "مدیریت درخواست‌های هدیه",
};

export default async function AdminRequestsPage({
    searchParams,
}: {
    searchParams: Promise<{ q?: string; status?: string; box?: string }>;
}) {
    const actor = await getAuthenticatedActor();

    if (!actor) {
        redirect("/login");
    }

    if (!canReadGiftRequests(actor)) {
        redirect("/admin");
    }

    const params = await searchParams;
    const query = (params.q ?? "").trim();
    const activeStatus = isValidStatus(params.status) ? params.status : null;
    const activeBoxCode = isValidBoxCode(params.box) ? params.box : null;

    const scopeWhere = buildGiftRequestScopeWhere(actor);
    const andFilters: Prisma.gift_requestsWhereInput[] = [scopeWhere];

    if (query) {
        andFilters.push({
            OR: [
                { tracking_code: { contains: query } },
                { contact_name: { contains: query } },
                { company_name_snapshot: { contains: query } },
            ],
        });
    }

    if (activeStatus) {
        andFilters.push({ status: activeStatus });
    }

    if (activeBoxCode) {
        andFilters.push({ box_sizes: { code: activeBoxCode } });
    }

    const [requests, boxSizes] = await Promise.all([
        prisma.gift_requests.findMany({
            where: { AND: andFilters },
            include: ADMIN_GIFT_REQUEST_INCLUDE,
            orderBy: { submitted_at: "desc" },
            take: 100,
        }),
        prisma.box_sizes.findMany({
            select: { id: true, code: true, name: true },
            orderBy: { id: "asc" },
        }),
    ]);

    const serializedRequests = serializeAdminGiftRequests(requests);

    return (
        <div className="flex flex-col gap-5">
            <div>
                <h1 className="text-xl font-bold text-foreground">
                    درخواست‌های هدیه
                </h1>
                <p className="mt-1 text-xs text-muted-foreground">
                    مدیریت و بررسی{" "}
                    {formatPersianNumber(serializedRequests.length)} درخواست
                    مطابق با سطح دسترسی شما
                </p>
            </div>

            <RequestsTable
                initialRequests={serializedRequests}
                actor={actor}
                boxSizes={boxSizes}
                initialQuery={query}
                activeStatus={activeStatus}
                activeBoxCode={activeBoxCode}
            />
        </div>
    );
}

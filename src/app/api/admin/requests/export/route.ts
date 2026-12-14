import { NextResponse } from "next/server";

import type {
    box_sizes_code,
    gift_requests_status,
    Prisma,
} from "@/../generated/prisma/client";
import { ALL_GIFT_STATUSES } from "@/features/admin/constants";
import {
    ADMIN_GIFT_REQUEST_INCLUDE,
    serializeAdminGiftRequests,
} from "@/features/admin/request-serialization";
import { buildRequestsExcelBuffer } from "@/lib/admin/requests-excel";
import { recordAuditLog } from "@/lib/audit/log-activity";
import {
    buildGiftRequestScopeWhere,
    canReadGiftRequests,
    getAuthenticatedActor,
} from "@/lib/auth/access-control";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

function isValidStatus(value?: string | null): value is gift_requests_status {
    return (
        typeof value === "string" &&
        ALL_GIFT_STATUSES.includes(value as gift_requests_status)
    );
}

function isValidBoxCode(value?: string | null): value is box_sizes_code {
    return value === "S" || value === "M" || value === "L";
}

export async function GET(request: Request) {
    const actor = await getAuthenticatedActor();
    if (!actor) {
        return NextResponse.json(
            { error: "احراز هویت الزامی است." },
            { status: 401 },
        );
    }

    if (!canReadGiftRequests(actor)) {
        return NextResponse.json(
            { error: "دسترسی به خروجی گرفتن از درخواست‌ها مجاز نیست." },
            { status: 403 },
        );
    }

    const { searchParams } = new URL(request.url);
    const query = (searchParams.get("q") ?? "").trim();
    const statusParam = searchParams.get("status");
    const boxParam = searchParams.get("box");

    const activeStatus = isValidStatus(statusParam) ? statusParam : null;
    const activeBoxCode = isValidBoxCode(boxParam) ? boxParam : null;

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

    try {
        const requests = await prisma.gift_requests.findMany({
            where: { AND: andFilters },
            include: ADMIN_GIFT_REQUEST_INCLUDE,
            orderBy: { submitted_at: "desc" },
        });

        const serialized = serializeAdminGiftRequests(requests);
        const excelBytes = await buildRequestsExcelBuffer({
            requests: serialized,
            actor,
            filters: {
                query: query || undefined,
                status: activeStatus,
                boxCode: activeBoxCode,
            },
        });

        const dateStamp = new Date().toISOString().slice(0, 10);
        const fileName = `tsco-gift-requests-${dateStamp}.xlsx`;

        await recordAuditLog({
            actor,
            action: "GIFT_REQUESTS_EXPORTED",
            resource: "gift_requests",
            summary: `دانلود خروجی اکسل ${serialized.length} درخواست هدیه توسط «${actor.username}»`,
            details: {
                exportedCount: serialized.length,
                query: query || null,
                status: activeStatus,
                boxCode: activeBoxCode,
            },
            request,
            severity: "INFO",
        });

        return new NextResponse(Buffer.from(excelBytes), {
            status: 200,
            headers: {
                "Content-Type":
                    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                "Content-Disposition": `attachment; filename="${fileName}"`,
                "Cache-Control": "no-store",
            },
        });
    } catch (error) {
        console.error("[GET /api/admin/requests/export]", error);
        return NextResponse.json(
            { error: "تهیه فایل اکسل درخواست‌ها با خطا مواجه شد." },
            { status: 500 },
        );
    }
}

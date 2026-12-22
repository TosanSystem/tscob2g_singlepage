import { NextResponse } from "next/server";

import {
    buildGiftRequestScopeWhere,
    canReadAttribute,
    getAuthenticatedActor,
    hasPermission,
} from "@/lib/auth/access-control";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

export async function GET(request: Request) {
    const actor = await getAuthenticatedActor();

    if (!actor) {
        return NextResponse.json(
            { error: "احراز هویت الزامی است." },
            { status: 401 },
        );
    }

    if (!hasPermission(actor, "search:use")) {
        return NextResponse.json(
            { error: "دسترسی به جستجو مجاز نیست." },
            { status: 403 },
        );
    }

    const { searchParams } = new URL(request.url);
    const query = (searchParams.get("q") ?? "").trim();

    if (query.length < 1) {
        return NextResponse.json({ results: [] });
    }

    const canReadContactName = canReadAttribute(
        actor,
        "gift_requests",
        "contact_name",
    );
    const canReadCompany = canReadAttribute(
        actor,
        "gift_requests",
        "company_name_snapshot",
    );
    const canReadStatus = canReadAttribute(actor, "gift_requests", "status");
    const canReadBoxSize = canReadAttribute(
        actor,
        "gift_requests",
        "box_size_id",
    );

    const searchOr: Array<Record<string, { contains: string }>> = [
        { tracking_code: { contains: query } },
    ];
    if (canReadContactName) {
        searchOr.push({ contact_name: { contains: query } });
    }
    if (canReadCompany) {
        searchOr.push({ company_name_snapshot: { contains: query } });
    }

    try {
        const scopeWhere = buildGiftRequestScopeWhere(actor);

        const rawResults = await prisma.gift_requests.findMany({
            where: {
                AND: [scopeWhere, { OR: searchOr }],
            },
            select: {
                id: true,
                tracking_code: true,
                contact_name: true,
                company_name_snapshot: true,
                status: true,
                submitted_at: true,
                box_sizes: {
                    select: {
                        code: true,
                        name: true,
                    },
                },
            },
            orderBy: { submitted_at: "desc" },
            take: 8,
        });

        const results = rawResults.map((row) => ({
            id: row.id,
            tracking_code: row.tracking_code,
            contact_name: canReadContactName ? row.contact_name : "محدودشده",
            company_name_snapshot: canReadCompany
                ? row.company_name_snapshot
                : "محدودشده",
            status: canReadStatus ? row.status : "AWAITING_CONFIRMATION",
            submitted_at: row.submitted_at,
            box_sizes: canReadBoxSize
                ? row.box_sizes
                : { code: "—", name: "محدودشده" },
        }));

        return NextResponse.json(
            { results },
            { headers: { "Cache-Control": "no-store" } },
        );
    } catch (error) {
        console.error("[GET /api/admin/search]", error);
        return NextResponse.json(
            { error: "جستجو با خطا مواجه شد." },
            { status: 500 },
        );
    }
}

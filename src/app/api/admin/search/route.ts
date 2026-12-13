import { NextResponse } from "next/server";

import {
    buildGiftRequestScopeWhere,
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

    try {
        const scopeWhere = buildGiftRequestScopeWhere(actor);

        const results = await prisma.gift_requests.findMany({
            where: {
                AND: [
                    scopeWhere,
                    {
                        OR: [
                            { tracking_code: { contains: query } },
                            { contact_name: { contains: query } },
                            { company_name_snapshot: { contains: query } },
                        ],
                    },
                ],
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

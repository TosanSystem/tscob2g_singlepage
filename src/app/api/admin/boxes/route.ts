import { NextResponse } from "next/server";

import { boxApiCreateSchema } from "@/features/admin/catalog-types";
import {
    NO_STORE_HEADERS,
    requireCatalogManager,
    requireCatalogOrPricesManager,
    serializeAdminBox,
} from "@/lib/admin/catalog-server";
import { recordAuditLog } from "@/lib/audit/log-activity";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

const SIZE_ORDER = ["S", "M", "L"];

export async function GET() {
    const auth = await requireCatalogOrPricesManager();
    if ("errorResponse" in auth) return auth.errorResponse;

    try {
        const boxes = await prisma.box_sizes.findMany({
            include: {
                box_grades: { orderBy: { id: "asc" } },
                _count: { select: { gift_requests: true } },
            },
            orderBy: { id: "asc" },
        });

        const sorted = boxes
            .sort((a, b) => SIZE_ORDER.indexOf(a.code) - SIZE_ORDER.indexOf(b.code))
            .map(serializeAdminBox);

        return NextResponse.json({ boxes: sorted }, { headers: NO_STORE_HEADERS });
    } catch (error) {
        console.error("[GET /api/admin/boxes]", error);
        return NextResponse.json(
            { error: "دریافت اطلاعات جعبه‌ها با خطا مواجه شد." },
            { status: 500, headers: NO_STORE_HEADERS },
        );
    }
}

export async function POST(request: Request) {
    const auth = await requireCatalogManager();
    if ("errorResponse" in auth) return auth.errorResponse;

    let body: unknown;
    try {
        body = await request.json();
    } catch {
        return NextResponse.json(
            { error: "بدنه درخواست JSON معتبر نیست." },
            { status: 400, headers: NO_STORE_HEADERS },
        );
    }

    const parsed = boxApiCreateSchema.safeParse(body);
    if (!parsed.success) {
        return NextResponse.json(
            {
                error: "اطلاعات جعبه معتبر نیست.",
                issues: parsed.error.flatten().fieldErrors,
            },
            { status: 400, headers: NO_STORE_HEADERS },
        );
    }

    const input = parsed.data;

    try {
        const existingCode = await prisma.box_sizes.findUnique({
            where: { code: input.code },
            select: { id: true },
        });

        if (existingCode) {
            return NextResponse.json(
                { error: `جعبه با کد ${input.code} قبلا ثبت شده است.` },
                { status: 409, headers: NO_STORE_HEADERS },
            );
        }

        const created = await prisma.box_sizes.create({
            data: {
                code: input.code,
                name: input.name,
                box_grades: {
                    create: input.grades.map((g) => ({
                        grade: g.grade,
                        label: g.label,
                        price: g.price,
                    })),
                },
            },
            include: {
                box_grades: { orderBy: { id: "asc" } },
                _count: { select: { gift_requests: true } },
            },
        });

        await recordAuditLog({
            actor: auth.actor,
            action: "BOX_CREATED",
            resource: "boxes",
            resourceId: created.id,
            summary: `ایجاد جعبه جدید «${created.name}» (${created.code})`,
            details: { code: created.code, grades: input.grades },
            request,
            severity: "INFO",
        });

        return NextResponse.json(
            { box: serializeAdminBox(created) },
            { status: 201, headers: NO_STORE_HEADERS },
        );
    } catch (error) {
        console.error("[POST /api/admin/boxes]", error);
        return NextResponse.json(
            { error: "ایجاد جعبه با خطا مواجه شد." },
            { status: 500, headers: NO_STORE_HEADERS },
        );
    }
}

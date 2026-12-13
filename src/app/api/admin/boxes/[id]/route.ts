import { NextResponse } from "next/server";
import { z } from "zod";

import { boxApiPatchSchema } from "@/features/admin/catalog-types";
import {
    NO_STORE_HEADERS,
    requireCatalogManager,
    requireCatalogOrPricesManager,
    serializeAdminBox,
} from "@/lib/admin/catalog-server";
import { recordAuditLog } from "@/lib/audit/log-activity";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

const paramsSchema = z.object({
    id: z.coerce.number().int().positive(),
});

type RouteContext = {
    params: Promise<{ id: string }>;
};

export async function PATCH(request: Request, { params }: RouteContext) {
    const auth = await requireCatalogOrPricesManager();
    if ("errorResponse" in auth) return auth.errorResponse;

    const parsedParams = paramsSchema.safeParse(await params);
    if (!parsedParams.success) {
        return NextResponse.json(
            { error: "شناسه جعبه معتبر نیست." },
            { status: 400, headers: NO_STORE_HEADERS },
        );
    }

    let body: unknown;
    try {
        body = await request.json();
    } catch {
        return NextResponse.json(
            { error: "بدنه درخواست JSON معتبر نیست." },
            { status: 400, headers: NO_STORE_HEADERS },
        );
    }

    const parsed = boxApiPatchSchema.safeParse(body);
    if (!parsed.success) {
        return NextResponse.json(
            {
                error: "اطلاعات جعبه و گریدها معتبر نیست.",
                issues: parsed.error.flatten().fieldErrors,
            },
            { status: 400, headers: NO_STORE_HEADERS },
        );
    }

    const { id } = parsedParams.data;
    const input = parsed.data;

    try {
        const existing = await prisma.box_sizes.findUnique({
            where: { id },
            include: { box_grades: true },
        });

        if (!existing) {
            return NextResponse.json(
                { error: "جعبه مورد نظر پیدا نشد." },
                { status: 404, headers: NO_STORE_HEADERS },
            );
        }

        const existingGradesMap = new Map(
            existing.box_grades.map((g) => [g.grade, g]),
        );

        const updated = await prisma.$transaction(async (tx) => {
            for (const g of input.grades) {
                const existingGrade = existingGradesMap.get(g.grade);
                const nextLabel = auth.canManageCatalog
                    ? g.label
                    : (existingGrade?.label ?? g.label);

                await tx.box_grades.upsert({
                    where: {
                        box_size_id_grade: {
                            box_size_id: id,
                            grade: g.grade,
                        },
                    },
                    update: {
                        label: nextLabel,
                        price: g.price,
                        updated_at: new Date(),
                    },
                    create: {
                        box_size_id: id,
                        grade: g.grade,
                        label: nextLabel,
                        price: g.price,
                    },
                });
            }

            return tx.box_sizes.update({
                where: { id },
                data: {
                    name: auth.canManageCatalog ? input.name : existing.name,
                    updated_at: new Date(),
                },
                include: {
                    box_grades: { orderBy: { id: "asc" } },
                    _count: { select: { gift_requests: true } },
                },
            });
        });

        await recordAuditLog({
            actor: auth.actor,
            action: "BOX_PRICES_UPDATED",
            resource: "boxes",
            resourceId: id,
            summary: `به‌روزرسانی قیمت‌ها و مشخصات جعبه «${updated.name}» (${updated.code})`,
            details: {
                boxCode: updated.code,
                grades: updated.box_grades.map((g) => ({
                    grade: g.grade,
                    price: g.price,
                })),
            },
            request,
            severity: "INFO",
        });

        return NextResponse.json(
            { box: serializeAdminBox(updated) },
            { headers: NO_STORE_HEADERS },
        );
    } catch (error) {
        console.error("[PATCH /api/admin/boxes/:id]", error);
        return NextResponse.json(
            { error: "به‌روزرسانی جعبه انجام نشد." },
            { status: 500, headers: NO_STORE_HEADERS },
        );
    }
}

export async function DELETE(request: Request, { params }: RouteContext) {
    const auth = await requireCatalogManager();
    if ("errorResponse" in auth) return auth.errorResponse;

    const parsedParams = paramsSchema.safeParse(await params);
    if (!parsedParams.success) {
        return NextResponse.json(
            { error: "شناسه جعبه معتبر نیست." },
            { status: 400, headers: NO_STORE_HEADERS },
        );
    }

    const { id } = parsedParams.data;

    try {
        const [existing, requestCount] = await Promise.all([
            prisma.box_sizes.findUnique({
                where: { id },
                select: { id: true, name: true, code: true },
            }),
            prisma.gift_requests.count({
                where: { box_size_id: id },
            }),
        ]);

        if (!existing) {
            return NextResponse.json(
                { error: "جعبه مورد نظر پیدا نشد." },
                { status: 404, headers: NO_STORE_HEADERS },
            );
        }

        if (requestCount > 0) {
            return NextResponse.json(
                {
                    error: "این جعبه در درخواست‌های ثبت‌شده استفاده شده و قابل حذف نیست.",
                },
                { status: 409, headers: NO_STORE_HEADERS },
            );
        }

        await prisma.box_sizes.delete({ where: { id } });

        await recordAuditLog({
            actor: auth.actor,
            action: "BOX_DELETED",
            resource: "boxes",
            resourceId: id,
            summary: `حذف جعبه «${existing.name}» (${existing.code})`,
            details: { code: existing.code },
            request,
            severity: "WARNING",
        });

        return NextResponse.json({ ok: true }, { headers: NO_STORE_HEADERS });
    } catch (error) {
        console.error("[DELETE /api/admin/boxes/:id]", error);
        return NextResponse.json(
            { error: "حذف جعبه انجام نشد." },
            { status: 500, headers: NO_STORE_HEADERS },
        );
    }
}

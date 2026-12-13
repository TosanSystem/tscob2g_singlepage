import { NextResponse } from "next/server";
import { z } from "zod";

import type { Prisma } from "@/../generated/prisma/client";
import { categoryApiPatchSchema } from "@/features/admin/catalog-types";
import {
    NO_STORE_HEADERS,
    requireCatalogManager,
    serializeAdminCategory,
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
    const auth = await requireCatalogManager();
    if ("errorResponse" in auth) return auth.errorResponse;

    const parsedParams = paramsSchema.safeParse(await params);
    if (!parsedParams.success) {
        return NextResponse.json(
            { error: "شناسه دسته‌بندی معتبر نیست." },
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

    const parsed = categoryApiPatchSchema.safeParse(body);
    if (!parsed.success) {
        return NextResponse.json(
            {
                error: "اطلاعات ارسالی معتبر نیست.",
                issues: parsed.error.flatten().fieldErrors,
            },
            { status: 400, headers: NO_STORE_HEADERS },
        );
    }

    const { id } = parsedParams.data;
    const input = parsed.data;

    try {
        const existing = await prisma.product_categories.findUnique({
            where: { id },
            select: { id: true, slug: true },
        });

        if (!existing) {
            return NextResponse.json(
                { error: "دسته‌بندی مورد نظر پیدا نشد." },
                { status: 404, headers: NO_STORE_HEADERS },
            );
        }

        const nextSlug = input.slug?.toLowerCase();
        if (nextSlug !== undefined && nextSlug !== existing.slug) {
            const duplicateSlug = await prisma.product_categories.findFirst({
                where: { slug: nextSlug, id: { not: id } },
                select: { id: true },
            });
            if (duplicateSlug) {
                return NextResponse.json(
                    { error: "دسته‌بندی دیگری با این اسلاگ ثبت شده است." },
                    { status: 409, headers: NO_STORE_HEADERS },
                );
            }
        }

        const updateData: Prisma.product_categoriesUncheckedUpdateInput = {
            updated_at: new Date(),
        };

        if (input.name !== undefined) updateData.name = input.name;
        if (nextSlug !== undefined) updateData.slug = nextSlug;
        if (input.description !== undefined)
            updateData.description = input.description?.trim() || null;
        if (input.is_active !== undefined)
            updateData.is_active = input.is_active;

        const updated = await prisma.product_categories.update({
            where: { id },
            data: updateData,
            include: {
                _count: { select: { products: true } },
            },
        });

        await recordAuditLog({
            actor: auth.actor,
            action: "CATEGORY_UPDATED",
            resource: "categories",
            resourceId: id,
            summary: `ویرایش دسته‌بندی «${updated.name}»`,
            details: { slug: updated.slug, isActive: updated.is_active },
            request,
            severity: "INFO",
        });

        return NextResponse.json(
            { category: serializeAdminCategory(updated) },
            { headers: NO_STORE_HEADERS },
        );
    } catch (error) {
        console.error("[PATCH /api/admin/categories/:id]", error);
        return NextResponse.json(
            { error: "به‌روزرسانی دسته‌بندی انجام نشد." },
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
            { error: "شناسه دسته‌بندی معتبر نیست." },
            { status: 400, headers: NO_STORE_HEADERS },
        );
    }

    const { id } = parsedParams.data;

    try {
        const [existing, productCount] = await Promise.all([
            prisma.product_categories.findUnique({
                where: { id },
                select: { id: true, name: true, slug: true },
            }),
            prisma.products.count({
                where: { category_id: id },
            }),
        ]);

        if (!existing) {
            return NextResponse.json(
                { error: "دسته‌بندی مورد نظر پیدا نشد." },
                { status: 404, headers: NO_STORE_HEADERS },
            );
        }

        if (productCount > 0) {
            return NextResponse.json(
                {
                    error: "این دسته‌بندی دارای محصول است؛ ابتدا محصولات آن را به دسته دیگری منتقل یا حذف کنید.",
                },
                { status: 409, headers: NO_STORE_HEADERS },
            );
        }

        await prisma.product_categories.delete({ where: { id } });

        await recordAuditLog({
            actor: auth.actor,
            action: "CATEGORY_DELETED",
            resource: "categories",
            resourceId: id,
            summary: `حذف دسته‌بندی «${existing.name}» (${existing.slug})`,
            details: { slug: existing.slug },
            request,
            severity: "WARNING",
        });

        return NextResponse.json({ ok: true }, { headers: NO_STORE_HEADERS });
    } catch (error) {
        console.error("[DELETE /api/admin/categories/:id]", error);
        return NextResponse.json(
            { error: "حذف دسته‌بندی انجام نشد." },
            { status: 500, headers: NO_STORE_HEADERS },
        );
    }
}

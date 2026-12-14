import { NextResponse } from "next/server";
import { z } from "zod";

import type { Prisma } from "@/../generated/prisma/client";
import { productApiPatchSchema } from "@/features/admin/catalog-types";
import {
    NO_STORE_HEADERS,
    requireCatalogManager,
    requireCatalogOrPricesManager,
    serializeAdminProduct,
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
            { error: "شناسه محصول معتبر نیست." },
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

    const parsed = productApiPatchSchema.safeParse(body);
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
        const existing = await prisma.products.findUnique({
            where: { id },
            select: {
                id: true,
                sku: true,
                name: true,
                category_id: true,
                price: true,
                description: true,
                image_url: true,
                is_active: true,
            },
        });

        if (!existing) {
            return NextResponse.json(
                { error: "محصول مورد نظر پیدا نشد." },
                { status: 404, headers: NO_STORE_HEADERS },
            );
        }

        if (input.sku !== undefined && input.sku !== existing.sku) {
            const duplicateSku = await prisma.products.findFirst({
                where: { sku: input.sku, id: { not: id } },
                select: { id: true },
            });
            if (duplicateSku) {
                return NextResponse.json(
                    { error: "محصول دیگری با این کد کالا (SKU) ثبت شده است." },
                    { status: 409, headers: NO_STORE_HEADERS },
                );
            }
        }

        if (input.category_id !== undefined) {
            const category = await prisma.product_categories.findUnique({
                where: { id: input.category_id },
                select: { id: true },
            });
            if (!category) {
                return NextResponse.json(
                    { error: "دسته‌بندی انتخاب‌شده معتبر نیست." },
                    { status: 400, headers: NO_STORE_HEADERS },
                );
            }
        }

        const updateData: Prisma.productsUncheckedUpdateInput = {
            updated_at: new Date(),
        };

        if (input.name !== undefined) updateData.name = input.name;
        if (input.sku !== undefined) updateData.sku = input.sku;
        if (input.category_id !== undefined)
            updateData.category_id = input.category_id;
        if (input.price !== undefined) updateData.price = input.price;
        if (input.description !== undefined)
            updateData.description = input.description?.trim() || null;
        if (input.image_url !== undefined)
            updateData.image_url = input.image_url?.trim() || null;
        if (input.is_active !== undefined)
            updateData.is_active = input.is_active;

        const updated = await prisma.products.update({
            where: { id },
            data: updateData,
            include: {
                product_categories: { select: { name: true } },
            },
        });

        const changes: Record<string, { from: unknown; to: unknown }> = {};
        if (input.name !== undefined && input.name !== existing.name) {
            changes.name = { from: existing.name, to: updated.name };
        }
        if (input.sku !== undefined && input.sku !== existing.sku) {
            changes.sku = { from: existing.sku, to: updated.sku };
        }
        if (
            input.category_id !== undefined &&
            input.category_id !== existing.category_id
        ) {
            changes.category_id = {
                from: existing.category_id,
                to: updated.category_id,
            };
        }
        if (input.price !== undefined && input.price !== existing.price) {
            changes.price = { from: existing.price, to: updated.price };
        }
        if (
            input.description !== undefined &&
            (input.description?.trim() || null) !== existing.description
        ) {
            changes.description = {
                from: existing.description,
                to: updated.description,
            };
        }
        if (
            input.image_url !== undefined &&
            (input.image_url?.trim() || null) !== existing.image_url
        ) {
            changes.image_url = {
                from: existing.image_url,
                to: updated.image_url,
            };
        }
        if (
            input.is_active !== undefined &&
            input.is_active !== existing.is_active
        ) {
            changes.is_active = {
                from: existing.is_active,
                to: updated.is_active,
            };
        }

        const changedKeys = Object.keys(changes);
        const onlyPriceChanged =
            changedKeys.length === 1 && changedKeys[0] === "price";

        await recordAuditLog({
            actor: auth.actor,
            action: onlyPriceChanged
                ? "PRODUCT_PRICE_UPDATED"
                : "PRODUCT_UPDATED",
            resource: "products",
            resourceId: id,
            summary: onlyPriceChanged
                ? `تغییر قیمت محصول «${updated.name}» از ${existing.price} به ${updated.price} تومان`
                : `ویرایش مشخصات محصول «${updated.name}» (${changedKeys.join(", ") || "بدون تغییر"})`,
            details: {
                sku: updated.sku,
                previousPrice: existing.price,
                newPrice: updated.price,
                updatedFields: changedKeys,
                changes,
            },
            request,
            severity: "INFO",
        });

        return NextResponse.json(
            { product: serializeAdminProduct(updated) },
            { headers: NO_STORE_HEADERS },
        );
    } catch (error) {
        console.error("[PATCH /api/admin/products/:id]", error);
        return NextResponse.json(
            { error: "به‌روزرسانی محصول انجام نشد." },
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
            { error: "شناسه محصول معتبر نیست." },
            { status: 400, headers: NO_STORE_HEADERS },
        );
    }

    const { id } = parsedParams.data;

    try {
        const [existing, usageCount] = await Promise.all([
            prisma.products.findUnique({
                where: { id },
                select: { id: true, name: true, sku: true },
            }),
            prisma.gift_request_items.count({
                where: { product_id: id },
            }),
        ]);

        if (!existing) {
            return NextResponse.json(
                { error: "محصول مورد نظر پیدا نشد." },
                { status: 404, headers: NO_STORE_HEADERS },
            );
        }

        if (usageCount > 0) {
            return NextResponse.json(
                {
                    error: "این محصول در درخواست‌های ثبت‌شده استفاده شده و قابل حذف نیست؛ می‌توانید آن را غیرفعال کنید.",
                },
                { status: 409, headers: NO_STORE_HEADERS },
            );
        }

        await prisma.products.delete({ where: { id } });

        await recordAuditLog({
            actor: auth.actor,
            action: "PRODUCT_DELETED",
            resource: "products",
            resourceId: id,
            summary: `حذف محصول «${existing.name}» (${existing.sku})`,
            details: { sku: existing.sku },
            request,
            severity: "WARNING",
        });

        return NextResponse.json({ ok: true }, { headers: NO_STORE_HEADERS });
    } catch (error) {
        console.error("[DELETE /api/admin/products/:id]", error);
        return NextResponse.json(
            { error: "حذف محصول انجام نشد." },
            { status: 500, headers: NO_STORE_HEADERS },
        );
    }
}

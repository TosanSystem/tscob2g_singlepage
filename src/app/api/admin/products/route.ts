import { NextResponse } from "next/server";

import { productApiCreateSchema } from "@/features/admin/catalog-types";
import {
    NO_STORE_HEADERS,
    requireCatalogManager,
    requireCatalogOrPricesManager,
    serializeAdminProduct,
} from "@/lib/admin/catalog-server";
import { recordAuditLog } from "@/lib/audit/log-activity";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

export async function GET() {
    const auth = await requireCatalogOrPricesManager();
    if ("errorResponse" in auth) return auth.errorResponse;

    try {
        const products = await prisma.products.findMany({
            include: {
                product_categories: { select: { name: true } },
            },
            orderBy: [{ category_id: "asc" }, { id: "asc" }],
        });

        return NextResponse.json(
            { products: products.map(serializeAdminProduct) },
            { headers: NO_STORE_HEADERS },
        );
    } catch (error) {
        console.error("[GET /api/admin/products]", error);
        return NextResponse.json(
            { error: "دریافت لیست محصولات با خطا مواجه شد." },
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

    const parsed = productApiCreateSchema.safeParse(body);
    if (!parsed.success) {
        return NextResponse.json(
            {
                error: "اطلاعات محصول معتبر نیست.",
                issues: parsed.error.flatten().fieldErrors,
            },
            { status: 400, headers: NO_STORE_HEADERS },
        );
    }

    const input = parsed.data;

    try {
        const [existingSku, category] = await Promise.all([
            prisma.products.findUnique({
                where: { sku: input.sku },
                select: { id: true },
            }),
            prisma.product_categories.findUnique({
                where: { id: input.category_id },
                select: { id: true },
            }),
        ]);

        if (existingSku) {
            return NextResponse.json(
                { error: "محصولی با این کد کالا (SKU) قبلا ثبت شده است." },
                { status: 409, headers: NO_STORE_HEADERS },
            );
        }

        if (!category) {
            return NextResponse.json(
                { error: "دسته‌بندی انتخاب‌شده معتبر نیست." },
                { status: 400, headers: NO_STORE_HEADERS },
            );
        }

        const created = await prisma.products.create({
            data: {
                name: input.name,
                sku: input.sku,
                category_id: input.category_id,
                price: input.price,
                description: input.description?.trim() || null,
                image_url: input.image_url?.trim() || null,
                is_active: input.is_active,
            },
            include: {
                product_categories: { select: { name: true } },
            },
        });

        const serialized = serializeAdminProduct(created);

        await recordAuditLog({
            actor: auth.actor,
            action: "PRODUCT_CREATED",
            resource: "products",
            resourceId: created.id,
            summary: `ایجاد محصول جدید «${created.name}» (${created.sku})`,
            details: { sku: created.sku, price: created.price, categoryId: created.category_id },
            request,
            severity: "INFO",
        });

        return NextResponse.json(
            { product: serialized },
            { status: 201, headers: NO_STORE_HEADERS },
        );
    } catch (error) {
        console.error("[POST /api/admin/products]", error);
        return NextResponse.json(
            { error: "ایجاد محصول با خطا مواجه شد." },
            { status: 500, headers: NO_STORE_HEADERS },
        );
    }
}

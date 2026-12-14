import { NextResponse } from "next/server";

import { categoryApiCreateSchema } from "@/features/admin/catalog-types";
import {
    NO_STORE_HEADERS,
    requireCatalogManager,
    requireCatalogOrPricesManager,
    serializeAdminCategory,
} from "@/lib/admin/catalog-server";
import { recordAuditLog } from "@/lib/audit/log-activity";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

export async function GET() {
    const auth = await requireCatalogOrPricesManager();
    if ("errorResponse" in auth) return auth.errorResponse;

    try {
        const categories = await prisma.product_categories.findMany({
            include: {
                _count: { select: { products: true } },
            },
            orderBy: { id: "asc" },
        });

        return NextResponse.json(
            { categories: categories.map(serializeAdminCategory) },
            { headers: NO_STORE_HEADERS },
        );
    } catch (error) {
        console.error("[GET /api/admin/categories]", error);
        return NextResponse.json(
            { error: "دریافت لیست دسته‌بندی‌ها با خطا مواجه شد." },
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

    const parsed = categoryApiCreateSchema.safeParse(body);
    if (!parsed.success) {
        return NextResponse.json(
            {
                error: "اطلاعات دسته‌بندی معتبر نیست.",
                issues: parsed.error.flatten().fieldErrors,
            },
            { status: 400, headers: NO_STORE_HEADERS },
        );
    }

    const input = parsed.data;
    const normalizedSlug = input.slug.toLowerCase();

    try {
        const existingSlug = await prisma.product_categories.findUnique({
            where: { slug: normalizedSlug },
            select: { id: true },
        });

        if (existingSlug) {
            return NextResponse.json(
                { error: "دسته‌بندی با این اسلاگ قبلا ثبت شده است." },
                { status: 409, headers: NO_STORE_HEADERS },
            );
        }

        const created = await prisma.product_categories.create({
            data: {
                name: input.name,
                slug: normalizedSlug,
                description: input.description?.trim() || null,
                is_active: input.is_active,
            },
            include: {
                _count: { select: { products: true } },
            },
        });

        await recordAuditLog({
            actor: auth.actor,
            action: "CATEGORY_CREATED",
            resource: "categories",
            resourceId: created.id,
            summary: `ایجاد دسته‌بندی جدید «${created.name}» (${created.slug})`,
            details: { slug: created.slug },
            request,
            severity: "INFO",
        });

        return NextResponse.json(
            { category: serializeAdminCategory(created) },
            { status: 201, headers: NO_STORE_HEADERS },
        );
    } catch (error) {
        console.error("[POST /api/admin/categories]", error);
        return NextResponse.json(
            { error: "ایجاد دسته‌بندی با خطا مواجه شد." },
            { status: 500, headers: NO_STORE_HEADERS },
        );
    }
}

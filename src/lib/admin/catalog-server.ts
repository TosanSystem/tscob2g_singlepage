import "server-only";

import { NextResponse } from "next/server";

import type { box_grades_code, box_sizes_code } from "@/../generated/prisma/client";
import type {
    AdminBoxRow,
    AdminCategoryRow,
    AdminProductRow,
} from "@/features/admin/catalog-types";
import type { AuthActor } from "@/features/auth/types";
import { getAuthenticatedActor, hasPermission } from "@/lib/auth/access-control";

export const NO_STORE_HEADERS = { "Cache-Control": "no-store" } as const;

export async function requireCatalogManager(): Promise<
    { actor: AuthActor } | { errorResponse: NextResponse }
> {
    const actor = await getAuthenticatedActor();
    if (!actor) {
        return {
            errorResponse: NextResponse.json(
                { error: "احراز هویت الزامی است." },
                { status: 401, headers: NO_STORE_HEADERS },
            ),
        };
    }

    if (!hasPermission(actor, "catalog:manage")) {
        return {
            errorResponse: NextResponse.json(
                { error: "شما مجوز مدیریت محصولات و جعبه‌ها را ندارید." },
                { status: 403, headers: NO_STORE_HEADERS },
            ),
        };
    }

    return { actor };
}

export async function requireCatalogOrPricesManager(): Promise<
    | {
          actor: AuthActor;
          canManageCatalog: boolean;
          canManagePrices: boolean;
      }
    | { errorResponse: NextResponse }
> {
    const actor = await getAuthenticatedActor();
    if (!actor) {
        return {
            errorResponse: NextResponse.json(
                { error: "احراز هویت الزامی است." },
                { status: 401, headers: NO_STORE_HEADERS },
            ),
        };
    }

    const canManageCatalog = hasPermission(actor, "catalog:manage");
    const canManagePrices =
        canManageCatalog || hasPermission(actor, "prices:manage");

    if (!canManagePrices) {
        return {
            errorResponse: NextResponse.json(
                { error: "شما مجوز دسترسی به مدیریت کاتالوگ یا قیمت‌ها را ندارید." },
                { status: 403, headers: NO_STORE_HEADERS },
            ),
        };
    }

    return { actor, canManageCatalog, canManagePrices };
}

export function serializeAdminProduct(raw: {
    id: number;
    category_id: number;
    sku: string;
    name: string;
    description: string | null;
    price: number;
    image_url: string | null;
    is_active: boolean;
    product_categories: { name: string };
}): AdminProductRow {
    return {
        id: raw.id,
        category_id: raw.category_id,
        sku: raw.sku,
        name: raw.name,
        description: raw.description,
        price: raw.price,
        image_url: raw.image_url,
        is_active: raw.is_active,
        category_name: raw.product_categories.name,
    };
}

export function serializeAdminCategory(raw: {
    id: number;
    name: string;
    slug: string;
    description: string | null;
    is_active: boolean;
    _count: { products: number };
}): AdminCategoryRow {
    return {
        id: raw.id,
        name: raw.name,
        slug: raw.slug,
        description: raw.description,
        is_active: raw.is_active,
        productCount: raw._count.products,
    };
}

const GRADE_DISPLAY_ORDER = ["NORMAL", "C", "B", "A"];

export function serializeAdminBox(raw: {
    id: number;
    code: box_sizes_code;
    name: string;
    _count: { gift_requests: number };
    box_grades: Array<{
        id: number;
        box_size_id: number;
        grade: box_grades_code;
        label: string;
        price: number;
    }>;
}): AdminBoxRow {
    const sortedGrades = [...raw.box_grades].sort(
        (a, b) =>
            GRADE_DISPLAY_ORDER.indexOf(a.grade) -
            GRADE_DISPLAY_ORDER.indexOf(b.grade),
    );

    return {
        id: raw.id,
        code: raw.code,
        name: raw.name,
        requestCount: raw._count.gift_requests,
        box_grades: sortedGrades,
    };
}

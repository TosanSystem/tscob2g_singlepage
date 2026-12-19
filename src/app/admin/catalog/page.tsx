import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { CatalogManager } from "@/components/admin/catalog/catalog-manager";

export const metadata: Metadata = {
    title: "مدیریت محصولات، قیمت‌ها و جعبه‌ها",
};
import {
    serializeAdminBox,
    serializeAdminCategory,
    serializeAdminProduct,
} from "@/lib/admin/catalog-server";
import {
    canAccessCatalog,
    getAuthenticatedActor,
    hasPermission,
} from "@/lib/auth/access-control";
import { prisma } from "@/lib/prisma";

const SIZE_ORDER = ["S", "M", "L"];

export default async function AdminCatalogPage() {
    const actor = await getAuthenticatedActor();

    if (!actor) {
        redirect("/login");
    }

    if (!canAccessCatalog(actor)) {
        redirect("/admin");
    }

    const canManageCatalog = hasPermission(actor, "catalog:manage");
    const canManagePrices =
        canManageCatalog || hasPermission(actor, "prices:manage");

    const [products, categories, boxes] = await Promise.all([
        prisma.products.findMany({
            include: {
                product_categories: { select: { name: true } },
            },
            orderBy: [{ category_id: "asc" }, { id: "asc" }],
        }),
        prisma.product_categories.findMany({
            include: {
                _count: { select: { products: true } },
            },
            orderBy: { id: "asc" },
        }),
        prisma.box_sizes.findMany({
            include: {
                box_grades: { orderBy: { id: "asc" } },
                _count: { select: { gift_requests: true } },
            },
            orderBy: { id: "asc" },
        }),
    ]);

    const sortedBoxes = [...boxes]
        .sort((a, b) => SIZE_ORDER.indexOf(a.code) - SIZE_ORDER.indexOf(b.code))
        .map(serializeAdminBox);

    return (
        <CatalogManager
            initialProducts={products.map(serializeAdminProduct)}
            initialCategories={categories.map(serializeAdminCategory)}
            initialBoxes={sortedBoxes}
            canManageCatalog={canManageCatalog}
            canManagePrices={canManagePrices}
        />
    );
}

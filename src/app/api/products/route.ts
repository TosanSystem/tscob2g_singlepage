import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

export async function GET() {
    try {
        const [products, categories] = await Promise.all([
            prisma.products.findMany({
                where: {
                    is_active: true,
                },
                include: {
                    product_categories: true,
                },
                orderBy: [{ category_id: "asc" }, { name: "asc" }],
            }),

            prisma.product_categories.findMany({
                where: {
                    is_active: true,
                },
                include: {
                    _count: {
                        select: {
                            products: {
                                where: {
                                    is_active: true,
                                },
                            },
                        },
                    },
                },
                orderBy: {
                    id: "asc",
                },
            }),
        ]);

        return NextResponse.json({
            products,
            categories,
        });
    } catch (error) {
        console.error("[GET /api/products]", error);

        return NextResponse.json(
            { error: "دریافت محصولات با خطا مواجه شد." },
            { status: 503 },
        );
    }
}

import { NextResponse } from "next/server";
import { z } from "zod";

import { configurationSchema } from "@/features/gift-configurator/schemas/configuration-schema";
import { getBoxProductLimit } from "@/features/gift-configurator/types";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

const updateSchema = configurationSchema.extend({
    boxId: z.coerce.number().int().positive(),

    selections: z
        .array(
            z.object({
                productId: z.coerce.number().int().positive(),
                quantity: z.number().int().min(1).max(8),
            }),
        )
        .min(1)
        .max(8),
});

const paramsSchema = z.object({
    id: z.coerce.number().int().positive(),
});

type RouteContext = {
    params: Promise<{ id: string }>;
};

// GET: Retrieve a gift request
export async function GET(_request: Request, { params }: RouteContext) {
    const parsedParams = paramsSchema.safeParse(await params);

    if (!parsedParams.success) {
        return NextResponse.json(
            { error: "شناسه سفارش معتبر نیست." },
            { status: 400 },
        );
    }

    const { id } = parsedParams.data;

    try {
        const configuration = await prisma.gift_requests.findUnique({
            where: { id },
            include: {
                companies: true,
                box_sizes: true,
                gift_request_items: {
                    include: {
                        products: {
                            include: {
                                product_categories: true,
                            },
                        },
                    },
                },
                request_history: {
                    orderBy: {
                        created_at: "desc",
                    },
                },
            },
        });

        if (!configuration) {
            return NextResponse.json(
                { error: "سفارشی با این شناسه پیدا نشد." },
                { status: 404 },
            );
        }

        return NextResponse.json({ configuration });
    } catch (error) {
        console.error("[GET /api/configurations/:id]", error);

        return NextResponse.json(
            { error: "دریافت سفارش با خطا مواجه شد." },
            { status: 500 },
        );
    }
}

// PATCH: Update a gift request
export async function PATCH(request: Request, { params }: RouteContext) {
    const parsedParams = paramsSchema.safeParse(await params);

    if (!parsedParams.success) {
        return NextResponse.json(
            { error: "شناسه سفارش معتبر نیست." },
            { status: 400 },
        );
    }

    const { id } = parsedParams.data;

    // 1. Parse JSON
    let body: unknown;

    try {
        body = await request.json();
    } catch {
        return NextResponse.json(
            { error: "بدنه درخواست JSON معتبر نیست." },
            { status: 400 },
        );
    }

    // 2. Validate request
    const parsed = updateSchema.safeParse(body);

    if (!parsed.success) {
        return NextResponse.json(
            {
                error: "اطلاعات فرم معتبر نیست.",
                issues: parsed.error.flatten().fieldErrors,
            },
            { status: 400 },
        );
    }

    const input = parsed.data;

    // 3. Validate IDs
    const boxId = input.boxId;

    const productIds = input.selections.map((item) => item.productId);
    if (
        !Number.isSafeInteger(boxId) ||
        boxId <= 0 ||
        productIds.some(
            (productId) => !Number.isSafeInteger(productId) || productId <= 0,
        )
    ) {
        return NextResponse.json(
            { error: "شناسه جعبه یا محصولات معتبر نیست." },
            { status: 400 },
        );
    }

    // 4. Prevent duplicate products
    if (new Set(productIds).size !== productIds.length) {
        return NextResponse.json(
            { error: "محصول تکراری در انتخاب‌ها وجود دارد." },
            { status: 400 },
        );
    }

    try {
        // 5. Fetch existing request, box and products
        const [existing, box, products] = await Promise.all([
            prisma.gift_requests.findUnique({
                where: { id },
            }),

            prisma.box_sizes.findUnique({
                where: { id: boxId },
            }),

            prisma.products.findMany({
                where: {
                    id: { in: productIds },
                    is_active: true,
                },
            }),
        ]);

        if (!existing) {
            return NextResponse.json(
                { error: "سفارشی با این شناسه پیدا نشد." },
                { status: 404 },
            );
        }

        // 6. Prevent editing completed or cancelled requests
        if (
            existing.status === "DELIVERED" ||
            existing.status === "CANCELLED"
        ) {
            return NextResponse.json(
                { error: "امکان ویرایش این سفارش وجود ندارد." },
                { status: 400 },
            );
        }

        if (!box || products.length !== productIds.length) {
            return NextResponse.json(
                { error: "جعبه یا یکی از محصولات معتبر نیست." },
                { status: 400 },
            );
        }

        // 7. Validate box capacity
        const selectedProductCount = input.selections.reduce(
            (sum, item) => sum + item.quantity,
            0,
        );

        if (selectedProductCount > getBoxProductLimit(box.code)) {
            return NextResponse.json(
                { error: "تعداد محصولات از ظرفیت جعبه بیشتر است." },
                { status: 400 },
            );
        }

        // 8. Update request transactionally
        const configuration = await prisma.$transaction(async (tx) => {
            const updatedRequest = await tx.gift_requests.update({
                where: { id },
                data: {
                    company_name_snapshot: input.companyName,
                    contact_name: input.contactName,
                    contact_job_title: input.jobTitle,
                    contact_phone: input.phone,
                    visitor_requests: input.requests,

                    box_size_id: box.id,

                    gift_request_items: {
                        deleteMany: {},
                        create: input.selections.map((selection) => {
                            const product = products.find(
                                (item) => item.id === selection.productId,
                            )!;

                            return {
                                product_id: product.id,
                                product_name_snapshot: product.name,
                                sku_snapshot: product.sku,
                                quantity: selection.quantity,
                            };
                        }),
                    },
                },
                include: {
                    companies: true,
                    box_sizes: true,
                    gift_request_items: true,
                },
            });

            // Record the update in request history
            await tx.request_history.create({
                data: {
                    gift_request_id: id,
                    description:
                        "اطلاعات سفارش و محصولات انتخاب‌شده به‌روزرسانی شد.",
                },
            });

            return updatedRequest;
        });

        return NextResponse.json({ configuration });
    } catch (error) {
        console.error("[PATCH /api/configurations/:id]", error);

        return NextResponse.json(
            { error: "به‌روزرسانی سفارش انجام نشد." },
            { status: 500 },
        );
    }
}

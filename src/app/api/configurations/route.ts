import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { z } from "zod";

import { configurationSchema } from "@/features/gift-configurator/schemas/configuration-schema";
import { getBoxProductLimit } from "@/features/gift-configurator/types";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

const requestSchema = configurationSchema.extend({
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

const SIZE_ORDER = ["S", "M", "L"];

function generateTrackingCode() {
    const year = new Date().getFullYear();
    const uniqueId = randomUUID()
        .replaceAll("-", "")
        .slice(0, 12)
        .toUpperCase();

    return `TSCO-${year}-${uniqueId}`;
}

export async function POST(request: Request) {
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
    const parsed = requestSchema.safeParse(body);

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
    const boxId = Number(input.boxId);

    const productIds = input.selections.map((item) => Number(item.productId));

    if (
        !Number.isSafeInteger(boxId) ||
        boxId <= 0 ||
        productIds.some((id) => !Number.isSafeInteger(id) || id <= 0)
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

    // 5. Validate total product quantity
    try {
        const selectedProductCount = input.selections.reduce(
            (sum, item) => sum + item.quantity,
            0,
        );

        // 6. Fetch box and products
        const [box, products] = await Promise.all([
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

        if (!box) {
            return NextResponse.json(
                { error: "جعبه انتخاب‌شده پیدا نشد." },
                { status: 404 },
            );
        }

        if (selectedProductCount > getBoxProductLimit(box.code)) {
            return NextResponse.json(
                { error: "تعداد محصولات از ظرفیت جعبه بیشتر است." },
                { status: 400 },
            );
        }

        if (products.length !== productIds.length) {
            return NextResponse.json(
                { error: "یکی از محصولات انتخاب‌شده معتبر نیست." },
                { status: 400 },
            );
        }

        // 7. Create company and gift request transactionally
        const configuration = await prisma.$transaction(async (tx) => {
            // Find existing company or register a new one
            let company = await tx.companies.findFirst({
                where: {
                    company_name: input.companyName,
                },
            });

            if (!company) {
                company = await tx.companies.create({
                    data: {
                        company_name: input.companyName,
                    },
                });
            }

            // Create gift request and its selected products
            const giftRequest = await tx.gift_requests.create({
                data: {
                    tracking_code: generateTrackingCode(),

                    company_id: company.id,
                    box_size_id: box.id,

                    company_name_snapshot: input.companyName,
                    contact_name: input.contactName,
                    contact_job_title: input.jobTitle,
                    contact_phone: input.phone,
                    visitor_requests: input.requests,

                    gift_request_items: {
                        create: input.selections.map((selection) => {
                            const product = products.find(
                                (item) =>
                                    item.id === Number(selection.productId),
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

            return giftRequest;
        });

        // 8. Return successful response
        return NextResponse.json({ configuration }, { status: 201 });
    } catch (error) {
        console.error("[POST /api/configurations]", error);

        return NextResponse.json(
            {
                error: "ثبت درخواست انجام نشد. لطفا دوباره تلاش کنید.",
            },
            { status: 500 },
        );
    }
}

import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { z } from "zod";

import { configurationSchema } from "@/features/gift-configurator/schemas/configuration-schema";
import { BOX_GRADE_CODES } from "@/features/gift-configurator/pricing";
import { getBoxProductLimit } from "@/features/gift-configurator/types";
import { recordAuditLog } from "@/lib/audit/log-activity";
import { sendGiftRequestToTimyar } from "@/lib/erp/timyar";
import { prisma } from "@/lib/prisma";
import { sendOrderConfirmationSms } from "@/lib/sms/mehrafraz";

export const runtime = "nodejs";

const requestSchema = configurationSchema.extend({
    boxId: z.coerce.number().int().positive(),
    boxGrade: z.enum(BOX_GRADE_CODES).default("NORMAL"),

    selections: z
        .array(
            z.object({
                productId: z.coerce.number().int().positive(),
                quantity: z.literal(1).default(1),
            }),
        )
        .min(1)
        .max(5),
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
                include: {
                    box_grades: true,
                },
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

        const matchedGrade = box.box_grades.find(
            (g) => g.grade === input.boxGrade,
        );
        const boxPriceSnapshot = matchedGrade?.price ?? 0;
        const productsTotal = products.reduce(
            (sum, product) => sum + product.price,
            0,
        );
        const totalPriceSnapshot = boxPriceSnapshot + productsTotal;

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
                    box_grade: input.boxGrade,
                    box_price_snapshot: boxPriceSnapshot,
                    total_price_snapshot: totalPriceSnapshot,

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
                                unit_price_snapshot: product.price,
                                quantity: 1,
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

            const managerRoles = await tx.roles.findMany({
                where: {
                    OR: [
                        { name: "owner" },
                        {
                            role_permissions: {
                                some: {
                                    permissions: {
                                        code: "gift_requests:read_all",
                                    },
                                },
                            },
                        },
                    ],
                },
                select: { id: true },
            });

            if (managerRoles.length > 0) {
                await tx.notifications.createMany({
                    data: managerRoles.map((role) => ({
                        target_role_id: role.id,
                        gift_request_id: giftRequest.id,
                        type: "NEW_REQUEST",
                        title: "درخواست هدیه جدید ثبت شد",
                        description: `${input.contactName} از ${input.companyName} درخواست جدید ثبت کرد.`,
                        link_url: `/admin/requests?q=${giftRequest.tracking_code}`,
                    })),
                });
            }

            return giftRequest;
        });

        // 8. Return successful response
        await recordAuditLog({
            actorUsername: input.contactName,
            actorName: input.contactName,
            actorRole: "visitor",
            action: "GIFT_REQUEST_SUBMITTED",
            resource: "gift_requests",
            resourceId: configuration.id,
            summary: `ثبت درخواست هدیه جدید ${configuration.tracking_code} برای شرکت «${input.companyName}»`,
            details: {
                trackingCode: configuration.tracking_code,
                companyName: input.companyName,
                boxCode: box.code,
                boxGrade: input.boxGrade,
                totalPriceSnapshot,
                itemCount: products.length,
            },
            request,
            severity: "INFO",
        });

        const [smsResult, timyarResult] = await Promise.all([
            sendOrderConfirmationSms({
                requestId: configuration.id,
                phone: input.phone,
                contactName: input.contactName,
                companyName: input.companyName,
                trackingCode: configuration.tracking_code,
                boxName: box.name,
                boxCode: box.code,
                boxGrade: input.boxGrade,
            }),
            sendGiftRequestToTimyar({
                requestId: configuration.id,
                trackingCode: configuration.tracking_code,
                submittedAt: configuration.submitted_at,
                customerName: configuration.contact_name,
                companyName: configuration.company_name_snapshot,
                phone: configuration.contact_phone,
                boxName: box.name,
                boxSizeCode: box.code,
                boxGradeCode: input.boxGrade,
                boxGradePrice: boxPriceSnapshot,
                estimatedTotalPrice: totalPriceSnapshot,
                items: configuration.gift_request_items.map((item) => ({
                    name: item.product_name_snapshot,
                    systemCode: item.sku_snapshot,
                    price: item.unit_price_snapshot,
                })),
            }),
        ]);

        if (smsResult.status === "sent") {
            await recordAuditLog({
                actorUsername: input.contactName,
                actorName: input.contactName,
                actorRole: "visitor",
                action: "SMS_CONFIRMATION_SENT",
                resource: "sms",
                resourceId: configuration.id,
                summary: `ارسال پیامک تاییدیه ${configuration.tracking_code} به شماره ${smsResult.mobile}`,
                details: {
                    trackingCode: configuration.tracking_code,
                    mobile: smsResult.mobile,
                    returnCodes: smsResult.returnCodes,
                },
                request,
                severity: "INFO",
            });
        } else if (smsResult.status === "failed") {
            console.error("[SMS] Failed to send confirmation:", smsResult);
            await recordAuditLog({
                actorUsername: input.contactName,
                actorName: input.contactName,
                actorRole: "visitor",
                action: "SMS_CONFIRMATION_FAILED",
                resource: "sms",
                resourceId: configuration.id,
                summary: `خطا در ارسال پیامک تاییدیه ${configuration.tracking_code} به شماره ${smsResult.mobile}`,
                details: {
                    trackingCode: configuration.tracking_code,
                    mobile: smsResult.mobile,
                    gatewayStatus: smsResult.gatewayStatus ?? null,
                    error: smsResult.error,
                },
                request,
                severity: "WARNING",
            });
        }

        if (timyarResult.status === "sent") {
            await recordAuditLog({
                actorUsername: input.contactName,
                actorName: input.contactName,
                actorRole: "visitor",
                action: "ERP_TIMYAR_SYNCED",
                resource: "erp",
                resourceId: configuration.id,
                summary: `ارسال موفق درخواست ${configuration.tracking_code} به API تیمیار`,
                details: {
                    trackingCode: configuration.tracking_code,
                    httpStatus: timyarResult.httpStatus,
                    responsePreview: timyarResult.responsePreview,
                },
                request,
                severity: "INFO",
            });
        } else if (timyarResult.status === "failed") {
            console.error(
                "[Timyar ERP] Failed to sync gift request:",
                timyarResult,
            );
            await recordAuditLog({
                actorUsername: input.contactName,
                actorName: input.contactName,
                actorRole: "visitor",
                action: "ERP_TIMYAR_FAILED",
                resource: "erp",
                resourceId: configuration.id,
                summary: `خطا در ارسال درخواست ${configuration.tracking_code} به API تیمیار`,
                details: {
                    trackingCode: configuration.tracking_code,
                    httpStatus: timyarResult.httpStatus ?? null,
                    error: timyarResult.error,
                },
                request,
                severity: "WARNING",
            });
        }

        return NextResponse.json(
            {
                configuration,
                sms: {
                    sent: smsResult.sent,
                    status: smsResult.status,
                },
                erp: {
                    sent: timyarResult.sent,
                    status: timyarResult.status,
                },
            },
            { status: 201 },
        );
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

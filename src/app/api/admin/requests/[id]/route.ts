import { NextResponse } from "next/server";
import { z } from "zod";

import { gift_requests_status, Prisma } from "@/../generated/prisma/client";
import { VISITOR_REQUEST_OPTIONS } from "@/features/gift-configurator/types";
import {
    buildGiftRequestScopeWhere,
    canEditAttribute,
    canReadAttribute,
    canReadGiftRequests,
    getAuthenticatedActor,
    hasPermission,
} from "@/lib/auth/access-control";
import { recordAuditLog } from "@/lib/audit/log-activity";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

const paramsSchema = z.object({
    id: z.coerce.number().int().positive(),
});

const visitorRequestValues = VISITOR_REQUEST_OPTIONS.map((o) => o.value) as [
    (typeof VISITOR_REQUEST_OPTIONS)[number]["value"],
    ...(typeof VISITOR_REQUEST_OPTIONS)[number]["value"][],
];

const patchSchema = z.object({
    status: z.nativeEnum(gift_requests_status).optional(),
    contact_name: z.string().trim().min(2).max(150).optional(),
    contact_job_title: z.string().trim().max(150).nullable().optional(),
    contact_phone: z.string().trim().min(7).max(30).optional(),
    company_name_snapshot: z.string().trim().min(2).max(255).optional(),
    box_size_id: z.coerce.number().int().positive().optional(),
    customer_notes: z.string().trim().max(2000).nullable().optional(),
    visitor_requests: z.array(z.enum(visitorRequestValues)).optional(),
});

type RouteContext = {
    params: Promise<{ id: string }>;
};

const STATUS_PERSIAN_LABELS: Record<gift_requests_status, string> = {
    AWAITING_CONFIRMATION: "در انتظار تایید",
    CONFIRMED: "تایید شده",
    PREPARING: "در حال آماده‌سازی",
    READY_FOR_DELIVERY: "آماده ارسال",
    DELIVERED: "تحویل شده",
    CANCELLED: "لغو شده",
};

export async function GET(_request: Request, { params }: RouteContext) {
    const actor = await getAuthenticatedActor();
    if (!actor) {
        return NextResponse.json(
            { error: "احراز هویت الزامی است." },
            { status: 401 },
        );
    }

    if (!canReadGiftRequests(actor)) {
        return NextResponse.json(
            { error: "دسترسی به مشاهده درخواست مجاز نیست." },
            { status: 403 },
        );
    }

    const parsedParams = paramsSchema.safeParse(await params);
    if (!parsedParams.success) {
        return NextResponse.json(
            { error: "شناسه درخواست معتبر نیست." },
            { status: 400 },
        );
    }

    const { id } = parsedParams.data;
    const scopeWhere = buildGiftRequestScopeWhere(actor);

    try {
        const requestRecord = await prisma.gift_requests.findFirst({
            where: {
                AND: [{ id }, scopeWhere],
            },
            include: {
                box_sizes: true,
                companies: true,
                gift_request_items: {
                    include: {
                        products: {
                            select: {
                                image_url: true,
                            },
                        },
                    },
                },
                request_history: {
                    orderBy: { created_at: "desc" },
                },
            },
        });

        if (!requestRecord) {
            return NextResponse.json(
                { error: "درخواست پیدا نشد یا دسترسی ندارید." },
                { status: 404 },
            );
        }

        const sanitizedRequest = {
            ...requestRecord,
            contact_name: canReadAttribute(
                actor,
                "gift_requests",
                "contact_name",
            )
                ? requestRecord.contact_name
                : "",
            contact_job_title: canReadAttribute(
                actor,
                "gift_requests",
                "contact_job_title",
            )
                ? requestRecord.contact_job_title
                : null,
            contact_phone: canReadAttribute(
                actor,
                "gift_requests",
                "contact_phone",
            )
                ? requestRecord.contact_phone
                : "",
            company_name_snapshot: canReadAttribute(
                actor,
                "gift_requests",
                "company_name_snapshot",
            )
                ? requestRecord.company_name_snapshot
                : "",
            customer_notes: canReadAttribute(
                actor,
                "gift_requests",
                "customer_notes",
            )
                ? requestRecord.customer_notes
                : null,
            visitor_requests: canReadAttribute(
                actor,
                "gift_requests",
                "visitor_requests",
            )
                ? requestRecord.visitor_requests
                : [],
        };

        return NextResponse.json(
            { request: sanitizedRequest },
            { headers: { "Cache-Control": "no-store" } },
        );
    } catch (error) {
        console.error("[GET /api/admin/requests/:id]", error);
        return NextResponse.json(
            { error: "دریافت جزئیات درخواست با خطا مواجه شد." },
            { status: 500 },
        );
    }
}

export async function PATCH(request: Request, { params }: RouteContext) {
    const actor = await getAuthenticatedActor();
    if (!actor) {
        return NextResponse.json(
            { error: "احراز هویت الزامی است." },
            { status: 401 },
        );
    }

    if (!hasPermission(actor, "gift_requests:update")) {
        return NextResponse.json(
            { error: "شما مجوز ویرایش درخواست‌ها را ندارید." },
            { status: 403 },
        );
    }

    const parsedParams = paramsSchema.safeParse(await params);
    if (!parsedParams.success) {
        return NextResponse.json(
            { error: "شناسه درخواست معتبر نیست." },
            { status: 400 },
        );
    }

    let body: unknown;
    try {
        body = await request.json();
    } catch {
        return NextResponse.json(
            { error: "بدنه درخواست JSON معتبر نیست." },
            { status: 400 },
        );
    }

    const parsed = patchSchema.safeParse(body);
    if (!parsed.success) {
        return NextResponse.json(
            {
                error: "اطلاعات ارسال‌شده معتبر نیست.",
                issues: parsed.error.flatten().fieldErrors,
            },
            { status: 400 },
        );
    }

    const input = parsed.data;
    const providedFields = Object.entries(input).filter(
        ([, value]) => value !== undefined,
    );

    if (providedFields.length === 0) {
        return NextResponse.json(
            { error: "هیچ فیلدی برای به‌روزرسانی ارسال نشده است." },
            { status: 400 },
        );
    }

    // Enforce DB-stored per-attribute RBAC+ABAC permissions
    for (const [field] of providedFields) {
        if (!canEditAttribute(actor, "gift_requests", field)) {
            return NextResponse.json(
                {
                    error: `نقش شما مجوز ویرایش فیلد «${field}» را ندارد.`,
                },
                { status: 403 },
            );
        }
    }

    const { id } = parsedParams.data;
    const scopeWhere = buildGiftRequestScopeWhere(actor);

    try {
        const existing = await prisma.gift_requests.findFirst({
            where: {
                AND: [{ id }, scopeWhere],
            },
            select: {
                id: true,
                tracking_code: true,
                status: true,
                company_id: true,
                assigned_to_user_id: true,
                confirmed_at: true,
                delivered_at: true,
            },
        });

        if (!existing) {
            return NextResponse.json(
                { error: "درخواست پیدا نشد یا دسترسی ندارید." },
                { status: 404 },
            );
        }

        if (input.box_size_id !== undefined) {
            const box = await prisma.box_sizes.findUnique({
                where: { id: input.box_size_id },
                select: { id: true },
            });
            if (!box) {
                return NextResponse.json(
                    { error: "جعبه انتخاب‌شده معتبر نیست." },
                    { status: 400 },
                );
            }
        }

        const updateData: Prisma.gift_requestsUncheckedUpdateInput = {
            updated_at: new Date(),
        };

        if (input.status !== undefined) updateData.status = input.status;
        if (input.contact_name !== undefined)
            updateData.contact_name = input.contact_name;
        if (input.contact_job_title !== undefined)
            updateData.contact_job_title = input.contact_job_title || null;
        if (input.contact_phone !== undefined)
            updateData.contact_phone = input.contact_phone;
        if (input.company_name_snapshot !== undefined)
            updateData.company_name_snapshot = input.company_name_snapshot;
        if (input.box_size_id !== undefined)
            updateData.box_size_id = input.box_size_id;
        if (input.customer_notes !== undefined)
            updateData.customer_notes = input.customer_notes || null;
        if (input.visitor_requests !== undefined)
            updateData.visitor_requests = input.visitor_requests;

        const statusChanged =
            input.status !== undefined && input.status !== existing.status;

        if (input.status === "CONFIRMED" && !existing.confirmed_at) {
            updateData.confirmed_at = new Date();
            updateData.confirmed_by_user_id = actor.id;
        }
        if (input.status === "DELIVERED" && !existing.delivered_at) {
            updateData.delivered_at = new Date();
        }

        const updated = await prisma.$transaction(async (tx) => {
            const record = await tx.gift_requests.update({
                where: { id },
                data: updateData,
                include: {
                    box_sizes: true,
                    companies: true,
                    gift_request_items: {
                        include: {
                            products: {
                                select: { image_url: true },
                            },
                        },
                    },
                    request_history: {
                        orderBy: { created_at: "desc" },
                    },
                },
            });

            const actorDisplay =
                `${actor.firstName} ${actor.lastName}`.trim() || actor.username;
            const historyDescription = statusChanged
                ? `وضعیت سفارش از «${STATUS_PERSIAN_LABELS[existing.status]}» به «${STATUS_PERSIAN_LABELS[input.status!]}» توسط ${actorDisplay} تغییر یافت.`
                : `اطلاعات درخواست توسط ${actorDisplay} ویرایش شد.`;

            await tx.request_history.create({
                data: {
                    gift_request_id: id,
                    description: historyDescription,
                },
            });

            if (statusChanged && input.status) {
                const companyUsers = await tx.users.findMany({
                    where: {
                        company_id: existing.company_id,
                        is_active: true,
                        id: { not: actor.id },
                    },
                    select: { id: true },
                });

                if (companyUsers.length > 0) {
                    await tx.notifications.createMany({
                        data: companyUsers.map((u) => ({
                            user_id: u.id,
                            gift_request_id: id,
                            type: "STATUS_CHANGE",
                            title: `تغییر وضعیت سفارش ${existing.tracking_code}`,
                            description: `وضعیت درخواست به «${STATUS_PERSIAN_LABELS[input.status!]}» تغییر یافت.`,
                            link_url: `/admin/requests?q=${existing.tracking_code}`,
                        })),
                    });
                }
            }

            return record;
        });

        await recordAuditLog({
            actor,
            action: statusChanged
                ? "GIFT_REQUEST_STATUS_CHANGED"
                : "GIFT_REQUEST_UPDATED",
            resource: "gift_requests",
            resourceId: id,
            summary: statusChanged
                ? `تغییر وضعیت درخواست ${existing.tracking_code} از ${STATUS_PERSIAN_LABELS[existing.status]} به ${STATUS_PERSIAN_LABELS[input.status!]}`
                : `ویرایش اطلاعات درخواست ${existing.tracking_code}`,
            details: {
                trackingCode: existing.tracking_code,
                updatedFields: providedFields.map(([field]) => field),
                previousStatus: existing.status,
                nextStatus: input.status ?? existing.status,
            },
            request,
            severity: "INFO",
        });

        return NextResponse.json(
            { request: updated },
            { headers: { "Cache-Control": "no-store" } },
        );
    } catch (error) {
        console.error("[PATCH /api/admin/requests/:id]", error);
        return NextResponse.json(
            { error: "به‌روزرسانی درخواست انجام نشد." },
            { status: 500 },
        );
    }
}

export async function DELETE(request: Request, { params }: RouteContext) {
    const actor = await getAuthenticatedActor();
    if (!actor) {
        return NextResponse.json(
            { error: "احراز هویت الزامی است." },
            { status: 401 },
        );
    }

    if (!hasPermission(actor, "gift_requests:delete")) {
        return NextResponse.json(
            { error: "شما مجوز حذف درخواست‌ها را ندارید." },
            { status: 403 },
        );
    }

    const parsedParams = paramsSchema.safeParse(await params);
    if (!parsedParams.success) {
        return NextResponse.json(
            { error: "شناسه درخواست معتبر نیست." },
            { status: 400 },
        );
    }

    const { id } = parsedParams.data;
    const scopeWhere = buildGiftRequestScopeWhere(actor);

    try {
        const existing = await prisma.gift_requests.findFirst({
            where: {
                AND: [{ id }, scopeWhere],
            },
            select: { id: true },
        });

        if (!existing) {
            return NextResponse.json(
                { error: "درخواست پیدا نشد یا دسترسی ندارید." },
                { status: 404 },
            );
        }

        const existingDetails = await prisma.gift_requests.findUnique({
            where: { id },
            select: { tracking_code: true, company_name_snapshot: true },
        });

        await prisma.$transaction(async (tx) => {
            await tx.gift_request_items.deleteMany({
                where: { gift_request_id: id },
            });
            await tx.request_history.deleteMany({
                where: { gift_request_id: id },
            });
            await tx.gift_requests.delete({
                where: { id },
            });
        });

        await recordAuditLog({
            actor,
            action: "GIFT_REQUEST_DELETED",
            resource: "gift_requests",
            resourceId: id,
            summary: `حذف درخواست هدیه ${existingDetails?.tracking_code ?? id}`,
            details: existingDetails ?? undefined,
            request,
            severity: "WARNING",
        });

        return NextResponse.json(
            { ok: true },
            { headers: { "Cache-Control": "no-store" } },
        );
    } catch (error) {
        console.error("[DELETE /api/admin/requests/:id]", error);
        return NextResponse.json(
            { error: "حذف درخواست انجام نشد." },
            { status: 500 },
        );
    }
}

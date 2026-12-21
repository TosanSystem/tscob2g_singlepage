import { NextResponse } from "next/server";
import { z } from "zod";

import { recordAuditLog } from "@/lib/audit/log-activity";
import {
    buildGiftRequestScopeWhere,
    canReadGiftRequests,
    getAuthenticatedActor,
    hasPermission,
} from "@/lib/auth/access-control";
import {
    buildTimyarGiftRequestPayload,
    sendGiftRequestToTimyar,
    type TimyarGiftRequestInput,
} from "@/lib/erp/timyar";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

const paramsSchema = z.object({
    id: z.coerce.number().int().positive(),
});

type RouteContext = {
    params: Promise<{ id: string }>;
};

export type TimyarLastSyncInfo = {
    status: "sent" | "failed";
    syncedAt: string | null;
    httpStatus: number | null;
    error: string | null;
    responsePreview: string | null;
    triggeredBy: string;
    manualTrigger: boolean;
};

async function loadScopedTimyarInput(
    id: number,
    actor: NonNullable<Awaited<ReturnType<typeof getAuthenticatedActor>>>,
): Promise<TimyarGiftRequestInput | null> {
    const scopeWhere = buildGiftRequestScopeWhere(actor);

    const record = await prisma.gift_requests.findFirst({
        where: {
            AND: [{ id }, scopeWhere],
        },
        include: {
            box_sizes: {
                select: { code: true, name: true },
            },
            gift_request_items: {
                select: {
                    product_name_snapshot: true,
                    sku_snapshot: true,
                    unit_price_snapshot: true,
                },
            },
        },
    });

    if (!record) return null;

    return {
        requestId: record.id,
        trackingCode: record.tracking_code,
        submittedAt: record.submitted_at,
        customerName: record.contact_name,
        companyName: record.company_name_snapshot,
        phone: record.contact_phone,
        boxName: record.box_sizes.name,
        boxSizeCode: record.box_sizes.code,
        boxGradeCode: record.box_grade,
        boxGradePrice: record.box_price_snapshot,
        estimatedTotalPrice: record.total_price_snapshot,
        items: record.gift_request_items.map((item) => ({
            name: item.product_name_snapshot,
            systemCode: item.sku_snapshot,
            price: item.unit_price_snapshot,
        })),
    };
}

async function getTimyarSyncSummary(requestId: number): Promise<{
    lastSync: TimyarLastSyncInfo | null;
    attemptCount: number;
}> {
    const [attemptCount, latestLogs] = await Promise.all([
        prisma.audit_logs.count({
            where: {
                resource: "erp",
                resource_id: String(requestId),
                action: { in: ["ERP_TIMYAR_SYNCED", "ERP_TIMYAR_FAILED"] },
            },
        }),
        prisma.audit_logs.findMany({
            where: {
                resource: "erp",
                resource_id: String(requestId),
                action: { in: ["ERP_TIMYAR_SYNCED", "ERP_TIMYAR_FAILED"] },
            },
            orderBy: { created_at: "desc" },
            take: 1,
        }),
    ]);

    const latest = latestLogs[0];
    if (!latest) {
        return { lastSync: null, attemptCount };
    }

    const details =
        latest.details && typeof latest.details === "object"
            ? (latest.details as Record<string, unknown>)
            : null;

    return {
        attemptCount,
        lastSync: {
            status: latest.action === "ERP_TIMYAR_SYNCED" ? "sent" : "failed",
            syncedAt: latest.created_at?.toISOString() ?? null,
            httpStatus:
                typeof details?.httpStatus === "number"
                    ? details.httpStatus
                    : null,
            error: typeof details?.error === "string" ? details.error : null,
            responsePreview:
                typeof details?.responsePreview === "string"
                    ? details.responsePreview
                    : null,
            triggeredBy: latest.actor_name || latest.actor_username,
            manualTrigger: Boolean(details?.manualTrigger),
        },
    };
}

function getTimyarRuntimeFlags() {
    return {
        configured: Boolean(process.env.TIMYAR_API_URL?.trim()),
        enabled: process.env.TIMYAR_ENABLED?.trim().toLowerCase() !== "false",
    };
}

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
            { error: "دسترسی به مشاهده اطلاعات تیمیار مجاز نیست." },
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

    try {
        const timyarInput = await loadScopedTimyarInput(
            parsedParams.data.id,
            actor,
        );
        if (!timyarInput) {
            return NextResponse.json(
                { error: "درخواست پیدا نشد یا دسترسی ندارید." },
                { status: 404 },
            );
        }

        const [summary, flags] = await Promise.all([
            getTimyarSyncSummary(parsedParams.data.id),
            Promise.resolve(getTimyarRuntimeFlags()),
        ]);

        return NextResponse.json(
            {
                ...flags,
                ...summary,
                payload: buildTimyarGiftRequestPayload(timyarInput),
            },
            { headers: { "Cache-Control": "no-store" } },
        );
    } catch (error) {
        console.error("[GET /api/admin/requests/:id/timyar]", error);
        return NextResponse.json(
            { error: "دریافت وضعیت ارسال به تیمیار با خطا مواجه شد." },
            { status: 500 },
        );
    }
}

export async function POST(request: Request, { params }: RouteContext) {
    const actor = await getAuthenticatedActor();
    if (!actor) {
        return NextResponse.json(
            { error: "احراز هویت الزامی است." },
            { status: 401 },
        );
    }

    if (
        !canReadGiftRequests(actor) ||
        !hasPermission(actor, "gift_requests:update")
    ) {
        return NextResponse.json(
            { error: "شما مجوز ارسال دستی درخواست به تیمیار را ندارید." },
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

    try {
        const { id } = parsedParams.data;
        const timyarInput = await loadScopedTimyarInput(id, actor);
        if (!timyarInput) {
            return NextResponse.json(
                { error: "درخواست پیدا نشد یا دسترسی ندارید." },
                { status: 404 },
            );
        }

        const flags = getTimyarRuntimeFlags();
        const result = await sendGiftRequestToTimyar(timyarInput);

        if (result.status === "sent") {
            const actorDisplay =
                `${actor.firstName} ${actor.lastName}`.trim() || actor.username;

            await Promise.all([
                recordAuditLog({
                    actor,
                    action: "ERP_TIMYAR_SYNCED",
                    resource: "erp",
                    resourceId: id,
                    summary: `ارسال دستی درخواست ${timyarInput.trackingCode} به API تیمیار`,
                    details: {
                        trackingCode: timyarInput.trackingCode,
                        httpStatus: result.httpStatus,
                        responsePreview: result.responsePreview,
                        manualTrigger: true,
                    },
                    request,
                    severity: "INFO",
                }),
                prisma.request_history.create({
                    data: {
                        gift_request_id: id,
                        description: `ارسال دستی درخواست به API تیمیار توسط ${actorDisplay} انجام شد.`,
                    },
                }),
            ]);
        } else if (result.status === "failed") {
            await recordAuditLog({
                actor,
                action: "ERP_TIMYAR_FAILED",
                resource: "erp",
                resourceId: id,
                summary: `خطا در ارسال دستی درخواست ${timyarInput.trackingCode} به API تیمیار`,
                details: {
                    trackingCode: timyarInput.trackingCode,
                    httpStatus: result.httpStatus ?? null,
                    error: result.error,
                    manualTrigger: true,
                },
                request,
                severity: "WARNING",
            });
        }

        const summary = await getTimyarSyncSummary(id);

        let message = "درخواست با موفقیت به API تیمیار ارسال شد.";
        if (result.status === "unconfigured") {
            message =
                "آدرس API تیمیار (TIMYAR_API_URL) هنوز در تنظیمات سرور ثبت نشده است.";
        } else if (result.status === "disabled") {
            message = "ارسال به تیمیار در تنظیمات سرور غیرفعال است.";
        } else if (result.status === "failed") {
            message = `ارسال به تیمیار ناموفق بود: ${result.error}`;
        }

        return NextResponse.json(
            {
                ...flags,
                ...summary,
                payload: result.payload,
                result: {
                    sent: result.sent,
                    status: result.status,
                    error: result.status === "failed" ? result.error : null,
                },
                message,
            },
            { headers: { "Cache-Control": "no-store" } },
        );
    } catch (error) {
        console.error("[POST /api/admin/requests/:id/timyar]", error);
        return NextResponse.json(
            { error: "خطا در ارسال دستی درخواست به تیمیار." },
            { status: 500 },
        );
    }
}

import { NextResponse } from "next/server";
import { z } from "zod";

import {
    buildNotificationScopeWhere,
    getAuthenticatedActor,
    hasPermission,
} from "@/lib/auth/access-control";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

const patchSchema = z.object({
    id: z.coerce.number().int().positive().optional(),
    markAllRead: z.boolean().optional(),
});

export async function GET() {
    const actor = await getAuthenticatedActor();

    if (!actor) {
        return NextResponse.json(
            { error: "احراز هویت الزامی است." },
            { status: 401 },
        );
    }

    if (!hasPermission(actor, "notifications:read")) {
        return NextResponse.json(
            { error: "دسترسی به اعلان‌ها مجاز نیست." },
            { status: 403 },
        );
    }

    try {
        const scopeWhere = buildNotificationScopeWhere(actor);

        const [notifications, unreadCount] = await Promise.all([
            prisma.notifications.findMany({
                where: scopeWhere,
                orderBy: { created_at: "desc" },
                take: 15,
            }),
            prisma.notifications.count({
                where: {
                    AND: [scopeWhere, { is_read: false }],
                },
            }),
        ]);

        return NextResponse.json(
            { notifications, unreadCount },
            { headers: { "Cache-Control": "no-store" } },
        );
    } catch (error) {
        console.error("[GET /api/admin/notifications]", error);
        return NextResponse.json(
            { error: "دریافت اعلان‌ها با خطا مواجه شد." },
            { status: 500 },
        );
    }
}

export async function PATCH(request: Request) {
    const actor = await getAuthenticatedActor();

    if (!actor) {
        return NextResponse.json(
            { error: "احراز هویت الزامی است." },
            { status: 401 },
        );
    }

    if (!hasPermission(actor, "notifications:read")) {
        return NextResponse.json(
            { error: "دسترسی به اعلان‌ها مجاز نیست." },
            { status: 403 },
        );
    }

    let body: unknown;
    try {
        body = await request.json();
    } catch {
        return NextResponse.json(
            { error: "بدنه درخواست معتبر نیست." },
            { status: 400 },
        );
    }

    const parsed = patchSchema.safeParse(body);
    if (!parsed.success) {
        return NextResponse.json(
            { error: "پارامترهای درخواست معتبر نیست." },
            { status: 400 },
        );
    }

    const scopeWhere = buildNotificationScopeWhere(actor);

    try {
        if (parsed.data.markAllRead) {
            await prisma.notifications.updateMany({
                where: {
                    AND: [scopeWhere, { is_read: false }],
                },
                data: { is_read: true },
            });
        } else if (parsed.data.id) {
            await prisma.notifications.updateMany({
                where: {
                    AND: [scopeWhere, { id: parsed.data.id }],
                },
                data: { is_read: true },
            });
        }

        return NextResponse.json(
            { ok: true },
            { headers: { "Cache-Control": "no-store" } },
        );
    } catch (error) {
        console.error("[PATCH /api/admin/notifications]", error);
        return NextResponse.json(
            { error: "به‌روزرسانی اعلان انجام نشد." },
            { status: 500 },
        );
    }
}

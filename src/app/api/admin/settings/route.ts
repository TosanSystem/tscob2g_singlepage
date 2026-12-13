import { NextResponse } from "next/server";
import { z } from "zod";

import { users_access_scope } from "@/../generated/prisma/client";
import { recordAuditLog } from "@/lib/audit/log-activity";
import { getAuthenticatedActor, hasPermission } from "@/lib/auth/access-control";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

const patchSettingsSchema = z.object({
    settings: z
        .array(
            z.object({
                key: z.string().min(1).max(100),
                value: z.string().max(2000),
            }),
        )
        .optional(),
    attributePermissions: z
        .array(
            z.object({
                id: z.coerce.number().int().positive(),
                can_read: z.boolean(),
                can_edit: z.boolean(),
                scope_rule: z.nativeEnum(users_access_scope),
            }),
        )
        .optional(),
});

export async function GET() {
    const actor = await getAuthenticatedActor();
    if (!actor) {
        return NextResponse.json(
            { error: "احراز هویت الزامی است." },
            { status: 401 },
        );
    }

    if (!hasPermission(actor, "settings:manage")) {
        return NextResponse.json(
            { error: "شما مجوز مدیریت تنظیمات را ندارید." },
            { status: 403 },
        );
    }

    try {
        const [settings, attributePermissions] = await Promise.all([
            prisma.app_settings.findMany({
                orderBy: { id: "asc" },
            }),
            prisma.role_attribute_permissions.findMany({
                include: {
                    roles: {
                        select: { id: true, name: true, description: true },
                    },
                },
                orderBy: [{ role_id: "asc" }, { id: "asc" }],
            }),
        ]);

        return NextResponse.json(
            { settings, attributePermissions },
            { headers: { "Cache-Control": "no-store" } },
        );
    } catch (error) {
        console.error("[GET /api/admin/settings]", error);
        return NextResponse.json(
            { error: "دریافت تنظیمات با خطا مواجه شد." },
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

    if (!hasPermission(actor, "settings:manage")) {
        return NextResponse.json(
            { error: "شما مجوز مدیریت تنظیمات را ندارید." },
            { status: 403 },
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

    const parsed = patchSettingsSchema.safeParse(body);
    if (!parsed.success) {
        return NextResponse.json(
            { error: "داده‌های تنظیمات معتبر نیست." },
            { status: 400 },
        );
    }

    const input = parsed.data;

    try {
        await prisma.$transaction(async (tx) => {
            if (input.settings?.length) {
                for (const item of input.settings) {
                    await tx.app_settings.updateMany({
                        where: { key: item.key },
                        data: {
                            value: item.value,
                            updated_at: new Date(),
                        },
                    });
                }
            }

            if (input.attributePermissions?.length) {
                for (const perm of input.attributePermissions) {
                    await tx.role_attribute_permissions.update({
                        where: { id: perm.id },
                        data: {
                            can_read: perm.can_read,
                            can_edit: perm.can_edit,
                            scope_rule: perm.scope_rule,
                            updated_at: new Date(),
                        },
                    });
                }
            }
        });

        await recordAuditLog({
            actor,
            action: "SETTINGS_UPDATED",
            resource: "settings",
            summary: "به‌روزرسانی تنظیمات سامانه و مجوزهای پیش‌فرض نقش‌ها",
            details: {
                updatedSettingKeys: input.settings?.map((s) => s.key) ?? [],
                updatedAttrPermCount: input.attributePermissions?.length ?? 0,
            },
            request,
            severity: "WARNING",
        });

        return NextResponse.json(
            { ok: true },
            { headers: { "Cache-Control": "no-store" } },
        );
    } catch (error) {
        console.error("[PATCH /api/admin/settings]", error);
        return NextResponse.json(
            { error: "ذخیره تنظیمات با خطا مواجه شد." },
            { status: 500 },
        );
    }
}

import { NextResponse } from "next/server";
import { z } from "zod";

import { users_access_scope } from "@/../generated/prisma/client";
import { recordAuditLog } from "@/lib/audit/log-activity";
import { getAuthenticatedActor, hasPermission } from "@/lib/auth/access-control";
import { hashPassword } from "@/lib/auth/password";
import { revokeUserSessions } from "@/lib/auth/session-revocation";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

const paramsSchema = z.object({
    id: z.coerce.number().int().positive(),
});

const attributePermissionItemSchema = z.object({
    resource: z.string().trim().min(1).max(80).default("gift_requests"),
    attribute: z.string().trim().min(1).max(80),
    can_read: z.boolean(),
    can_edit: z.boolean(),
    scope_rule: z.nativeEnum(users_access_scope),
});

const patchUserSchema = z.object({
    first_name: z.string().trim().min(2).max(120).optional(),
    last_name: z.string().trim().min(2).max(120).optional(),
    is_active: z.boolean().optional(),
    role_id: z.coerce.number().int().positive().optional(),
    company_id: z.coerce.number().int().positive().nullable().optional(),
    department: z.string().trim().max(100).nullable().optional(),
    access_scope: z.nativeEnum(users_access_scope).optional(),
    password: z.string().min(8).max(128).optional(),
    attributePermissions: z.array(attributePermissionItemSchema).optional(),
});

type RouteContext = {
    params: Promise<{ id: string }>;
};

const USER_SAFE_SELECT = {
    id: true,
    first_name: true,
    last_name: true,
    username: true,
    role_id: true,
    company_id: true,
    department: true,
    access_scope: true,
    is_active: true,
    created_at: true,
    roles: {
        select: { id: true, name: true, description: true },
    },
    companies: {
        select: { id: true, company_name: true },
    },
    user_attribute_permissions: {
        select: {
            id: true,
            resource: true,
            attribute: true,
            can_read: true,
            can_edit: true,
            scope_rule: true,
        },
        orderBy: { id: "asc" as const },
    },
};

export async function PATCH(request: Request, { params }: RouteContext) {
    const actor = await getAuthenticatedActor();
    if (!actor) {
        return NextResponse.json(
            { error: "احراز هویت الزامی است." },
            { status: 401 },
        );
    }

    if (!hasPermission(actor, "users:manage")) {
        return NextResponse.json(
            { error: "شما مجوز مدیریت کاربران را ندارید." },
            { status: 403 },
        );
    }

    const parsedParams = paramsSchema.safeParse(await params);
    if (!parsedParams.success) {
        return NextResponse.json(
            { error: "شناسه کاربر معتبر نیست." },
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

    const parsed = patchUserSchema.safeParse(body);
    if (!parsed.success) {
        return NextResponse.json(
            { error: "اطلاعات ارسالی معتبر نیست." },
            { status: 400 },
        );
    }

    const { id } = parsedParams.data;
    const input = parsed.data;

    if (id === actor.id && input.is_active === false) {
        return NextResponse.json(
            { error: "نمی‌توانید حساب کاربری خودتان را غیرفعال کنید." },
            { status: 400 },
        );
    }

    if (
        id === actor.id &&
        actor.role !== "owner" &&
        (input.role_id !== undefined || input.access_scope !== undefined)
    ) {
        return NextResponse.json(
            {
                error: "تغییر نقش یا محدوده دسترسی حساب خودتان مجاز نیست.",
            },
            { status: 403 },
        );
    }

    try {
        const targetUser = await prisma.users.findUnique({
            where: { id },
            include: { roles: true },
        });

        if (!targetUser) {
            return NextResponse.json(
                { error: "کاربر مورد نظر پیدا نشد." },
                { status: 404 },
            );
        }

        if (
            targetUser.roles.name.toLowerCase() === "owner" &&
            actor.role !== "owner"
        ) {
            return NextResponse.json(
                { error: "فقط مالک سیستم مجاز به ویرایش حساب Owner است." },
                { status: 403 },
            );
        }

        if (input.role_id !== undefined) {
            const nextRole = await prisma.roles.findUnique({
                where: { id: input.role_id },
            });
            if (!nextRole) {
                return NextResponse.json(
                    { error: "نقش انتخاب‌شده معتبر نیست." },
                    { status: 400 },
                );
            }
            if (
                nextRole.name.toLowerCase() === "owner" &&
                actor.role !== "owner"
            ) {
                return NextResponse.json(
                    { error: "فقط مالک سیستم مجاز به تخصیص نقش Owner است." },
                    { status: 403 },
                );
            }
        }

        const updateData: {
            first_name?: string;
            last_name?: string;
            is_active?: boolean;
            role_id?: number;
            company_id?: number | null;
            department?: string | null;
            access_scope?: users_access_scope;
            password?: string;
            updated_at: Date;
        } = {
            updated_at: new Date(),
        };

        if (input.first_name !== undefined)
            updateData.first_name = input.first_name;
        if (input.last_name !== undefined)
            updateData.last_name = input.last_name;
        if (input.is_active !== undefined) updateData.is_active = input.is_active;
        if (input.role_id !== undefined) updateData.role_id = input.role_id;
        if (input.company_id !== undefined)
            updateData.company_id = input.company_id;
        if (input.department !== undefined)
            updateData.department = input.department;
        if (input.access_scope !== undefined)
            updateData.access_scope = input.access_scope;
        if (input.password) {
            updateData.password = await hashPassword(input.password);
        }

        const updated = await prisma.$transaction(async (tx) => {
            if (input.attributePermissions) {
                for (const ap of input.attributePermissions) {
                    await tx.user_attribute_permissions.upsert({
                        where: {
                            user_id_resource_attribute: {
                                user_id: id,
                                resource: ap.resource,
                                attribute: ap.attribute,
                            },
                        },
                        update: {
                            can_read: ap.can_read,
                            can_edit: ap.can_edit,
                            scope_rule: ap.scope_rule,
                            updated_at: new Date(),
                        },
                        create: {
                            user_id: id,
                            resource: ap.resource,
                            attribute: ap.attribute,
                            can_read: ap.can_read,
                            can_edit: ap.can_edit,
                            scope_rule: ap.scope_rule,
                        },
                    });
                }
            }

            return tx.users.update({
                where: { id },
                data: updateData,
                select: USER_SAFE_SELECT,
            });
        });

        const sensitiveChange =
            Boolean(input.password) ||
            input.is_active === false ||
            input.role_id !== undefined;

        if (sensitiveChange) {
            revokeUserSessions(id);
        }

        await recordAuditLog({
            actor,
            action: "USER_UPDATED",
            resource: "users",
            resourceId: id,
            summary: `ویرایش حساب کاربر «${updated.username}»`,
            details: {
                username: updated.username,
                passwordChanged: Boolean(input.password),
                isActive: updated.is_active,
                role: updated.roles.name,
                accessScope: updated.access_scope,
                updatedAttrPermissionsCount:
                    input.attributePermissions?.length ?? 0,
            },
            request,
            severity: sensitiveChange ? "WARNING" : "INFO",
        });

        return NextResponse.json(
            { user: updated },
            { headers: { "Cache-Control": "no-store" } },
        );
    } catch (error) {
        console.error("[PATCH /api/admin/users/:id]", error);
        return NextResponse.json(
            { error: "به‌روزرسانی کاربر انجام نشد." },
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

    if (!hasPermission(actor, "users:manage")) {
        return NextResponse.json(
            { error: "شما مجوز مدیریت کاربران را ندارید." },
            { status: 403 },
        );
    }

    const parsedParams = paramsSchema.safeParse(await params);
    if (!parsedParams.success) {
        return NextResponse.json(
            { error: "شناسه کاربر معتبر نیست." },
            { status: 400 },
        );
    }

    const { id } = parsedParams.data;

    if (id === actor.id) {
        return NextResponse.json(
            { error: "نمی‌توانید حساب کاربری خودتان را حذف کنید." },
            { status: 400 },
        );
    }

    try {
        const target = await prisma.users.findUnique({
            where: { id },
            include: { roles: true },
        });

        if (!target) {
            return NextResponse.json(
                { error: "کاربر مورد نظر پیدا نشد." },
                { status: 404 },
            );
        }

        if (target.roles.name.toLowerCase() === "owner") {
            return NextResponse.json(
                { error: "حذف حساب مالک سیستم مجاز نیست." },
                { status: 403 },
            );
        }

        await prisma.$transaction(async (tx) => {
            await tx.gift_requests.updateMany({
                where: { confirmed_by_user_id: id },
                data: { confirmed_by_user_id: null },
            });
            await tx.gift_requests.updateMany({
                where: { assigned_to_user_id: id },
                data: { assigned_to_user_id: null },
            });
            await tx.audit_logs.updateMany({
                where: { actor_user_id: id },
                data: { actor_user_id: null },
            });
            await tx.users.delete({ where: { id } });
        });

        await recordAuditLog({
            actor,
            action: "USER_DELETED",
            resource: "users",
            resourceId: id,
            summary: `حذف حساب کاربر «${target.username}» (نقش: ${target.roles.name})`,
            details: {
                deletedUsername: target.username,
                deletedRole: target.roles.name,
            },
            request,
            severity: "CRITICAL",
        });

        return NextResponse.json(
            { ok: true },
            { headers: { "Cache-Control": "no-store" } },
        );
    } catch (error) {
        console.error("[DELETE /api/admin/users/:id]", error);
        return NextResponse.json(
            {
                error: "حذف کاربر انجام نشد. ممکن است سوابقی به این کاربر متصل باشد.",
            },
            { status: 400 },
        );
    }
}

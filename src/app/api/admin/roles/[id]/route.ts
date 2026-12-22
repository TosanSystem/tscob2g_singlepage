import { NextResponse } from "next/server";
import { z } from "zod";

import { SYSTEM_ROLES } from "@/features/auth/types";
import { recordAuditLog } from "@/lib/audit/log-activity";
import { getAuthenticatedActor, hasPermission } from "@/lib/auth/access-control";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

const paramsSchema = z.object({
    id: z.coerce.number().int().positive(),
});

const patchRoleSchema = z.object({
    description: z.string().trim().max(255).nullable().optional(),
    permissionIds: z.array(z.coerce.number().int().positive()),
});

type RouteContext = {
    params: Promise<{ id: string }>;
};

export async function PATCH(request: Request, { params }: RouteContext) {
    const actor = await getAuthenticatedActor();
    if (!actor) {
        return NextResponse.json(
            { error: "احراز هویت الزامی است." },
            { status: 401 },
        );
    }

    if (!hasPermission(actor, "roles:manage")) {
        return NextResponse.json(
            { error: "شما مجوز ویرایش نقش‌ها و دسترسی‌ها را ندارید." },
            { status: 403 },
        );
    }

    const parsedParams = paramsSchema.safeParse(await params);
    if (!parsedParams.success) {
        return NextResponse.json(
            { error: "شناسه نقش معتبر نیست." },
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

    const parsed = patchRoleSchema.safeParse(body);
    if (!parsed.success) {
        return NextResponse.json(
            { error: "داده‌های نقش معتبر نیست." },
            { status: 400 },
        );
    }

    const { id } = parsedParams.data;
    const input = parsed.data;

    try {
        const existingRole = await prisma.roles.findUnique({
            where: { id },
        });

        if (!existingRole) {
            return NextResponse.json(
                { error: "نقش مورد نظر پیدا نشد." },
                { status: 404 },
            );
        }

        if (existingRole.name.toLowerCase() === "owner") {
            return NextResponse.json(
                { error: "دسترسی‌های نقش مالک سیستم (Owner) قابل محدودسازی نیست." },
                { status: 403 },
            );
        }

        const uniquePermissionIds = Array.from(new Set(input.permissionIds));

        if (actor.role !== "owner" && uniquePermissionIds.length > 0) {
            const requestedPerms = await prisma.permissions.findMany({
                where: { id: { in: uniquePermissionIds } },
                select: { code: true },
            });
            const missingPerm = requestedPerms.find(
                (perm) => !actor.permissions.includes(perm.code),
            );
            if (missingPerm) {
                return NextResponse.json(
                    {
                        error: `شما مجاز به اعطای دسترسی «${missingPerm.code}» که خودتان ندارید نیستید.`,
                    },
                    { status: 403 },
                );
            }
        }

        const updated = await prisma.$transaction(async (tx) => {
            await tx.role_permissions.deleteMany({
                where: { role_id: id },
            });

            if (uniquePermissionIds.length > 0) {
                await tx.role_permissions.createMany({
                    data: uniquePermissionIds.map((permissionId) => ({
                        role_id: id,
                        permission_id: permissionId,
                    })),
                });
            }

            return tx.roles.update({
                where: { id },
                data: {
                    description:
                        input.description !== undefined
                            ? input.description
                            : existingRole.description,
                },
                include: {
                    role_permissions: {
                        select: { permission_id: true },
                    },
                    _count: {
                        select: { users: true },
                    },
                },
            });
        });

        await recordAuditLog({
            actor,
            action: "ROLE_UPDATED",
            resource: "roles",
            resourceId: id,
            summary: `به‌روزرسانی مجوزهای نقش «${existingRole.name}» (${uniquePermissionIds.length} مجوز)`,
            details: {
                roleName: existingRole.name,
                permissionIds: uniquePermissionIds,
            },
            request,
            severity: "WARNING",
        });

        return NextResponse.json(
            { role: updated },
            { headers: { "Cache-Control": "no-store" } },
        );
    } catch (error) {
        console.error("[PATCH /api/admin/roles/:id]", error);
        return NextResponse.json(
            { error: "به‌روزرسانی نقش انجام نشد." },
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

    if (!hasPermission(actor, "roles:manage")) {
        return NextResponse.json(
            { error: "شما مجوز حذف نقش‌ها را ندارید." },
            { status: 403 },
        );
    }

    const parsedParams = paramsSchema.safeParse(await params);
    if (!parsedParams.success) {
        return NextResponse.json(
            { error: "شناسه نقش معتبر نیست." },
            { status: 400 },
        );
    }

    const { id } = parsedParams.data;

    try {
        const existingRole = await prisma.roles.findUnique({
            where: { id },
            include: {
                _count: { select: { users: true } },
            },
        });

        if (!existingRole) {
            return NextResponse.json(
                { error: "نقش مورد نظر پیدا نشد." },
                { status: 404 },
            );
        }

        if (
            SYSTEM_ROLES.includes(
                existingRole.name.toLowerCase() as (typeof SYSTEM_ROLES)[number],
            )
        ) {
            return NextResponse.json(
                { error: "نقش‌های سیستمی قابل حذف نیستند." },
                { status: 400 },
            );
        }

        if (existingRole._count.users > 0) {
            return NextResponse.json(
                { error: "ابتدا کاربران متصل به این نقش را تغییر دهید." },
                { status: 400 },
            );
        }

        await prisma.roles.delete({ where: { id } });

        await recordAuditLog({
            actor,
            action: "ROLE_DELETED",
            resource: "roles",
            resourceId: id,
            summary: `حذف نقش «${existingRole.name}»`,
            details: { deletedRoleName: existingRole.name },
            request,
            severity: "WARNING",
        });

        return NextResponse.json(
            { ok: true },
            { headers: { "Cache-Control": "no-store" } },
        );
    } catch (error) {
        console.error("[DELETE /api/admin/roles/:id]", error);
        return NextResponse.json(
            { error: "حذف نقش انجام نشد." },
            { status: 500 },
        );
    }
}

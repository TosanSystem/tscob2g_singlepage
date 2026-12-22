import { NextResponse } from "next/server";
import { z } from "zod";

import { recordAuditLog } from "@/lib/audit/log-activity";
import { getAuthenticatedActor, hasPermission } from "@/lib/auth/access-control";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

const createRoleSchema = z.object({
    name: z
        .string()
        .trim()
        .min(2, "نام نقش حداقل ۲ کاراکتر باشد")
        .max(60)
        .regex(
            /^[a-zA-Z0-9_-]+$/,
            "نام نقش فقط می‌تواند شامل حروف انگلیسی، عدد، خط زیر و خط تیره باشد",
        ),
    description: z.string().trim().max(255).optional(),
    permissionIds: z.array(z.coerce.number().int().positive()).default([]),
});

const DEFAULT_GIFT_REQUEST_ATTRIBUTES = [
    "status",
    "contact_name",
    "contact_job_title",
    "contact_phone",
    "company_name_snapshot",
    "box_size_id",
    "customer_notes",
    "visitor_requests",
    "assigned_to_user_id",
];

export async function GET() {
    const actor = await getAuthenticatedActor();
    if (!actor) {
        return NextResponse.json(
            { error: "احراز هویت الزامی است." },
            { status: 401 },
        );
    }

    if (!hasPermission(actor, "roles:manage")) {
        return NextResponse.json(
            { error: "شما مجوز مشاهده نقش‌ها و دسترسی‌ها را ندارید." },
            { status: 403 },
        );
    }

    try {
        const [roles, permissions] = await Promise.all([
            prisma.roles.findMany({
                include: {
                    role_permissions: {
                        select: { permission_id: true },
                    },
                    _count: {
                        select: { users: true },
                    },
                },
                orderBy: { id: "asc" },
            }),
            prisma.permissions.findMany({
                orderBy: { id: "asc" },
            }),
        ]);

        return NextResponse.json(
            { roles, permissions },
            { headers: { "Cache-Control": "no-store" } },
        );
    } catch (error) {
        console.error("[GET /api/admin/roles]", error);
        return NextResponse.json(
            { error: "دریافت نقش‌ها با خطا مواجه شد." },
            { status: 500 },
        );
    }
}

export async function POST(request: Request) {
    const actor = await getAuthenticatedActor();
    if (!actor) {
        return NextResponse.json(
            { error: "احراز هویت الزامی است." },
            { status: 401 },
        );
    }

    if (!hasPermission(actor, "roles:manage")) {
        return NextResponse.json(
            { error: "شما مجوز ایجاد نقش جدید را ندارید." },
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

    const parsed = createRoleSchema.safeParse(body);
    if (!parsed.success) {
        return NextResponse.json(
            {
                error: "اطلاعات نقش معتبر نیست.",
                issues: parsed.error.flatten().fieldErrors,
            },
            { status: 400 },
        );
    }

    const input = parsed.data;
    const normalizedName = input.name.toLowerCase();

    try {
        const existing = await prisma.roles.findUnique({
            where: { name: normalizedName },
            select: { id: true },
        });

        if (existing) {
            return NextResponse.json(
                { error: "نقشی با این نام قبلا ثبت شده است." },
                { status: 409 },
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

        const created = await prisma.roles.create({
            data: {
                name: normalizedName,
                description: input.description || null,
                role_permissions:
                    uniquePermissionIds.length > 0
                        ? {
                              create: uniquePermissionIds.map(
                                  (permissionId) => ({
                                      permission_id: permissionId,
                                  }),
                              ),
                          }
                        : undefined,
                role_attribute_permissions: {
                    create: DEFAULT_GIFT_REQUEST_ATTRIBUTES.map(
                        (attribute) => ({
                            resource: "gift_requests",
                            attribute,
                            can_read: attribute !== "assigned_to_user_id",
                            can_edit: false,
                            scope_rule: "COMPANY",
                        }),
                    ),
                },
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

        await recordAuditLog({
            actor,
            action: "ROLE_CREATED",
            resource: "roles",
            resourceId: created.id,
            summary: `ایجاد نقش جدید «${created.name}» با ${uniquePermissionIds.length} مجوز`,
            details: {
                roleName: created.name,
                permissionIds: uniquePermissionIds,
            },
            request,
            severity: "WARNING",
        });

        return NextResponse.json(
            { role: created },
            { status: 201, headers: { "Cache-Control": "no-store" } },
        );
    } catch (error) {
        console.error("[POST /api/admin/roles]", error);
        return NextResponse.json(
            { error: "ایجاد نقش با خطا مواجه شد." },
            { status: 500 },
        );
    }
}

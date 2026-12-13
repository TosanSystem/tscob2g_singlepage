import { NextResponse } from "next/server";
import { z } from "zod";

import { users_access_scope } from "@/../generated/prisma/client";
import { recordAuditLog } from "@/lib/audit/log-activity";
import { getAuthenticatedActor, hasPermission } from "@/lib/auth/access-control";
import { hashPassword } from "@/lib/auth/password";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

const attributePermissionItemSchema = z.object({
    resource: z.string().trim().min(1).max(80).default("gift_requests"),
    attribute: z.string().trim().min(1).max(80),
    can_read: z.boolean(),
    can_edit: z.boolean(),
    scope_rule: z.nativeEnum(users_access_scope),
});

const createUserSchema = z.object({
    firstName: z.string().trim().min(2, "نام حداقل ۲ کاراکتر باشد").max(120),
    lastName: z
        .string()
        .trim()
        .min(2, "نام خانوادگی حداقل ۲ کاراکتر باشد")
        .max(120),
    username: z
        .string()
        .trim()
        .min(3, "نام کاربری حداقل ۳ کاراکتر باشد")
        .max(60)
        .regex(
            /^[a-zA-Z0-9_.-]+$/,
            "نام کاربری فقط می‌تواند شامل حروف انگلیسی، عدد، نقطه و خط تیره باشد",
        ),
    password: z
        .string()
        .min(8, "رمز عبور حداقل باید ۸ کاراکتر باشد")
        .max(128),
    roleId: z.coerce.number().int().positive(),
    companyId: z.coerce.number().int().positive().nullable().optional(),
    newCompanyName: z.string().trim().max(255).optional(),
    department: z.string().trim().max(100).optional(),
    accessScope: z.nativeEnum(users_access_scope).default("COMPANY"),
    attributePermissions: z.array(attributePermissionItemSchema).optional(),
});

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

export async function GET() {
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

    try {
        const [users, roles, companies] = await Promise.all([
            prisma.users.findMany({
                select: USER_SAFE_SELECT,
                orderBy: { id: "asc" },
            }),
            prisma.roles.findMany({
                select: {
                    id: true,
                    name: true,
                    description: true,
                    role_permissions: {
                        include: {
                            permissions: {
                                select: { code: true },
                            },
                        },
                    },
                    role_attribute_permissions: {
                        select: {
                            resource: true,
                            attribute: true,
                            can_read: true,
                            can_edit: true,
                            scope_rule: true,
                        },
                        orderBy: { id: "asc" },
                    },
                },
                orderBy: { id: "asc" },
            }),
            prisma.companies.findMany({
                select: { id: true, company_name: true },
                orderBy: { company_name: "asc" },
            }),
        ]);

        return NextResponse.json(
            { users, roles, companies },
            { headers: { "Cache-Control": "no-store" } },
        );
    } catch (error) {
        console.error("[GET /api/admin/users]", error);
        return NextResponse.json(
            { error: "دریافت لیست کاربران با خطا مواجه شد." },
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

    if (!hasPermission(actor, "users:manage")) {
        return NextResponse.json(
            { error: "شما مجوز مدیریت کاربران را ندارید." },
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

    const parsed = createUserSchema.safeParse(body);
    if (!parsed.success) {
        return NextResponse.json(
            {
                error: "اطلاعات کاربر معتبر نیست.",
                issues: parsed.error.flatten().fieldErrors,
            },
            { status: 400 },
        );
    }

    const input = parsed.data;

    try {
        const [existingUsername, role] = await Promise.all([
            prisma.users.findUnique({
                where: { username: input.username },
                select: { id: true },
            }),
            prisma.roles.findUnique({
                where: { id: input.roleId },
                include: { role_attribute_permissions: true },
            }),
        ]);

        if (existingUsername) {
            return NextResponse.json(
                { error: "این نام کاربری قبلا ثبت شده است." },
                { status: 409 },
            );
        }

        if (!role) {
            return NextResponse.json(
                { error: "نقش انتخاب‌شده معتبر نیست." },
                { status: 400 },
            );
        }

        if (
            role.name.toLowerCase() === "owner" &&
            actor.role !== "owner"
        ) {
            return NextResponse.json(
                { error: "فقط مالک سیستم مجاز به ایجاد کاربر Owner است." },
                { status: 403 },
            );
        }

        const passwordHash = await hashPassword(input.password);

        const attrPermissionsToInsert =
            input.attributePermissions && input.attributePermissions.length > 0
                ? input.attributePermissions
                : role.role_attribute_permissions.map((ap) => ({
                      resource: ap.resource,
                      attribute: ap.attribute,
                      can_read: ap.can_read,
                      can_edit: ap.can_edit,
                      scope_rule: ap.scope_rule,
                  }));

        const createdUser = await prisma.$transaction(async (tx) => {
            let resolvedCompanyId: number | null = input.companyId ?? null;

            if (!resolvedCompanyId && input.newCompanyName) {
                const existingCompany = await tx.companies.findFirst({
                    where: { company_name: input.newCompanyName },
                    select: { id: true },
                });

                if (existingCompany) {
                    resolvedCompanyId = existingCompany.id;
                } else {
                    const company = await tx.companies.create({
                        data: { company_name: input.newCompanyName },
                    });
                    resolvedCompanyId = company.id;
                }
            }

            return tx.users.create({
                data: {
                    first_name: input.firstName,
                    last_name: input.lastName,
                    username: input.username,
                    password: passwordHash,
                    role_id: role.id,
                    company_id: resolvedCompanyId,
                    department: input.department || null,
                    access_scope: input.accessScope,
                    is_active: true,
                    user_attribute_permissions:
                        attrPermissionsToInsert.length > 0
                            ? {
                                  create: attrPermissionsToInsert.map((ap) => ({
                                      resource: ap.resource,
                                      attribute: ap.attribute,
                                      can_read: ap.can_read,
                                      can_edit: ap.can_edit,
                                      scope_rule: ap.scope_rule,
                                  })),
                              }
                            : undefined,
                },
                select: USER_SAFE_SELECT,
            });
        });

        await recordAuditLog({
            actor,
            action: "USER_CREATED",
            resource: "users",
            resourceId: createdUser.id,
            summary: `ایجاد کاربر جدید «${createdUser.username}» با نقش ${role.name}`,
            details: {
                username: createdUser.username,
                role: role.name,
                accessScope: input.accessScope,
                companyId: createdUser.company_id,
            },
            request,
            severity: "INFO",
        });

        return NextResponse.json(
            { user: createdUser },
            { status: 201, headers: { "Cache-Control": "no-store" } },
        );
    } catch (error) {
        console.error("[POST /api/admin/users]", error);
        return NextResponse.json(
            { error: "ایجاد کاربر با خطا مواجه شد." },
            { status: 500 },
        );
    }
}

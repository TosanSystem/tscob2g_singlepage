import type { Metadata } from "next";
import { redirect } from "next/navigation";

import {
    UsersManager,
    type AdminUserRow,
    type RoleOption,
} from "@/components/admin/users-manager";
import { normalizeAccessScope } from "@/features/auth/types";
import { getAuthenticatedActor, hasPermission } from "@/lib/auth/access-control";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = {
    title: "مدیریت کاربران و دسترسی‌ها",
};

export default async function AdminUsersPage() {
    const actor = await getAuthenticatedActor();

    if (!actor) {
        redirect("/login");
    }

    if (!hasPermission(actor, "users:manage")) {
        redirect("/admin");
    }

    const [users, roles, companies] = await Promise.all([
        prisma.users.findMany({
            select: {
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

    const serializedUsers: AdminUserRow[] = users.map((u) => ({
        ...u,
        access_scope: normalizeAccessScope(u.access_scope),
        created_at: u.created_at?.toISOString() ?? null,
        user_attribute_permissions: u.user_attribute_permissions.map((ap) => ({
            ...ap,
            scope_rule: normalizeAccessScope(ap.scope_rule),
        })),
    }));

    const serializedRoles: RoleOption[] = roles.map((r) => ({
        id: r.id,
        name: r.name,
        description: r.description,
        hasReadAll: r.role_permissions.some(
            (rp) => rp.permissions.code === "gift_requests:read_all",
        ),
        role_attribute_permissions: r.role_attribute_permissions.map((ap) => ({
            ...ap,
            scope_rule: normalizeAccessScope(ap.scope_rule),
        })),
    }));

    return (
        <UsersManager
            initialUsers={serializedUsers}
            roles={serializedRoles}
            companies={companies}
            currentActorId={actor.id}
            currentActorRole={actor.role}
        />
    );
}

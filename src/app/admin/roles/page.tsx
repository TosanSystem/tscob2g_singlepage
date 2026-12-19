import type { Metadata } from "next";
import { redirect } from "next/navigation";

import {
    RolesManager,
    type RoleWithPermissions,
} from "@/components/admin/roles-manager";
import { getAuthenticatedActor, hasPermission } from "@/lib/auth/access-control";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = {
    title: "مدیریت نقش‌ها و مجوزها",
};

export default async function AdminRolesPage() {
    const actor = await getAuthenticatedActor();

    if (!actor) {
        redirect("/login");
    }

    if (!hasPermission(actor, "roles:manage")) {
        redirect("/admin");
    }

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

    const serializedRoles: RoleWithPermissions[] = roles.map((role) => ({
        id: role.id,
        name: role.name,
        description: role.description,
        permissionIds: role.role_permissions.map((rp) => rp.permission_id),
        userCount: role._count.users,
    }));

    return (
        <RolesManager
            initialRoles={serializedRoles}
            permissions={permissions}
        />
    );
}

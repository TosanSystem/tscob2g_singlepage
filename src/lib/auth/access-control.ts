import "server-only";

import type { Prisma } from "@/../generated/prisma/client";
import { B2B_DEFAULT_EDITABLE_GIFT_ATTRIBUTES } from "@/features/admin/request-types";
import {
    normalizeAccessScope,
    normalizeUserRole,
    type AttributePermission,
    type AuthActor,
    type PermissionCode,
} from "@/features/auth/types";
import { getCurrentSession } from "@/lib/auth/session";
import { isSessionRevoked } from "@/lib/auth/session-revocation";
import { prisma } from "@/lib/prisma";

export async function getAuthenticatedActor(): Promise<AuthActor | null> {
    const session = await getCurrentSession();
    if (!session) return null;
    if (isSessionRevoked(session.id, session.issuedAt)) return null;

    const user = await prisma.users.findUnique({
        where: { id: session.id },
        include: {
            roles: {
                include: {
                    role_permissions: {
                        include: {
                            permissions: true,
                        },
                    },
                    role_attribute_permissions: true,
                },
            },
            user_attribute_permissions: true,
            companies: true,
        },
    });

    if (!user || !user.is_active) return null;

    const role = normalizeUserRole(user.roles?.name);
    if (!role) return null;

    const permissions = user.roles.role_permissions.map(
        (rp) => rp.permissions.code,
    );

    const mergedAttrMap = new Map<string, AttributePermission>();

    for (const ap of user.roles.role_attribute_permissions) {
        mergedAttrMap.set(`${ap.resource}:${ap.attribute}`, {
            resource: ap.resource,
            attribute: ap.attribute,
            canRead: ap.can_read,
            canEdit: ap.can_edit,
            scopeRule: normalizeAccessScope(ap.scope_rule),
        });
    }

    // Per-user attribute permissions override role defaults
    for (const uap of user.user_attribute_permissions) {
        mergedAttrMap.set(`${uap.resource}:${uap.attribute}`, {
            resource: uap.resource,
            attribute: uap.attribute,
            canRead: uap.can_read,
            canEdit: uap.can_edit,
            scopeRule: normalizeAccessScope(uap.scope_rule),
        });
    }

    return {
        id: user.id,
        username: user.username,
        firstName: user.first_name,
        lastName: user.last_name,
        role,
        roleId: user.role_id,
        companyId: user.company_id ?? null,
        companyName: user.companies?.company_name ?? null,
        department: user.department ?? null,
        accessScope: normalizeAccessScope(user.access_scope),
        permissions,
        attributePermissions: Array.from(mergedAttrMap.values()),
    };
}

export function hasPermission(
    actor: AuthActor,
    permission: PermissionCode,
): boolean {
    if (actor.role === "owner") return true;
    return actor.permissions.includes(permission);
}

export function canAccessCatalog(actor: AuthActor): boolean {
    return (
        hasPermission(actor, "catalog:manage") ||
        hasPermission(actor, "prices:manage")
    );
}

export function canReadGiftRequests(actor: AuthActor): boolean {
    return (
        hasPermission(actor, "gift_requests:read") ||
        hasPermission(actor, "gift_requests:read_all")
    );
}

export function hasAllGiftRequestsAccess(actor: AuthActor): boolean {
    if (!canReadGiftRequests(actor)) return false;
    return (
        actor.role === "owner" ||
        hasPermission(actor, "gift_requests:read_all") ||
        actor.accessScope === "ALL"
    );
}

export function canReadAttribute(
    actor: AuthActor,
    resource: string,
    attribute: string,
): boolean {
    if (actor.role === "owner") return true;
    const match = actor.attributePermissions.find(
        (item) => item.resource === resource && item.attribute === attribute,
    );
    if (match) return match.canRead;
    return actor.role === "admin";
}

export function canEditAttribute(
    actor: AuthActor,
    resource: string,
    attribute: string,
): boolean {
    if (actor.role === "owner") return true;
    const match = actor.attributePermissions.find(
        (item) => item.resource === resource && item.attribute === attribute,
    );
    if (match) return match.canEdit;
    if (actor.role === "admin") return true;
    return (
        actor.role === "b2b" &&
        resource === "gift_requests" &&
        B2B_DEFAULT_EDITABLE_GIFT_ATTRIBUTES.has(attribute)
    );
}

export function buildGiftRequestScopeWhere(
    actor: AuthActor,
): Prisma.gift_requestsWhereInput {
    if (!canReadGiftRequests(actor)) {
        return { id: -1 };
    }

    if (hasAllGiftRequestsAccess(actor)) {
        return {};
    }

    if (actor.accessScope === "COMPANY" && actor.companyId) {
        return {
            OR: [
                { company_id: actor.companyId },
                { assigned_to_user_id: actor.id },
            ],
        };
    }

    return {
        assigned_to_user_id: actor.id,
    };
}

export function buildNotificationScopeWhere(
    actor: AuthActor,
): Prisma.notificationsWhereInput {
    return {
        OR: [{ user_id: actor.id }, { target_role_id: actor.roleId }],
    };
}

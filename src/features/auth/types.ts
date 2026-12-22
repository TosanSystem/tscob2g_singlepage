export const SYSTEM_ROLES = ["owner", "admin", "b2b"] as const;

export type SystemRole = (typeof SYSTEM_ROLES)[number];

export type UserRole = string;

export const ACCESS_SCOPES = ["ALL", "COMPANY", "ASSIGNED", "OWN"] as const;

export type AccessScope = (typeof ACCESS_SCOPES)[number];

export type PermissionCode =
    | "dashboard:view"
    | "gift_requests:read"
    | "gift_requests:read_all"
    | "gift_requests:update"
    | "gift_requests:delete"
    | "notifications:read"
    | "search:use"
    | "catalog:manage"
    | "prices:manage"
    | "security:view"
    | "users:manage"
    | "roles:manage"
    | "settings:manage";

export type AttributePermission = {
    resource: string;
    attribute: string;
    canRead: boolean;
    canEdit: boolean;
    scopeRule: AccessScope;
};

export type SessionUser = {
    id: number;
    username: string;
    firstName: string;
    lastName: string;
    role: UserRole;
    issuedAt?: number;
};

export type AuthActor = SessionUser & {
    roleId: number;
    companyId: number | null;
    companyName: string | null;
    department: string | null;
    accessScope: AccessScope;
    permissions: string[];
    attributePermissions: AttributePermission[];
};

export function normalizeUserRole(roleName?: string | null): string | null {
    if (!roleName) return null;
    const normalized = roleName.trim().toLowerCase();
    return normalized.length > 0 ? normalized : null;
}

export function isAdminRole(role?: string | null): boolean {
    const normalized = normalizeUserRole(role);
    return normalized === "owner" || normalized === "admin";
}

export function normalizeAccessScope(scope?: string | null): AccessScope {
    if (
        scope === "ALL" ||
        scope === "COMPANY" ||
        scope === "ASSIGNED" ||
        scope === "OWN"
    ) {
        return scope;
    }
    return "OWN";
}

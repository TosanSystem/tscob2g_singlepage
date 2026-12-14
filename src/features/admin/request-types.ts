import type { gift_requests_status } from "@/../generated/prisma/client";
import type { AuthActor, PermissionCode } from "@/features/auth/types";
import type { BoxGradeCode } from "@/features/gift-configurator/pricing";

export type BoxSizeOption = {
    id: number;
    code: string;
    name: string;
};

export type AdminGiftRequestItem = {
    id: number;
    product_id: number;
    product_name_snapshot: string;
    sku_snapshot: string;
    unit_price_snapshot: number;
    quantity: number;
    image_url: string | null;
};

export type AdminRequestHistoryEntry = {
    id: number;
    description: string | null;
    created_at: string | null;
};

export type AdminGiftRequestRow = {
    id: number;
    tracking_code: string;
    company_id: number;
    box_size_id: number;
    box_grade: BoxGradeCode;
    box_price_snapshot: number;
    total_price_snapshot: number;
    company_name_snapshot: string;
    contact_name: string;
    contact_job_title: string | null;
    contact_phone: string;
    contact_email: string | null;
    customer_notes: string | null;
    visitor_requests: string[];
    status: gift_requests_status;
    submitted_at: string | null;
    updated_at: string | null;
    confirmed_at: string | null;
    delivered_at: string | null;
    box_sizes: BoxSizeOption;
    items: AdminGiftRequestItem[];
    history: AdminRequestHistoryEntry[];
};

export function actorHasPermission(
    actor: AuthActor,
    permission: PermissionCode,
): boolean {
    if (actor.role === "owner") return true;
    return actor.permissions.includes(permission);
}

export function actorCanAccessCatalog(actor: AuthActor): boolean {
    return (
        actorHasPermission(actor, "catalog:manage") ||
        actorHasPermission(actor, "prices:manage")
    );
}

export function actorCanReadGiftRequests(actor: AuthActor): boolean {
    return (
        actorHasPermission(actor, "gift_requests:read") ||
        actorHasPermission(actor, "gift_requests:read_all")
    );
}

export function actorHasAllGiftRequestsAccess(actor: AuthActor): boolean {
    if (!actorCanReadGiftRequests(actor)) return false;
    return (
        actor.role === "owner" ||
        actorHasPermission(actor, "gift_requests:read_all") ||
        actor.accessScope === "ALL"
    );
}

export function actorCanReadAttribute(
    actor: AuthActor,
    resource: string,
    attribute: string,
): boolean {
    if (actor.role === "owner") return true;
    const match = actor.attributePermissions.find(
        (p) => p.resource === resource && p.attribute === attribute,
    );
    if (match) return match.canRead;
    return actor.role === "admin";
}

export const B2B_DEFAULT_EDITABLE_GIFT_ATTRIBUTES: ReadonlySet<string> = new Set([
    "status",
    "contact_name",
    "contact_job_title",
    "contact_phone",
    "customer_notes",
    "visitor_requests",
]);

export function actorCanEditAttribute(
    actor: AuthActor,
    resource: string,
    attribute: string,
): boolean {
    if (actor.role === "owner") return true;
    const match = actor.attributePermissions.find(
        (p) => p.resource === resource && p.attribute === attribute,
    );
    if (match) return match.canEdit;
    if (actor.role === "admin") return true;
    return (
        actor.role === "b2b" &&
        resource === "gift_requests" &&
        B2B_DEFAULT_EDITABLE_GIFT_ATTRIBUTES.has(attribute)
    );
}

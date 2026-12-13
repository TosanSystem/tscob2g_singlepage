import type {
    box_grades_code,
    gift_requests_status,
} from "@/../generated/prisma/client";
import type { AdminGiftRequestRow } from "@/features/admin/request-types";

export const ADMIN_GIFT_REQUEST_INCLUDE = {
    box_sizes: {
        select: { id: true, code: true, name: true },
    },
    gift_request_items: {
        include: {
            products: {
                select: { image_url: true },
            },
        },
    },
    request_history: {
        orderBy: { created_at: "desc" as const },
    },
};

type PrismaGiftRequestWithRelations = {
    id: number;
    tracking_code: string;
    company_id: number;
    box_size_id: number;
    box_grade: box_grades_code;
    box_price_snapshot: number;
    total_price_snapshot: number;
    company_name_snapshot: string;
    contact_name: string;
    contact_job_title: string | null;
    contact_phone: string;
    contact_email: string | null;
    customer_notes: string | null;
    visitor_requests: unknown;
    status: gift_requests_status;
    submitted_at: Date | null;
    updated_at: Date | null;
    confirmed_at: Date | null;
    delivered_at: Date | null;
    box_sizes: { id: number; code: string; name: string };
    gift_request_items: Array<{
        id: number;
        product_id: number;
        product_name_snapshot: string;
        sku_snapshot: string;
        unit_price_snapshot: number;
        quantity: number;
        products: { image_url: string | null };
    }>;
    request_history: Array<{
        id: number;
        description: string | null;
        created_at: Date | null;
    }>;
};

export function serializeAdminGiftRequests(
    requests: PrismaGiftRequestWithRelations[],
): AdminGiftRequestRow[] {
    return requests.map((item) => ({
        id: item.id,
        tracking_code: item.tracking_code,
        company_id: item.company_id,
        box_size_id: item.box_size_id,
        box_grade: item.box_grade,
        box_price_snapshot: item.box_price_snapshot,
        total_price_snapshot: item.total_price_snapshot,
        company_name_snapshot: item.company_name_snapshot,
        contact_name: item.contact_name,
        contact_job_title: item.contact_job_title,
        contact_phone: item.contact_phone,
        contact_email: item.contact_email,
        customer_notes: item.customer_notes,
        visitor_requests: Array.isArray(item.visitor_requests)
            ? item.visitor_requests.filter(
                  (entry): entry is string => typeof entry === "string",
              )
            : [],
        status: item.status,
        submitted_at: item.submitted_at?.toISOString() ?? null,
        updated_at: item.updated_at?.toISOString() ?? null,
        confirmed_at: item.confirmed_at?.toISOString() ?? null,
        delivered_at: item.delivered_at?.toISOString() ?? null,
        box_sizes: item.box_sizes,
        items: item.gift_request_items.map((giftItem) => ({
            id: giftItem.id,
            product_id: giftItem.product_id,
            product_name_snapshot: giftItem.product_name_snapshot,
            sku_snapshot: giftItem.sku_snapshot,
            unit_price_snapshot: giftItem.unit_price_snapshot,
            quantity: giftItem.quantity,
            image_url: giftItem.products.image_url,
        })),
        history: item.request_history.map((h) => ({
            id: h.id,
            description: h.description,
            created_at: h.created_at?.toISOString() ?? null,
        })),
    }));
}

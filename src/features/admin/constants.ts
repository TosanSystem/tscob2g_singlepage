import type { gift_requests_status } from "@/../generated/prisma/client";

export type StatusMeta = {
    label: string;
    chartColor: string;
    badgeClass: string;
};

export const GIFT_STATUS_META: Record<gift_requests_status, StatusMeta> = {
    AWAITING_CONFIRMATION: {
        label: "در انتظار تایید",
        chartColor: "var(--chart-4)",
        badgeClass:
            "border-warning/40 bg-warning/15 text-warning-foreground",
    },
    CONFIRMED: {
        label: "تایید شده",
        chartColor: "var(--chart-2)",
        badgeClass: "border-info/30 bg-info/15 text-info",
    },
    PREPARING: {
        label: "در حال آماده‌سازی",
        chartColor: "var(--chart-5)",
        badgeClass: "border-primary/25 bg-accent text-accent-foreground",
    },
    READY_FOR_DELIVERY: {
        label: "آماده ارسال",
        chartColor: "var(--chart-1)",
        badgeClass: "border-primary/30 bg-primary/10 text-primary",
    },
    DELIVERED: {
        label: "تحویل شده",
        chartColor: "var(--chart-3)",
        badgeClass: "border-success/30 bg-success/15 text-success",
    },
    CANCELLED: {
        label: "لغو شده",
        chartColor: "var(--muted-foreground)",
        badgeClass: "border-border bg-muted text-muted-foreground",
    },
};

export const GIFT_STATUS_VALUES = [
    "AWAITING_CONFIRMATION",
    "CONFIRMED",
    "PREPARING",
    "READY_FOR_DELIVERY",
    "DELIVERED",
    "CANCELLED",
] as const;

export const ALL_GIFT_STATUSES: gift_requests_status[] = [
    ...GIFT_STATUS_VALUES,
];

export function formatPersianNumber(value: number): string {
    return new Intl.NumberFormat("fa-IR").format(value);
}

export function formatPersianDate(date: Date | string | null | undefined): string {
    if (!date) return "—";
    const parsed = typeof date === "string" ? new Date(date) : date;
    if (Number.isNaN(parsed.getTime())) return "—";

    return new Intl.DateTimeFormat("fa-IR", {
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
    }).format(parsed);
}

export function formatPersianDateTime(
    date: Date | string | null | undefined,
): string {
    if (!date) return "—";
    const parsed = typeof date === "string" ? new Date(date) : date;
    if (Number.isNaN(parsed.getTime())) return "—";

    return new Intl.DateTimeFormat("fa-IR", {
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    }).format(parsed);
}

export const GIFT_REQUEST_ATTRIBUTE_LABELS: Record<string, string> = {
    status: "وضعیت درخواست",
    contact_name: "نام و نام خانوادگی بازدیدکننده",
    contact_job_title: "سمت",
    contact_phone: "شماره تماس",
    company_name_snapshot: "نام شرکت",
    box_size_id: "اندازه جعبه هدیه",
    customer_notes: "یادداشت و توضیحات",
    visitor_requests: "درخواست‌های ثبت‌شده (قیمت/کاتالوگ)",
    assigned_to_user_id: "کارشناس مسئول",
};

export const ACCESS_SCOPE_LABELS: Record<string, string> = {
    ALL: "کل سیستم (ALL)",
    COMPANY: "درخواست‌های شرکت (COMPANY)",
    ASSIGNED: "ارجاع‌شده به کاربر (ASSIGNED)",
    OWN: "فقط موارد شخصی (OWN)",
};

const VISITOR_REQUEST_LABELS: Record<string, string> = {
    corporate_catalog_and_price_list: "دریافت کاتالوگ سازمانی و قیمت محصولات",
    corporate_gifts_price_list: "دریافت لیست قیمت هدایای سازمانی",
    computer_accessories_price_list: "دریافت لیست قیمت لوازم جانبی کامپیوتر",
    corporate_catalog: "دریافت کاتالوگ سازمانی",
};

export function resolveVisitorRequestLabel(code: string): string {
    return VISITOR_REQUEST_LABELS[code] ?? code;
}

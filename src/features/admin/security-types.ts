export const AUDIT_SEVERITIES = ["INFO", "WARNING", "CRITICAL"] as const;

export type AuditSeverity = (typeof AUDIT_SEVERITIES)[number];

export type AdminAuditLogRow = {
    id: number;
    actor_user_id: number | null;
    actor_username: string;
    actor_name: string | null;
    actor_role: string;
    action: string;
    resource: string;
    resource_id: string | null;
    summary: string;
    details: Record<string, unknown> | null;
    ip_address: string | null;
    user_agent: string | null;
    severity: AuditSeverity;
    created_at: string | null;
};

export type SecurityStats = {
    totalLogs: number;
    last24hCount: number;
    warningOrCriticalCount: number;
    uniqueActorsCount: number;
};

export const AUDIT_SEVERITY_META: Record<
    AuditSeverity,
    { label: string; badgeClass: string }
> = {
    INFO: {
        label: "عادی (Info)",
        badgeClass: "border-info/30 bg-info/15 text-info",
    },
    WARNING: {
        label: "هشدار (Warning)",
        badgeClass: "border-warning/30 bg-warning/15 text-warning-foreground",
    },
    CRITICAL: {
        label: "بحرانی (Critical)",
        badgeClass: "border-destructive/30 bg-destructive/15 text-destructive",
    },
};

export const AUDIT_RESOURCE_LABELS: Record<string, string> = {
    auth: "احراز هویت و ورود",
    gift_requests: "درخواست‌های هدیه",
    products: "محصولات",
    categories: "دسته‌بندی‌ها",
    boxes: "جعبه‌ها و گریدها",
    users: "کاربران",
    roles: "نقش‌ها و دسترسی‌ها",
    settings: "تنظیمات سامانه",
    security: "سیستم امنیت",
    sms: "سرویس پیامک",
    erp: "سیستم ERP (تیمیار)",
};

export const AUDIT_ACTION_LABELS: Record<string, string> = {
    AUTH_LOGIN_SUCCESS: "ورود موفق",
    AUTH_LOGIN_FAILED: "ورود ناموفق",
    AUTH_LOGIN_RATE_LIMITED: "مسدودیت تلاش‌های ورود",
    AUTH_LOGIN_FORBIDDEN: "ورود غیرمجاز",
    AUTH_LOGOUT: "خروج از سیستم",
    GIFT_REQUEST_SUBMITTED: "ثبت درخواست هدیه",
    GIFT_REQUEST_RATE_LIMITED: "محدودیت نرخ ثبت درخواست",
    GIFT_REQUEST_STATUS_CHANGED: "تغییر وضعیت درخواست",
    GIFT_REQUEST_UPDATED: "ویرایش درخواست هدیه",
    GIFT_REQUEST_DELETED: "حذف درخواست هدیه",
    GIFT_REQUESTS_EXPORTED: "خروجی اکسل درخواست‌ها",
    PRODUCT_CREATED: "افزودن محصول",
    PRODUCT_UPDATED: "ویرایش محصول",
    PRODUCT_PRICE_UPDATED: "تغییر قیمت محصول",
    PRODUCT_DELETED: "حذف محصول",
    CATEGORY_CREATED: "ایجاد دسته‌بندی",
    CATEGORY_UPDATED: "ویرایش دسته‌بندی",
    CATEGORY_DELETED: "حذف دسته‌بندی",
    BOX_CREATED: "ایجاد جعبه",
    BOX_PRICES_UPDATED: "ویرایش قیمت/مشخصات جعبه",
    BOX_DELETED: "حذف جعبه",
    USER_CREATED: "ایجاد کاربر",
    USER_UPDATED: "ویرایش کاربر",
    USER_DELETED: "حذف کاربر",
    ROLE_CREATED: "ایجاد نقش",
    ROLE_UPDATED: "ویرایش نقش",
    ROLE_DELETED: "حذف نقش",
    SETTINGS_UPDATED: "تغییر تنظیمات",
    SYSTEM_AUDIT_INITIALIZED: "راه‌اندازی گزارش امنیتی",
    SMS_CONFIRMATION_SENT: "ارسال پیامک تاییدیه",
    SMS_CONFIRMATION_FAILED: "خطا در ارسال پیامک تاییدیه",
    ERP_TIMYAR_SYNCED: "ارسال درخواست به تیمیار",
    ERP_TIMYAR_FAILED: "خطا در ارسال به تیمیار",
};

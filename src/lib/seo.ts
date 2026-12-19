export const SITE_NAME = "هدایای سازمانی تسکو (TSCO)";

export const SITE_DEFAULT_TITLE =
    "هدایای سازمانی تسکو (TSCO) | طراحی و سفارش آنلاین جعبه هدیه";

export const SITE_DESCRIPTION =
    "طراحی و سفارش آنلاین جعبه هدایای سازمانی تسکو (TSCO) با امکان انتخاب سایز جعبه، گرید بسته‌بندی و چیدمان زنده محصولات دیجیتال متناسب با نیاز سازمان شما.";

export const SITE_KEYWORDS = [
    "هدایای سازمانی",
    "هدیه سازمانی تسکو",
    "جعبه هدیه سازمانی",
    "پک هدیه شرکتی",
    "گیفت سازمانی",
    "لوازم جانبی کامپیوتر تسکو",
    "TSCO",
    "TSCO B2G",
    "TSCO Corporate Gifts",
];

export function getSiteUrl(): string {
    const raw = process.env.NEXT_PUBLIC_SITE_URL?.trim();
    if (!raw) {
        return "http://localhost:3000";
    }
    return raw.replace(/\/+$/, "");
}

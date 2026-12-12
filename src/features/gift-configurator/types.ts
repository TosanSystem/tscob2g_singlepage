export const BOX_PRODUCT_LIMITS: Record<string, number> = { S: 3, M: 5, L: 8 };

export function getBoxProductLimit(size: string) {
    return BOX_PRODUCT_LIMITS[size] ?? 0;
}

export type GiftBox = {
    id: number;
    code: "S" | "M" | "L";
    name: string;
};

export type Product = {
    id: number;
    category_id: number;
    sku: string;
    name: string;
    description: string | null;
    image_url: string | null;
    is_active: boolean;
    created_at: string;
    updated_at: string;
    product_categories: {
        id: number;
        name: string;
        slug: string;
        description: string | null;
        is_active: boolean;
        created_at: string;
        updated_at: string;
    };
};

export type ProductCategory = {
    id: number;
    name: string;
    slug: string;
    description: string | null;
    is_active: boolean;
    created_at: string;
    updated_at: string;
    _count: {
        products: number;
    };
};

export const VISITOR_REQUEST_OPTIONS = [
    {
        value: "corporate_gifts_price_list",
        prefix: "الف",
        label: "دریافت لیست قیمت هدایای سازمانی",
    },
    {
        value: "computer_accessories_price_list",
        prefix: "ب",
        label: "دریافت لیست قیمت لوازم جانبی کامپیوتر",
    },
    {
        value: "corporate_catalog",
        prefix: "ج",
        label: "دریافت کاتالوگ سازمانی",
    },
] as const;

export type VisitorRequestOption =
    (typeof VISITOR_REQUEST_OPTIONS)[number]["value"];

export type ConfigurationDetails = {
    contactName: string;
    companyName: string;
    jobTitle: string;
    phone: string;
    requests: VisitorRequestOption[];
};

export type SelectedProduct = {
    productId: string;
    quantity: number;
    customization?: string;
};

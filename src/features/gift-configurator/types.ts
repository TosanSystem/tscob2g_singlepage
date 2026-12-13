import type { BoxGradeCode } from "@/features/gift-configurator/pricing";

export type BoxSizeCode = "S" | "M" | "L";

export const BOX_PRODUCT_LIMITS: Record<BoxSizeCode, number> = {
    S: 2,
    M: 3,
    L: 5,
};

export function getBoxProductLimit(size: string) {
    if (size === "S" || size === "M" || size === "L") {
        return BOX_PRODUCT_LIMITS[size];
    }
    return 0;
}

export type BoxGrade = {
    id: number;
    box_size_id: number;
    grade: BoxGradeCode;
    label: string;
    price: number;
};

export type GiftBox = {
    id: number;
    code: BoxSizeCode;
    name: string;
    box_grades: BoxGrade[];
};

export type Product = {
    id: number;
    category_id: number;
    sku: string;
    name: string;
    description: string | null;
    price: number;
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
        value: "corporate_catalog_and_price_list",
        label: "دریافت کاتالوگ سازمانی و قیمت محصولات",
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
    productId: number;
    customization?: string;
};

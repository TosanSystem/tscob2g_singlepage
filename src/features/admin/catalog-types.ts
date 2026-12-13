import { z } from "zod";

import {
    BOX_GRADE_CODES,
    type BoxGradeCode,
} from "@/features/gift-configurator/pricing";
import type { BoxSizeCode } from "@/features/gift-configurator/types";

export const BOX_SIZE_CODES = ["S", "M", "L"] as const;

export type AdminCategoryRow = {
    id: number;
    name: string;
    slug: string;
    description: string | null;
    is_active: boolean;
    productCount: number;
};

export type AdminProductRow = {
    id: number;
    category_id: number;
    sku: string;
    name: string;
    description: string | null;
    price: number;
    image_url: string | null;
    is_active: boolean;
    category_name: string;
};

export type AdminBoxGradeRow = {
    id: number;
    box_size_id: number;
    grade: BoxGradeCode;
    label: string;
    price: number;
};

export type AdminBoxRow = {
    id: number;
    code: BoxSizeCode;
    name: string;
    requestCount: number;
    box_grades: AdminBoxGradeRow[];
};

export function isValidProductImageUrl(value: string): boolean {
    const trimmed = value.trim();
    if (!trimmed) return false;
    if (trimmed.startsWith("/")) return true;

    try {
        const parsed = new URL(trimmed);
        return parsed.protocol === "http:" || parsed.protocol === "https:";
    } catch {
        return false;
    }
}

export const imageUrlSchema = z
    .string()
    .trim()
    .max(500, "آدرس تصویر نباید بیشتر از ۵۰۰ کاراکتر باشد")
    .refine(
        (value) => value === "" || isValidProductImageUrl(value),
        "لینک تصویر باید یک آدرس معتبر با http/https یا مسیر نسبی (شروع با /) باشد",
    );

export const productApiCreateSchema = z.object({
    name: z
        .string()
        .trim()
        .min(2, "نام محصول حداقل ۲ کاراکتر باشد")
        .max(255),
    sku: z
        .string()
        .trim()
        .min(2, "کد کالا (SKU) حداقل ۲ کاراکتر باشد")
        .max(100),
    category_id: z.coerce.number().int().positive("دسته‌بندی را انتخاب کنید"),
    price: z.coerce
        .number()
        .int("قیمت باید عدد صحیح باشد")
        .min(0, "قیمت نمی‌تواند منفی باشد")
        .max(2000000000, "مبلغ بیش از حد مجاز است"),
    description: z.string().trim().max(5000).nullable().optional(),
    image_url: imageUrlSchema.nullable().optional(),
    is_active: z.boolean().default(true),
});

export const productApiPatchSchema = productApiCreateSchema.partial();

export const categoryApiCreateSchema = z.object({
    name: z
        .string()
        .trim()
        .min(2, "نام دسته‌بندی حداقل ۲ کاراکتر باشد")
        .max(150),
    slug: z
        .string()
        .trim()
        .min(2, "اسلاگ حداقل ۲ کاراکتر باشد")
        .max(160)
        .regex(
            /^[a-z0-9-]+$/,
            "اسلاگ فقط می‌تواند شامل حروف کوچک انگلیسی، عدد و خط تیره (-) باشد",
        ),
    description: z.string().trim().max(2000).nullable().optional(),
    is_active: z.boolean().default(true),
});

export const categoryApiPatchSchema = categoryApiCreateSchema.partial();

export const boxGradeInputSchema = z.object({
    grade: z.enum(BOX_GRADE_CODES),
    label: z.string().trim().min(1, "عنوان گرید الزامی است").max(80),
    price: z.coerce
        .number()
        .int("قیمت باید عدد صحیح باشد")
        .min(0, "قیمت نمی‌تواند منفی باشد")
        .max(2000000000, "مبلغ بیش از حد مجاز است"),
});

export const boxApiCreateSchema = z.object({
    code: z.enum(BOX_SIZE_CODES),
    name: z.string().trim().min(2, "نام جعبه حداقل ۲ کاراکتر باشد").max(100),
    grades: z.array(boxGradeInputSchema).min(1),
});

export const boxApiPatchSchema = z.object({
    name: z.string().trim().min(2, "نام جعبه حداقل ۲ کاراکتر باشد").max(100),
    grades: z.array(boxGradeInputSchema).min(1),
});

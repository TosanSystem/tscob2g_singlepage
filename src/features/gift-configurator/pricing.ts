import type { GiftBox, Product } from "@/features/gift-configurator/types";

export const BOX_GRADE_CODES = ["NORMAL", "A", "B", "C"] as const;

export const SELECTABLE_BOX_GRADES = ["A", "B", "C"] as const;

export type BoxGradeCode = (typeof BOX_GRADE_CODES)[number];

export type SelectableBoxGradeCode = (typeof SELECTABLE_BOX_GRADES)[number];

export const BOX_GRADE_LABELS: Record<BoxGradeCode, string> = {
    NORMAL: "استاندارد",
    A: "درجه A",
    B: "درجه B",
    C: "درجه C",
};

const tomanFormatter = new Intl.NumberFormat("fa-IR");

export function formatToman(amount: number): string {
    return `${tomanFormatter.format(Math.max(0, Math.round(amount)))} تومان`;
}

export function formatProductPrice(price: number): string {
    if (!price || price <= 0) {
        return "توافقی";
    }
    return formatToman(price);
}

export function getBoxGradePrice(
    box: GiftBox | null | undefined,
    grade: BoxGradeCode,
): number {
    if (!box?.box_grades?.length) return 0;

    const exact = box.box_grades.find((item) => item.grade === grade);
    if (exact) return exact.price;

    const normal = box.box_grades.find((item) => item.grade === "NORMAL");
    return normal?.price ?? 0;
}

export function calculateBoxPricing(
    box: GiftBox | null | undefined,
    grade: BoxGradeCode,
    selectedProducts: Product[],
) {
    const boxPrice = getBoxGradePrice(box, grade);
    const productsPrice = selectedProducts.reduce(
        (sum, product) => sum + (product.price ?? 0),
        0,
    );
    const totalPrice = boxPrice + productsPrice;
    const hasUnpricedProduct = selectedProducts.some(
        (product) => !product.price || product.price <= 0,
    );

    return {
        boxPrice,
        productsPrice,
        totalPrice,
        hasUnpricedProduct,
    };
}

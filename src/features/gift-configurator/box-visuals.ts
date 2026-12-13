import type { StaticImageData } from "next/image";

import boxBodyImage from "@/assets/images/box/box-body.png";
import boxLidImage from "@/assets/images/box/box-lid.png";
import type {
    BoxSizeCode,
    Product,
    SelectedProduct,
} from "@/features/gift-configurator/types";

export type BoxVisualConfig = {
    openImage: StaticImageData | string;
    lidImage: StaticImageData | string;
    aspectClass: string;
    maxWidthClass: string;
    innerInsetClass: string;
    gridClass: string;
};

export const BOX_VISUALS: Record<BoxSizeCode, BoxVisualConfig> = {
    S: {
        openImage: boxBodyImage,
        lidImage: boxLidImage,
        aspectClass: "aspect-[4/3]",
        maxWidthClass: "max-w-[360px]",
        innerInsetClass: "inset-x-[17%] inset-y-[16%]",
        gridClass: "grid-cols-2",
    },
    M: {
        openImage: boxBodyImage,
        lidImage: boxLidImage,
        aspectClass: "aspect-[4/3]",
        maxWidthClass: "max-w-[460px]",
        innerInsetClass: "inset-x-[17%] inset-y-[16%]",
        gridClass: "grid-cols-3",
    },
    L: {
        openImage: boxBodyImage,
        lidImage: boxLidImage,
        aspectClass: "aspect-[4/3]",
        maxWidthClass: "max-w-[560px]",
        innerInsetClass: "inset-x-[17%] inset-y-[16%]",
        gridClass: "grid-cols-3",
    },
};

export function getBoxVisual(code?: string): BoxVisualConfig {
    if (code === "S" || code === "M" || code === "L") {
        return BOX_VISUALS[code];
    }
    return BOX_VISUALS.M;
}

export type BoxSlotItem = {
    slotKey: string;
    product: Product;
};

export function expandSelectedItems(
    products: Product[],
    selected: Record<number, SelectedProduct>,
): BoxSlotItem[] {
    const slots: BoxSlotItem[] = [];

    for (const product of products) {
        if (!selected[product.id]) continue;

        slots.push({
            slotKey: String(product.id),
            product,
        });
    }

    return slots;
}

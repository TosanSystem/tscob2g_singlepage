import type {
    BoxSizeCode,
    Product,
    SelectedProduct,
} from "@/features/gift-configurator/types";

export type BoxVisualConfig = {
    openImage: string;
    lidImage: string;
    aspectClass: string;
    maxWidthClass: string;
    innerInsetClass: string;
    gridClass: string;
};

export const BOX_VISUALS: Record<BoxSizeCode, BoxVisualConfig> = {
    S: {
        openImage: "/images/boxes/box-s-open.svg",
        lidImage: "/images/boxes/box-s-lid.svg",
        aspectClass: "aspect-[3/2]",
        maxWidthClass: "max-w-[340px]",
        innerInsetClass: "inset-[13%]",
        gridClass: "grid-cols-2",
    },
    M: {
        openImage: "/images/boxes/box-m-open.svg",
        lidImage: "/images/boxes/box-m-lid.svg",
        aspectClass: "aspect-[4/3]",
        maxWidthClass: "max-w-[440px]",
        innerInsetClass: "inset-[12%]",
        gridClass: "grid-cols-3",
    },
    L: {
        openImage: "/images/boxes/box-l-open.svg",
        lidImage: "/images/boxes/box-l-lid.svg",
        aspectClass: "aspect-[16/10]",
        maxWidthClass: "max-w-[540px]",
        innerInsetClass: "inset-[11%]",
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

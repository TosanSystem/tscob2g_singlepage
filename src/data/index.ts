import { productItem } from "@/types/components/products";
import BoxImage from "@/assets/images/box/gift-box.png";

export const boxSizes = [
    {
        id: 1,
        size: "small",
        compatibleFor: "مناسب هدایا با سبک اقتصادی",
    },
    {
        id: 2,
        size: "medium",
        compatibleFor: "مناسب بیشتر سازمان‌ها، تعادل بین کیفیت و ارزش",
    },
    {
        id: 3,
        size: "large",
        compatibleFor: "مناسب هدایای بزرگ و ویژه",
    },
] as const;

export const productItems: productItem[] = [
    { id: 1, imageUrl: BoxImage.src, name: "موس", sku: "TSCO GM 2033" },
    { id: 2, imageUrl: BoxImage.src, name: "موس", sku: "TSCO GM 2033" },
    { id: 3, imageUrl: BoxImage.src, name: "موس", sku: "TSCO GM 2033" },
];

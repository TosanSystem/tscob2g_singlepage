export type BoxSizeCardProps = {
    id: number;
    size: "small" | "medium" | "large";
    compatibleFor: string;
    imageUrl: string;
    featured?: boolean;
    limit: number;
};

export type BoxLimitCardProps = {
    size: BoxSizeCardProps["size"];
    limit: BoxSizeCardProps["limit"];
    selected: number;
};

export const sizeConfig = {
    small: {
        label: "S",
        text: "کوچک",
    },
    medium: {
        label: "M",
        text: "متوسط",
        featured: true,
    },
    large: {
        label: "L",
        text: "بزرگ",
    },
} as const;





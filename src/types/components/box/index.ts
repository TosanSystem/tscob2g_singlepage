export type BoxSizeCardProps = {
    id: number;
    size: "small" | "medium" | "large";
    compatibleFor: string;
    imageUrl: string;
    featured?: boolean;
};

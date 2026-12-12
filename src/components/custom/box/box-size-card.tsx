import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { BoxSizeCardProps } from "@/types/components/box";
import { GiftIcon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import Image from "next/image";

type Props = BoxSizeCardProps & {
    selected: boolean;
    onSelect: () => void;
};

const sizeConfig = {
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

const BoxSizeCard = ({
    id,
    size,
    compatibleFor,
    imageUrl,
    featured,
    selected,
    onSelect,
}: Props) => {
    const currentSize = sizeConfig[size] ?? sizeConfig.small;

    return (
        <Card
            area-id={`box-${id}`}
            className={`relative flex h-full min-w-0 flex-col overflow-hidden rounded-xl p-0 shadow-none ${
                selected
                    ? "border-primary ring-1 ring-red-500"
                    : "border-border"
            }`}
        >
            {featured == true && (
                <span className="absolute left-2 top-2  rounded-md bg-red-600 px-3 py-1 text-[10px] font-medium text-white">
                    محبوب‌ترین
                </span>
            )}

            <CardContent className="flex flex-1 flex-row items-center gap-2 p-3 sm:gap-3 sm:p-3.5">
                {/* Box Image */}
                <div className="relative flex h-20 w-20 shrink-0 items-center justify-center sm:h-24 sm:w-24">
                    <Image
                        src={imageUrl}
                        alt={`جعبه سایز ${currentSize.text}`}
                        width={112}
                        height={112}
                        className="h-full w-full object-contain"
                    />
                </div>

                {/* Box Information */}
                <div className="flex min-w-0 flex-1 flex-col items-start gap-1 text-right">
                    <h3
                        className={`text-4xl font-bold leading-none ${
                            selected ? "text-primary" : "text-foreground"
                        }`}
                    >
                        {currentSize.label}
                    </h3>

                    <p className="text-sm font-medium text-foreground">
                        جعبه {currentSize.text}
                    </p>

                    <p className="mt-1 line-clamp-2 text-xs leading-5 text-muted-foreground">
                        {compatibleFor}
                    </p>
                </div>
            </CardContent>

            <CardFooter className="mt-auto border-0 p-3 pt-0">
                <Button
                    variant={selected ? "default" : "outline"}
                    onClick={onSelect}
                    className={`w-full gap-1.5 text-xs ${
                        selected
                            ? "bg-red-600 text-white hover:bg-red-700"
                            : "border-border"
                    }`}
                >
                    <HugeiconsIcon
                        icon={GiftIcon}
                        data-icon="inline-start"
                        size={24}
                        className="size-5"
                    />
                    انتخاب جعبه {currentSize.text}
                </Button>
            </CardFooter>
        </Card>
    );
};

export default BoxSizeCard;

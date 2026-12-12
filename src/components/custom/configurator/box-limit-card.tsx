import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { BoxLimitCardProps, sizeConfig } from "@/types/components/box";
import Image from "next/image";
import BoxImage from "@/assets/images/box/gift-box.png";
import { productItems } from "@/data";
import ProductItem from "../products/product-item";
import { Button } from "@/components/ui/button";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowLeft02Icon } from "@hugeicons/core-free-icons";

const BoxLimitCard = ({ limit, size, selected }: BoxLimitCardProps) => {
    const currentSize = sizeConfig[size] ?? sizeConfig.small;
    const progress = limit > 0 ? Math.min((selected / limit) * 100, 100) : 0;

    return (
        <Card className="flex h-full w-full flex-col">
            <CardContent className="flex flex-1 flex-col gap-4 p-4">
                {/* Selected Box */}
                <div className="flex w-full items-center gap-4">
                    <div className="relative size-20 shrink-0">
                        <Image
                            src={BoxImage}
                            alt="جعبه هدیه انتخاب شده"
                            fill
                            sizes="80px"
                            className="object-contain"
                        />
                    </div>

                    <div className="flex min-w-0 flex-col gap-1">
                        <h3 className="text-base font-semibold">
                            جعبه انتخاب شده
                        </h3>

                        <p className="text-sm text-muted-foreground">
                            جعبه {currentSize.text}{" "}
                            <span className="font-medium text-primary">
                                ({currentSize.label})
                            </span>
                        </p>
                    </div>
                </div>
            </CardContent>

            {/* Selection Progress */}
            <div className="flex w-full flex-col gap-3 p-4 border-0">
                <div className="flex w-full items-center justify-between gap-2">
                    <p className="text-sm font-medium">محصولات انتخاب شده</p>

                    <p className="shrink-0 text-sm tabular-nums text-muted-foreground">
                        {selected}/{limit}
                    </p>
                </div>

                <Progress
                    value={progress}
                    className="h-2 w-full rounded-full"
                />
            </div>

            <div className="flex w-full flex-col gap-3 p-4 border-t">
                <p className="text-sm font-medium text-foreground">
                    محصولات انتخاب شده {`(${selected})`}
                </p>

                <div className="flex flex-col scroll-auto overflow-y-auto max-h-64 gap-1.5">
                    {productItems.map((p, idx) => (
                        <ProductItem
                            id={p.id}
                            key={idx}
                            imageUrl={p.imageUrl}
                            name={p.name}
                            sku={p.sku}
                        />
                    ))}
                </div>
            </div>

            <CardFooter>
                <Button className={"w-full"}>
                    ادامه و ثبت اطلاعات
                    <HugeiconsIcon
                        icon={ArrowLeft02Icon}
                        data-icon="inline-start"
                        className="size-5"
                        size={18}
                    />
                </Button>
            </CardFooter>
        </Card>
    );
};

export default BoxLimitCard;

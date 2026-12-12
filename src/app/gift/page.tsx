"use client";

import { useState } from "react";

import BoxSizeCard from "@/components/custom/box/box-size-card";
import { Card, CardContent } from "@/components/ui/card";
import BoxImage from "@/assets/images/box/gift-box.png";

const boxSizes = [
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

export default function GiftPage() {
    const [selectedSize, setSelectedSize] = useState<number>(2);

    return (
        <section className="container mx-auto w-full py-8">
            <Card className="w-full rounded-xl">
                <CardContent className="w-full p-4 sm:p-5">
                    <div className="mb-5 text-center">
                        <h1 className="text-xl font-bold">
                            1. اندازه جعبه هدیه خود را انتخاب کنید
                        </h1>
                        <p className="mt-1 text-sm text-muted-foreground">
                            هر جعبه ظرفیت استاندارد مشخصی دارد
                        </p>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
                        {boxSizes.map((box) => (
                            <BoxSizeCard
                                key={box.id}
                                id={box.id}
                                size={box.size}
                                compatibleFor={box.compatibleFor}
                                imageUrl={BoxImage.src}
                                selected={selectedSize === box.id}
                                onSelect={() => setSelectedSize(box.id)}
                                featured={box.size === "medium"}
                            />
                        ))}
                    </div>
                </CardContent>
            </Card>
        </section>
    );
}

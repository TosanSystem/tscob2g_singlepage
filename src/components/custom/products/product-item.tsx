import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { productItem } from "@/types/components/products";
import { XIcon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import Image from "next/image";
import React from "react";

const ProductItem = ({ id, imageUrl, sku, name }: productItem) => {
    return (
        <Card
            area-id={`product-${id}`}
            className="relative flex h-full min-w-0 flex-col overflow-hidden rounded-xl shadow-none border "
        >
            <CardContent className="flex">
                <div className="relative flex h-20 w-20 shrink-0 items-center justify-center sm:h-12 sm:w-12">
                    <Image
                        src={imageUrl}
                        alt={`جعبه سایز`}
                        width={112}
                        height={112}
                        className="h-full w-full object-contain"
                    />
                </div>
                <div className="flex flex-col items-start justify-center align-middle flex-1 gap-1 text-right mr-3">
                    <h4 className="text-foreground">{name}</h4>
                    <p className="text-sm text-muted-foreground">{sku}</p>
                </div>
                <Button size={"icon-xs"} variant={"ghost"} className={"text-primary"}>
                    <HugeiconsIcon icon={XIcon} className="size-4" />
                </Button>
            </CardContent>
        </Card>
    );
};

export default ProductItem;

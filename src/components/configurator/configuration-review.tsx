"use client";

import Image from "next/image";
import { ImageIcon, Package, Plus, X } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import { useConfigurationStore } from "@/features/gift-configurator/stores/configuration-store";
import {
    getBoxProductLimit,
    type Product,
} from "@/features/gift-configurator/types";

export function ConfigurationReview({ products }: { products: Product[] }) {
    const selected = useConfigurationStore((state) => state.selected);
    const removeProduct = useConfigurationStore((state) => state.removeProduct);
    const box = useConfigurationStore((state) => state.box);

    const items = products.filter((product) => selected[product.id]);

    const productCount = items.reduce(
        (sum, item) => sum + (selected[item.id]?.quantity ?? 1),
        0,
    );

    const productLimit = getBoxProductLimit(box?.code ?? "M");

    return (
        <section>
            <Card className="py-6 sm:py-8">
                <CardHeader className="px-4 pb-2 text-center sm:px-6">
                    <CardTitle className="text-lg font-bold">
                        ۳. مرور نهایی انتخاب‌ها
                    </CardTitle>
                    <CardDescription className="text-xs">
                        پیش از ثبت درخواست، انتخاب‌های خود را بررسی کنید.
                    </CardDescription>
                </CardHeader>

                <CardContent className="px-4 sm:px-6">
                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                        {items.slice(0, 3).map((item) => (
                            <Card key={item.id} size="sm" className="py-3">
                                <CardContent className="flex items-center gap-3 px-3">
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="icon-xs"
                                        aria-label={`حذف ${item.name}`}
                                        onClick={() => removeProduct(item.id)}
                                        className="self-start text-destructive"
                                    >
                                        <X />
                                    </Button>

                                    <div className="relative flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-muted">
                                        {item.image_url ? (
                                            <Image
                                                src={item.image_url}
                                                alt={item.name}
                                                fill
                                                sizes="48px"
                                                className="object-cover"
                                            />
                                        ) : (
                                            <ImageIcon
                                                size={24}
                                                className="text-muted-foreground"
                                            />
                                        )}
                                    </div>

                                    <div className="min-w-0">
                                        <p className="truncate text-xs font-semibold">
                                            {item.name}
                                        </p>

                                        <p className="truncate text-[10px] text-muted-foreground">
                                            {item.sku}
                                        </p>

                                        <Badge
                                            variant="ghost"
                                            className="mt-1 text-[10px] font-semibold text-primary"
                                        >
                                            تعداد:{" "}
                                            {selected[item.id]?.quantity ?? 1}
                                        </Badge>
                                    </div>
                                </CardContent>
                            </Card>
                        ))}

                        {items.length > 3 && (
                            <Card
                                size="sm"
                                className="justify-center border border-dashed"
                            >
                                <CardContent className="text-center text-xs text-muted-foreground">
                                    و {items.length - 3} محصول دیگر
                                </CardContent>
                            </Card>
                        )}

                        <a
                            href="#products"
                            className={buttonVariants({
                                variant: "outline",
                                className:
                                    "h-auto min-h-20 gap-2 border-dashed text-xs text-muted-foreground hover:border-primary hover:text-primary",
                            })}
                        >
                            <Plus size={18} />
                            افزودن محصول دیگر
                        </a>

                        <Card size="sm" className="justify-center bg-muted/60">
                            <CardContent className="flex items-center justify-between">
                                <div>
                                    <p className="text-[10px] text-muted-foreground">
                                        تعداد محصولات
                                    </p>

                                    <p
                                        dir="ltr"
                                        className="text-base font-bold text-primary"
                                    >
                                        {productCount} / {productLimit}
                                    </p>
                                </div>

                                <Package className="text-primary" size={23} />
                            </CardContent>
                        </Card>
                    </div>
                </CardContent>
            </Card>
        </section>
    );
}

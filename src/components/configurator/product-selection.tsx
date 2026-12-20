"use client";

import Image from "next/image";
import { Check, CircleHelp, ImageIcon, Package, Trash2 } from "lucide-react";
import { useMemo, useRef, useState } from "react";

import BoxImage from "@/assets/images/box/gift-box.png";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import {
    Card,
    CardContent,
    CardDescription,
    CardFooter,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";

import {
    calculateBoxPricing,
    formatToman,
} from "@/features/gift-configurator/pricing";
import { useConfigurationStore } from "@/features/gift-configurator/stores/configuration-store";
import { useFlyAnimationStore } from "@/features/gift-configurator/stores/fly-animation-store";

import {
    getBoxProductLimit,
    type Product,
    type ProductCategory,
} from "@/features/gift-configurator/types";

export function ProductSelection({
    products,
    categories,
}: {
    products: Product[];
    categories: ProductCategory[];
}) {
    const [activeCategory, setActiveCategory] = useState<number | null>(
        categories[0]?.id ?? null,
    );
    const productImageRefs = useRef<Record<number, HTMLDivElement | null>>({});
    const launchToBox = useFlyAnimationStore((state) => state.launchToBox);

    const box = useConfigurationStore((state) => state.box);
    const grade = useConfigurationStore((state) => state.grade);
    const selected = useConfigurationStore((state) => state.selected);
    const toggleProduct = useConfigurationStore((state) => state.toggleProduct);
    const removeProduct = useConfigurationStore((state) => state.removeProduct);

    const selectedProducts = useMemo(
        () => products.filter((product) => selected[product.id]),
        [products, selected],
    );

    const productCount = selectedProducts.length;

    const { totalPrice } = useMemo(
        () => calculateBoxPricing(box, grade, selectedProducts),
        [box, grade, selectedProducts],
    );

    const productLimit = getBoxProductLimit(box?.code ?? "M");

    const visibleProducts = useMemo(
        () =>
            products.filter(
                (product) => product.category_id === activeCategory,
            ),
        [products, activeCategory],
    );

    const progress =
        productLimit > 0
            ? Math.min(100, (productCount / productLimit) * 100)
            : 0;

    return (
        <section id="products">
            <Card className="py-6 sm:py-8">
                <CardHeader className="px-4 pb-2 text-center sm:px-6">
                    <CardTitle className="text-lg font-bold sm:text-xl">
                        ۲. محصولات مورد علاقه‌تان را انتخاب کنید
                    </CardTitle>

                    <CardDescription className="text-xs">
                        محصولات را از دسته‌بندی‌ها انتخاب کنید؛ تعداد کل به
                        اندازه جعبه محدود است.
                    </CardDescription>
                </CardHeader>

                <CardContent className="px-3 sm:px-6">
                    <div className="grid gap-4 sm:gap-6 lg:grid-cols-[185px_minmax(0,1fr)_250px] lg:items-start">
                        {/* Mobile Category Selector (replaces horizontal slider) */}
                        <div className="flex flex-col gap-1.5 lg:hidden">
                            <span className="text-[11px] font-semibold text-muted-foreground">
                                دسته‌بندی محصولات
                            </span>
                            {(() => {
                                const activeCat = categories.find(
                                    (c) => c.id === activeCategory,
                                );
                                const categoryItems = categories.map(
                                    (category) => ({
                                        value: String(category.id),
                                        label: `${category.name} (${category._count.products})`,
                                    }),
                                );

                                return (
                                    <Select
                                        value={
                                            activeCategory !== null
                                                ? String(activeCategory)
                                                : ""
                                        }
                                        items={categoryItems}
                                        onValueChange={(val) => {
                                            if (val) {
                                                setActiveCategory(Number(val));
                                            }
                                        }}
                                    >
                                        <SelectTrigger
                                            aria-label="دسته‌بندی محصولات"
                                            className="h-10 w-full text-xs font-semibold"
                                        >
                                            <span className="flex min-w-0 items-center gap-2">
                                                <Package
                                                    size={15}
                                                    className="shrink-0 text-primary"
                                                />
                                                <SelectValue placeholder="انتخاب دسته‌بندی">
                                                    {activeCat
                                                        ? `${activeCat.name} (${activeCat._count.products})`
                                                        : undefined}
                                                </SelectValue>
                                            </span>
                                        </SelectTrigger>
                                        <SelectContent>
                                            {categories.map((category) => (
                                                <SelectItem
                                                    key={category.id}
                                                    value={String(category.id)}
                                                >
                                                    <span className="flex w-full items-center justify-between gap-3">
                                                        <span>
                                                            {category.name}
                                                        </span>
                                                        <span className="text-[11px] tabular-nums text-muted-foreground">
                                                            (
                                                            {
                                                                category._count
                                                                    .products
                                                            }
                                                            )
                                                        </span>
                                                    </span>
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                );
                            })()}
                        </div>

                        {/* Desktop Categories Sidebar */}
                        <nav
                            aria-label="دسته‌بندی محصولات"
                            className="hidden gap-2 lg:flex lg:flex-col lg:border-l lg:border-border lg:pl-4"
                        >
                            {categories.map((category) => {
                                const isActive = activeCategory === category.id;

                                return (
                                    <Button
                                        key={category.id}
                                        type="button"
                                        variant={
                                            isActive ? "default" : "outline"
                                        }
                                        size="sm"
                                        onClick={() =>
                                            setActiveCategory(category.id)
                                        }
                                        aria-pressed={isActive}
                                        className="w-full shrink-0 justify-between text-xs"
                                    >
                                        <span className="flex items-center gap-2">
                                            <Package size={14} />
                                            {category.name}
                                        </span>

                                        <span className="text-[11px] tabular-nums opacity-75">
                                            ({category._count.products})
                                        </span>
                                    </Button>
                                );
                            })}
                        </nav>

                        {/* Products */}
                        <div className="grid auto-rows-max grid-cols-2 content-start items-stretch gap-2.5 self-start sm:gap-4 md:grid-cols-3">
                            {visibleProducts.map((product) => {
                                const active = Boolean(selected[product.id]);

                                const wouldExceedLimit =
                                    !active && productCount >= productLimit;

                                return (
                                    <Card
                                        key={product.id}
                                        size="sm"
                                        className={`justify-between py-2.5 text-center sm:py-3.5 ${
                                            active ? "ring-2 ring-primary" : ""
                                        }`}
                                    >
                                        <CardContent className="flex flex-col items-center px-2.5 sm:px-3.5">
                                            <div
                                                ref={(el) => {
                                                    productImageRefs.current[
                                                        product.id
                                                    ] = el;
                                                }}
                                                className="relative flex h-20 w-full items-center justify-center overflow-hidden rounded-lg bg-muted/50 text-foreground sm:h-24"
                                            >
                                                {product.image_url ? (
                                                    <Image
                                                        src={product.image_url}
                                                        alt={product.name}
                                                        fill
                                                        sizes="(max-width: 640px) 45vw, 220px"
                                                        className="object-contain p-1"
                                                    />
                                                ) : (
                                                    <ImageIcon
                                                        size={34}
                                                        strokeWidth={1.35}
                                                    />
                                                )}
                                            </div>

                                            <div className="mt-2 w-full">
                                                <p className="line-clamp-2 text-[11px] font-semibold leading-snug sm:text-xs">
                                                    {product.name}
                                                </p>

                                                <p className="mt-0.5 truncate text-[10px] text-muted-foreground sm:text-[11px]">
                                                    {product.sku}
                                                </p>

                                                {product.description && (
                                                    <p
                                                        title={
                                                            product.description
                                                        }
                                                        className="mt-1 hidden line-clamp-1 text-[10px] text-muted-foreground sm:block"
                                                    >
                                                        {product.description}
                                                    </p>
                                                )}
                                            </div>
                                        </CardContent>

                                        <CardFooter className="border-0 bg-transparent px-2.5 pb-2.5 pt-2 sm:px-3.5 sm:pb-3.5">
                                            <Button
                                                type="button"
                                                size="sm"
                                                variant={
                                                    active
                                                        ? "default"
                                                        : "outline"
                                                }
                                                disabled={wouldExceedLimit}
                                                className="h-8 w-full px-2 text-[11px] sm:text-xs"
                                                onClick={() => {
                                                    if (
                                                        !active &&
                                                        !wouldExceedLimit
                                                    ) {
                                                        launchToBox({
                                                            productId:
                                                                product.id,
                                                            sourceEl:
                                                                productImageRefs
                                                                    .current[
                                                                    product.id
                                                                ] ?? null,
                                                            imageUrl:
                                                                product.image_url,
                                                            alt: product.name,
                                                        });
                                                    }
                                                    toggleProduct(product);
                                                }}
                                            >
                                                {active ? (
                                                    <>
                                                        <Check data-icon="inline-start" />
                                                        انتخاب شده
                                                    </>
                                                ) : wouldExceedLimit ? (
                                                    <>
                                                        <span className="sm:hidden">
                                                            ظرفیت تکمیل
                                                        </span>
                                                        <span className="hidden sm:inline">
                                                            ظرفیت تعداد تکمیل است
                                                        </span>
                                                    </>
                                                ) : (
                                                    "انتخاب"
                                                )}
                                            </Button>
                                        </CardFooter>
                                    </Card>
                                );
                            })}

                            {visibleProducts.length === 0 && (
                                <p className="col-span-full py-10 text-center text-sm text-muted-foreground">
                                    محصولی در این دسته موجود نیست.
                                </p>
                            )}
                        </div>

                        {/* Selection Summary (desktop only — mobile uses floating bottom dock) */}
                        <aside className="hidden lg:sticky lg:top-4 lg:block lg:self-start">
                            <Card size="sm" className="py-4">
                                <CardHeader className="flex flex-row items-center justify-between space-y-0 px-4">
                                    <CardTitle className="text-sm font-bold">
                                        ظرفیت جعبه
                                    </CardTitle>

                                    <CircleHelp
                                        size={16}
                                        className="text-primary"
                                    />
                                </CardHeader>

                                <CardContent className="flex flex-col gap-4 px-4">
                                    <div className="rounded-lg bg-muted/50 p-3 text-center">
                                        <Image
                                            src={BoxImage}
                                            alt="جعبه انتخاب‌شده"
                                            width={64}
                                            height={64}
                                            className="mx-auto size-16 object-contain"
                                        />

                                        <p className="mt-2 text-xs font-semibold">
                                            جعبه انتخاب‌شده
                                        </p>

                                        <p className="mt-1 text-xs">
                                            {box
                                                ? `${box.name} (${box.code})`
                                                : "جعبه متوسط (M)"}
                                        </p>

                                        <Badge
                                            variant="ghost"
                                            className="mt-1.5 text-[11px] font-bold text-primary"
                                        >
                                            حداکثر {productLimit} محصول
                                        </Badge>

                                        <div className="mt-3 flex justify-between text-[10px] text-muted-foreground">
                                            <span>تعداد انتخاب‌شده</span>

                                            <span dir="ltr">
                                                {productCount} / {productLimit}
                                            </span>
                                        </div>

                                        <Progress
                                            value={progress}
                                            aria-label="تعداد محصولات انتخاب‌شده"
                                            className="mt-2"
                                        />

                                        {selectedProducts.length > 0 && (
                                            <div className="mt-3 flex items-center justify-between border-t border-border/60 pt-2.5 text-[11px]">
                                                <span className="text-muted-foreground">
                                                    جمع کل باکس
                                                </span>
                                                <span className="font-bold text-primary tabular-nums">
                                                    {formatToman(totalPrice)}
                                                </span>
                                            </div>
                                        )}

                                        {productCount > productLimit && (
                                            <p className="mt-2 text-[10px] font-medium text-primary">
                                                تعداد محصولات از حد جعبه بیشتر
                                                است؛ تعداد را کاهش دهید.
                                            </p>
                                        )}
                                    </div>

                                    <div>
                                        <div className="flex items-center justify-between">
                                            <span className="text-xs font-semibold">
                                                محصولات انتخاب‌شده
                                            </span>

                                            <span className="text-[10px] text-muted-foreground">
                                                {productCount} / {productLimit}
                                            </span>
                                        </div>

                                        <div className="mt-2 flex flex-col gap-2">
                                            {selectedProducts.length > 0 ? (
                                                selectedProducts.map(
                                                    (product) => (
                                                        <Card
                                                            key={product.id}
                                                            size="sm"
                                                            className="py-2.5"
                                                        >
                                                            <CardContent className="flex items-center justify-between gap-2 px-2.5">
                                                                <div className="flex min-w-0 items-center gap-2">
                                                                    <div className="relative flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-md bg-muted">
                                                                        {product.image_url ? (
                                                                            <Image
                                                                                src={
                                                                                    product.image_url
                                                                                }
                                                                                alt={
                                                                                    product.name
                                                                                }
                                                                                fill
                                                                                sizes="36px"
                                                                                className="object-cover"
                                                                            />
                                                                        ) : (
                                                                            <Package
                                                                                size={
                                                                                    19
                                                                                }
                                                                                className="text-foreground"
                                                                            />
                                                                        )}
                                                                    </div>

                                                                    <div className="min-w-0">
                                                                        <p className="truncate text-[10px] font-semibold">
                                                                            {
                                                                                product.name
                                                                            }
                                                                        </p>

                                                                        <p className="truncate text-[9px] text-muted-foreground">
                                                                            {
                                                                                product.sku
                                                                            }
                                                                        </p>
                                                                    </div>
                                                                </div>

                                                                <Button
                                                                    type="button"
                                                                    variant="ghost"
                                                                    size="icon-xs"
                                                                    aria-label={`حذف ${product.name}`}
                                                                    onClick={() =>
                                                                        removeProduct(
                                                                            product.id,
                                                                        )
                                                                    }
                                                                    className="shrink-0 text-destructive"
                                                                >
                                                                    <Trash2 />
                                                                </Button>
                                                            </CardContent>
                                                        </Card>
                                                    ),
                                                )
                                            ) : (
                                                <p className="rounded-lg border border-dashed p-4 text-center text-[11px] text-muted-foreground">
                                                    هنوز محصولی انتخاب نشده است.
                                                </p>
                                            )}
                                        </div>
                                    </div>
                                </CardContent>

                                <CardFooter className="p-4">
                                    <a
                                        href="#box-preview"
                                        className={buttonVariants({
                                            className:
                                                "w-full gap-2 text-xs font-bold",
                                        })}
                                    >
                                        مشاهده پیش‌نمایش و قیمت جعبه
                                        <span aria-hidden="true">←</span>
                                    </a>
                                </CardFooter>
                            </Card>
                        </aside>
                    </div>
                </CardContent>
            </Card>
        </section>
    );
}

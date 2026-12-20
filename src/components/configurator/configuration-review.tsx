"use client";

import Image from "next/image";
import { useMemo } from "react";
import { ArrowLeft, ArrowRight, Check, ImageIcon, Trash2 } from "lucide-react";

import { GiftBoxPreview } from "@/components/configurator/gift-box-preview";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { formatPersianNumber } from "@/features/admin/constants";
import { expandSelectedItems } from "@/features/gift-configurator/box-visuals";
import {
    BOX_GRADE_LABELS,
    calculateBoxPricing,
    formatToman,
    SELECTABLE_BOX_GRADES,
} from "@/features/gift-configurator/pricing";
import { useConfigurationStore } from "@/features/gift-configurator/stores/configuration-store";
import {
    getBoxProductLimit,
    type Product,
} from "@/features/gift-configurator/types";

export function ConfigurationReview({
    products,
    onBack,
    onNext,
}: {
    products: Product[];
    onBack: () => void;
    onNext: () => void;
}) {
    const selected = useConfigurationStore((state) => state.selected);
    const removeProduct = useConfigurationStore((state) => state.removeProduct);
    const box = useConfigurationStore((state) => state.box);
    const grade = useConfigurationStore((state) => state.grade);
    const toggleGrade = useConfigurationStore((state) => state.toggleGrade);

    const boxCode = box?.code ?? "M";
    const productLimit = getBoxProductLimit(boxCode);

    const selectedProducts = useMemo(
        () => products.filter((product) => selected[product.id]),
        [products, selected],
    );

    const slotItems = useMemo(
        () => expandSelectedItems(products, selected),
        [products, selected],
    );

    const { totalPrice, hasUnpricedProduct } = useMemo(
        () => calculateBoxPricing(box, grade, selectedProducts),
        [box, grade, selectedProducts],
    );

    return (
        <section id="box-preview" className="mx-auto flex w-full max-w-5xl flex-col gap-6">
            <div className="mx-auto max-w-xl text-center">
                <h2 className="text-xl font-black tracking-tight text-foreground sm:text-2xl">
                    پیش‌نمایش جعبه و انتخاب گرید بسته‌بندی
                </h2>
                <p className="mt-1.5 text-xs leading-6 text-muted-foreground sm:text-sm">
                    چیدمان محصولات را بررسی کنید و در صورت تمایل گرید بسته‌بندی
                    جعبه را ارتقا دهید.
                </p>
            </div>

            <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start">
                {/* Inspection stage */}
                <div className="flex flex-col items-center justify-center rounded-2xl bg-muted/35 p-4 ring-1 ring-border/70 sm:p-6 lg:min-h-[420px]">
                    <GiftBoxPreview
                        boxCode={boxCode}
                        boxName={box?.name}
                        items={slotItems}
                        interactive
                        onRemoveItem={removeProduct}
                    />
                    <p className="mt-4 text-xs text-muted-foreground">
                        {box?.name ?? "جعبه متوسط"} ({boxCode}) — ظرفیت پرشده:{" "}
                        <span
                            dir="ltr"
                            className="font-bold text-foreground tabular-nums"
                        >
                            {slotItems.length} / {productLimit}
                        </span>
                    </p>
                </div>

                {/* Grade & summary panel */}
                <aside className="flex flex-col gap-4 rounded-2xl bg-card p-4 ring-1 ring-border/80 sm:p-5">
                    {/* Live overall price */}
                    <div className="flex flex-col gap-1">
                        <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-muted-foreground">
                                جمع برآوردی باکس
                            </span>
                            <Badge variant="secondary" className="text-[10px]">
                                {grade === "NORMAL"
                                    ? "بسته‌بندی استاندارد"
                                    : BOX_GRADE_LABELS[grade]}
                            </Badge>
                        </div>

                        {selectedProducts.length > 0 ? (
                            <p className="mt-1 text-2xl font-black text-primary tabular-nums">
                                {formatToman(totalPrice)}
                            </p>
                        ) : (
                            <p className="mt-1 text-xs text-muted-foreground">
                                هیچ محصولی انتخاب نشده است.
                            </p>
                        )}

                        {hasUnpricedProduct && (
                            <p className="text-[11px] text-muted-foreground">
                                برخی محصولات قیمت توافقی دارند.
                            </p>
                        )}
                    </div>

                    <Separator />

                    {/* Grade selector */}
                    <div className="flex flex-col gap-2">
                        <span className="text-xs font-bold text-foreground">
                            ارتقای گرید جعبه (اختیاری)
                        </span>
                        <div className="grid grid-cols-3 gap-2">
                            {SELECTABLE_BOX_GRADES.map((tier) => {
                                const active = grade === tier;
                                return (
                                    <Button
                                        key={tier}
                                        type="button"
                                        variant={active ? "default" : "outline"}
                                        size="sm"
                                        aria-pressed={active}
                                        onClick={() => toggleGrade(tier)}
                                        className="h-9 justify-center gap-1.5 text-xs font-bold"
                                    >
                                        {active && <Check size={13} />}
                                        <span>{BOX_GRADE_LABELS[tier]}</span>
                                    </Button>
                                );
                            })}
                        </div>
                        <p className="text-[11px] leading-5 text-muted-foreground">
                            با انتخاب مجدد گرید فعال، بسته‌بندی به حالت استاندارد
                            برمی‌گردد.
                        </p>
                    </div>

                    <Separator />

                    {/* Selected items list */}
                    <div className="flex flex-col gap-2">
                        <div className="flex items-center justify-between text-xs">
                            <span className="font-bold text-foreground">
                                محصولات انتخاب‌شده
                            </span>
                            <span className="text-muted-foreground tabular-nums">
                                {formatPersianNumber(selectedProducts.length)}{" "}
                                مورد
                            </span>
                        </div>

                        {selectedProducts.length > 0 ? (
                            <div className="flex flex-col gap-2">
                                {selectedProducts.map((product) => (
                                    <div
                                        key={product.id}
                                        className="flex items-center justify-between gap-2.5 rounded-xl bg-muted/40 p-2 ring-1 ring-border/60"
                                    >
                                        <div className="flex min-w-0 items-center gap-2.5">
                                            <div className="relative size-10 shrink-0 overflow-hidden rounded-lg bg-card ring-1 ring-border/60">
                                                {product.image_url ? (
                                                    <Image
                                                        src={product.image_url}
                                                        alt={product.name}
                                                        fill
                                                        sizes="40px"
                                                        className="object-contain p-1"
                                                    />
                                                ) : (
                                                    <ImageIcon
                                                        size={16}
                                                        className="m-auto mt-3 text-muted-foreground"
                                                    />
                                                )}
                                            </div>
                                            <div className="min-w-0">
                                                <p className="truncate text-xs font-semibold text-foreground">
                                                    {product.name}
                                                </p>
                                                <p className="truncate text-[10px] text-muted-foreground">
                                                    {product.sku}
                                                </p>
                                            </div>
                                        </div>

                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="icon-xs"
                                            aria-label={`حذف ${product.name}`}
                                            onClick={() =>
                                                removeProduct(product.id)
                                            }
                                            className="shrink-0 text-muted-foreground hover:text-destructive"
                                        >
                                            <Trash2 size={14} />
                                        </Button>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <p className="rounded-xl border border-dashed border-border p-4 text-center text-xs text-muted-foreground">
                                هنوز محصولی داخل جعبه قرار ندارد.
                            </p>
                        )}
                    </div>

                    {/* Step actions */}
                    <div className="flex flex-col gap-2 pt-2">
                        <Button
                            type="button"
                            size="lg"
                            disabled={slotItems.length === 0}
                            onClick={onNext}
                            className="h-10 w-full gap-2 text-xs font-bold"
                        >
                            <span>تکمیل اطلاعات و ثبت</span>
                            <ArrowLeft size={15} />
                        </Button>
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={onBack}
                            className="h-9 w-full gap-1.5 text-xs font-semibold"
                        >
                            <ArrowRight size={14} />
                            <span>تغییر محصولات</span>
                        </Button>
                    </div>
                </aside>
            </div>
        </section>
    );
}

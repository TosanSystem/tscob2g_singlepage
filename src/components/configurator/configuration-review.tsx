"use client";

import { useMemo } from "react";
import { ArrowLeft, Check, Package, Plus, Sparkles } from "lucide-react";

import { GiftBoxPreview } from "@/components/configurator/gift-box-preview";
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
import { Separator } from "@/components/ui/separator";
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

export function ConfigurationReview({ products }: { products: Product[] }) {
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
        <section id="box-preview">
            <Card className="py-6 sm:py-8">
                <CardHeader className="px-4 pb-2 text-center sm:px-6">
                    <CardTitle className="text-lg font-bold sm:text-xl">
                        ۳. پیش‌نمایش زنده و قیمت جعبه هدیه شما
                    </CardTitle>
                    <CardDescription className="text-xs">
                        چیدمان محصولات انتخاب‌شده را مشاهده کنید و در صورت نیاز
                        گرید بسته‌بندی جعبه را ارتقا دهید.
                    </CardDescription>
                </CardHeader>

                <CardContent className="px-4 py-4 sm:px-6">
                    <div className="grid items-center gap-6 lg:grid-cols-[minmax(0,1fr)_330px]">
                        <GiftBoxPreview
                            boxCode={boxCode}
                            boxName={box?.name}
                            items={slotItems}
                            interactive
                            onRemoveItem={removeProduct}
                        />

                        {/* Live Price & Box Grade Panel beside/below box */}
                        <Card className="bg-muted/30 py-4">
                            <CardHeader className="px-4 pb-2">
                                <div className="flex items-center justify-between gap-2">
                                    <CardTitle className="text-sm font-bold">
                                        خلاصه قیمت باکس
                                    </CardTitle>
                                    <Badge
                                        variant="secondary"
                                        className="text-[10px]"
                                    >
                                        {grade === "NORMAL"
                                            ? "بسته‌بندی استاندارد"
                                            : BOX_GRADE_LABELS[grade]}
                                    </Badge>
                                </div>
                                {selectedProducts.length > 0 ? (
                                    <p className="mt-2 text-xl font-black text-primary tabular-nums sm:text-2xl">
                                        {formatToman(totalPrice)}
                                    </p>
                                ) : (
                                    <p className="mt-2 text-xs text-muted-foreground">
                                        پس از انتخاب حداقل یک محصول، قیمت کل
                                        محاسبه می‌شود.
                                    </p>
                                )}
                            </CardHeader>

                            <CardContent className="flex flex-col gap-3 px-4 pt-1">
                                {selectedProducts.length > 0 && (
                                    <p className="text-[11px] text-muted-foreground">
                                        شامل {selectedProducts.length} محصول
                                        انتخاب‌شده و جعبه با{" "}
                                        {grade === "NORMAL"
                                            ? "بسته‌بندی استاندارد"
                                            : BOX_GRADE_LABELS[grade]}
                                    </p>
                                )}

                                {hasUnpricedProduct && (
                                    <p className="text-[11px] text-muted-foreground">
                                        برخی محصولات انتخاب‌شده قیمت توافقی
                                        دارند.
                                    </p>
                                )}

                                <Separator />

                                <div className="flex flex-col gap-2">
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="flex items-center gap-1.5 text-xs font-bold">
                                            <Sparkles
                                                size={14}
                                                className="text-primary"
                                            />
                                            انتخاب گرید جعبه (اختیاری)
                                        </span>
                                    </div>

                                    <div className="grid grid-cols-3 gap-2">
                                        {SELECTABLE_BOX_GRADES.map((tier) => {
                                            const active = grade === tier;

                                            return (
                                                <Button
                                                    key={tier}
                                                    type="button"
                                                    variant={
                                                        active
                                                            ? "default"
                                                            : "outline"
                                                    }
                                                    size="sm"
                                                    aria-pressed={active}
                                                    onClick={() =>
                                                        toggleGrade(tier)
                                                    }
                                                    className="justify-center gap-1.5 text-xs font-bold"
                                                >
                                                    {active && (
                                                        <Check size={14} />
                                                    )}
                                                    <span>
                                                        {BOX_GRADE_LABELS[tier]}
                                                    </span>
                                                </Button>
                                            );
                                        })}
                                    </div>

                                    <p className="text-[11px] leading-4 text-muted-foreground sm:text-[10px]">
                                        گرید انتخاب‌شده به‌صورت خودکار در قیمت کل
                                        باکس محاسبه می‌شود؛ برای بازگشت به حالت
                                        استاندارد مجدداً روی گرید فعال کلیک کنید.
                                    </p>
                                </div>
                            </CardContent>
                        </Card>
                    </div>
                </CardContent>

                <CardFooter className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                    <div className="flex items-center gap-3">
                        <Package className="text-primary" size={22} />
                        <div>
                            <p className="text-xs font-semibold">
                                {box
                                    ? `${box.name} (${box.code})`
                                    : "جعبه متوسط (M)"}
                            </p>
                            <p className="text-[11px] text-muted-foreground">
                                ظرفیت پرشده:{" "}
                                <span
                                    dir="ltr"
                                    className="font-bold text-primary"
                                >
                                    {slotItems.length} / {productLimit}
                                </span>
                            </p>
                        </div>
                    </div>

                    <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
                        <a
                            href="#products"
                            className={buttonVariants({
                                variant: "outline",
                                size: "sm",
                                className:
                                    "h-9 w-full gap-2 text-xs font-semibold sm:w-auto",
                            })}
                        >
                            <Plus size={15} />
                            تغییر محصولات
                        </a>
                        <a
                            href="#customer-info"
                            className={buttonVariants({
                                size: "sm",
                                className:
                                    "h-9 w-full gap-2 text-xs font-bold sm:w-auto sm:px-5",
                            })}
                        >
                            ادامه و ثبت اطلاعات
                            <ArrowLeft size={14} />
                        </a>
                    </div>
                </CardFooter>
            </Card>
        </section>
    );
}

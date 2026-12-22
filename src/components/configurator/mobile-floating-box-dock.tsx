"use client";

import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ChevronUp, ImageIcon, Plus, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

import { GiftBoxPreview } from "@/components/configurator/gift-box-preview";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EASE_OUT_EXPO } from "@/components/ui/motion";
import { Progress } from "@/components/ui/progress";
import {
    expandSelectedItems,
    getBoxVisual,
} from "@/features/gift-configurator/box-visuals";
import {
    calculateBoxPricing,
    formatToman,
} from "@/features/gift-configurator/pricing";
import { useConfigurationStore } from "@/features/gift-configurator/stores/configuration-store";
import { useFlyAnimationStore } from "@/features/gift-configurator/stores/fly-animation-store";
import {
    getBoxProductLimit,
    type Product,
} from "@/features/gift-configurator/types";

export function MobileFloatingBoxDock({
    products,
    onContinue,
}: {
    products: Product[];
    onContinue: () => void;
}) {
    const dockBoxRef = useRef<HTMLDivElement | null>(null);
    const [previewOpen, setPreviewOpen] = useState(false);

    const registerMobileBoxTarget = useFlyAnimationStore(
        (state) => state.registerMobileBoxTarget,
    );
    const mobileLandPulse = useFlyAnimationStore(
        (state) => state.mobileLandPulse,
    );

    const box = useConfigurationStore((state) => state.box);
    const grade = useConfigurationStore((state) => state.grade);
    const selected = useConfigurationStore((state) => state.selected);
    const removeProduct = useConfigurationStore((state) => state.removeProduct);

    useEffect(() => {
        registerMobileBoxTarget(dockBoxRef.current);
        return () => registerMobileBoxTarget(null);
    }, [registerMobileBoxTarget]);

    const selectedProducts = useMemo(
        () => products.filter((product) => selected[product.id]),
        [products, selected],
    );

    const slotItems = useMemo(
        () => expandSelectedItems(products, selected),
        [products, selected],
    );

    const boxCode = box?.code ?? "M";
    const visual = getBoxVisual(boxCode);
    const productLimit = getBoxProductLimit(boxCode);
    const productCount = selectedProducts.length;
    const emptySlotsCount = Math.max(0, productLimit - productCount);
    const progress =
        productLimit > 0
            ? Math.min(100, (productCount / productLimit) * 100)
            : 0;

    const { totalPrice } = useMemo(
        () => calculateBoxPricing(box, grade, selectedProducts),
        [box, grade, selectedProducts],
    );

    return (
        <div
            aria-label="نوار خلاصه جعبه هدیه"
            className="fixed inset-x-0 bottom-0 z-40 border-t border-border/80 bg-background/95 shadow-[0_-10px_30px_-10px_rgba(0,0,0,0.14)] backdrop-blur-md lg:hidden"
        >
            {/* Expandable live full box preview tray */}
            <AnimatePresence initial={false}>
                {previewOpen && (
                    <motion.div
                        key="mobile-box-tray"
                        data-lenis-prevent=""
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.28, ease: EASE_OUT_EXPO }}
                        className="overflow-hidden border-b border-border/70 bg-muted/30"
                    >
                        <div className="mx-auto max-h-[55dvh] w-full max-w-2xl overflow-y-auto px-3 py-3">
                            <div className="mb-2 flex items-center justify-between gap-2">
                                <span className="text-xs font-bold text-foreground">
                                    پیش‌نمایش زنده جعبه {boxCode}
                                </span>
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon-xs"
                                    aria-label="بستن پیش‌نمایش جعبه"
                                    onClick={() => setPreviewOpen(false)}
                                >
                                    <X size={15} />
                                </Button>
                            </div>

                            <GiftBoxPreview
                                boxCode={boxCode}
                                boxName={box?.name}
                                items={slotItems}
                                interactive={false}
                                compact
                                onRemoveItem={removeProduct}
                            />

                            {selectedProducts.length === 0 && (
                                <p className="mt-2 text-center text-[11px] text-muted-foreground">
                                    با انتخاب هر محصول، تصویر آن داخل جعبه قرار
                                    می‌گیرد.
                                </p>
                            )}
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Compact 2-row dock bar */}
            <div className="mx-auto flex w-full max-w-2xl flex-col gap-2 px-3 pt-2.5 pb-[max(0.6rem,env(safe-area-inset-bottom))]">
                {/* Row 1: Clean open-box drop target + summary + actions */}
                <div className="flex items-center gap-2.5">
                    <div ref={dockBoxRef} className="relative size-11 shrink-0">
                        <motion.button
                            key={mobileLandPulse}
                            type="button"
                            onClick={() => setPreviewOpen((prev) => !prev)}
                            aria-expanded={previewOpen}
                            aria-label="نمایش یا بستن پیش‌نمایش زنده جعبه"
                            initial={mobileLandPulse > 0 ? { scale: 1 } : false}
                            animate={
                                mobileLandPulse > 0
                                    ? {
                                          scale: [1, 1.18, 0.95, 1],
                                      }
                                    : { scale: 1 }
                            }
                            transition={{
                                duration: 0.42,
                                ease: [0.22, 1, 0.36, 1],
                            }}
                            className={`relative flex size-full items-center justify-center rounded-xl bg-muted/65 ring-1 transition-colors ${
                                mobileLandPulse > 0
                                    ? "ring-primary/50"
                                    : "ring-border/80"
                            }`}
                        >
                            <Image
                                src={visual.openImage}
                                alt={`جعبه ${boxCode}`}
                                fill
                                unoptimized={
                                    typeof visual.openImage === "string" &&
                                    visual.openImage.endsWith(".svg")
                                }
                                sizes="44px"
                                className="select-none object-contain p-1"
                            />
                            <Badge
                                dir="ltr"
                                className="absolute -top-1.5 -right-1.5 z-10 h-4.5 min-w-8 justify-center px-1 text-[10px] font-bold tabular-nums shadow-xs"
                            >
                                {productCount}/{productLimit}
                            </Badge>
                        </motion.button>
                    </div>

                    <div className="flex min-w-0 flex-1 flex-col gap-1">
                        <div className="flex items-baseline justify-between gap-2">
                            <span className="truncate text-xs font-bold text-foreground">
                                جعبه {boxCode}
                            </span>
                            {productCount > 0 ? (
                                <span className="shrink-0 text-xs font-black text-primary tabular-nums">
                                    {formatToman(totalPrice)}
                                </span>
                            ) : (
                                <span className="truncate text-[10px] text-muted-foreground">
                                    محصولی انتخاب کنید
                                </span>
                            )}
                        </div>
                        <Progress
                            value={progress}
                            aria-label="ظرفیت پرشده جعبه"
                            className="h-1.5"
                        />
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5">
                        <Button
                            type="button"
                            variant="outline"
                            size="icon-sm"
                            aria-expanded={previewOpen}
                            aria-label={
                                previewOpen
                                    ? "بستن پیش‌نمایش جعبه"
                                    : "باز کردن پیش‌نمایش جعبه"
                            }
                            onClick={() => setPreviewOpen((prev) => !prev)}
                            className="size-9 shrink-0"
                        >
                            <ChevronUp
                                size={15}
                                className={`transition-transform duration-200 ${
                                    previewOpen ? "rotate-180" : ""
                                }`}
                            />
                        </Button>

                        <Button
                            type="button"
                            size="sm"
                            disabled={
                                productCount === 0 ||
                                productCount > productLimit
                            }
                            onClick={() => {
                                setPreviewOpen(false);
                                onContinue();
                            }}
                            className="h-8 shrink-0 gap-1 px-2.5 text-[11px] font-bold"
                        >
                            <span>ادامه</span>
                            <ArrowLeft size={13} />
                        </Button>
                    </div>
                </div>

                {/* Row 2: Crisp, readable product slot strip */}
                <div
                    role="list"
                    aria-label="محصولات داخل جعبه"
                    className="flex items-center justify-center gap-2"
                >
                    <AnimatePresence mode="popLayout" initial={false}>
                        {selectedProducts.map((product) => (
                            <motion.div
                                key={product.id}
                                role="listitem"
                                layout
                                initial={{ scale: 0.65, opacity: 0 }}
                                animate={{ scale: 1, opacity: 1 }}
                                exit={{ scale: 0.65, opacity: 0 }}
                                transition={{
                                    duration: 0.24,
                                    ease: EASE_OUT_EXPO,
                                }}
                                className="relative size-10 shrink-0 rounded-lg bg-card ring-1 ring-border shadow-2xs"
                            >
                                {product.image_url ? (
                                    <Image
                                        src={product.image_url}
                                        alt={product.name}
                                        fill
                                        sizes="40px"
                                        className="object-contain p-1"
                                    />
                                ) : (
                                    <div className="flex size-full items-center justify-center text-muted-foreground">
                                        <ImageIcon size={16} />
                                    </div>
                                )}

                                <button
                                    type="button"
                                    onClick={() => removeProduct(product.id)}
                                    aria-label={`حذف ${product.name}`}
                                    className="absolute -top-1.5 -left-1.5 z-10 flex size-4 items-center justify-center rounded-full bg-destructive text-destructive-foreground shadow-xs after:absolute after:-inset-2"
                                >
                                    <X size={10} strokeWidth={2.5} />
                                </button>
                            </motion.div>
                        ))}
                    </AnimatePresence>

                    {Array.from({ length: emptySlotsCount }).map((_, idx) => (
                        <div
                            key={`dock-empty-${idx}`}
                            role="listitem"
                            aria-label="جای خالی محصول"
                            className="flex size-10 shrink-0 items-center justify-center rounded-lg border border-dashed border-border/80 bg-muted/35 text-muted-foreground/60"
                        >
                            <Plus size={13} />
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}

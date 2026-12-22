"use client";

import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import { ImageIcon, X } from "lucide-react";
import { useEffect, useRef } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EASE_OUT_EXPO } from "@/components/ui/motion";
import {
    getBoxVisual,
    type BoxSlotItem,
} from "@/features/gift-configurator/box-visuals";
import { useFlyAnimationStore } from "@/features/gift-configurator/stores/fly-animation-store";
import {
    getBoxProductLimit,
    type BoxSizeCode,
} from "@/features/gift-configurator/types";

type GiftBoxPreviewProps = {
    boxCode: BoxSizeCode;
    boxName?: string;
    items: BoxSlotItem[];
    lidClosed?: boolean;
    interactive?: boolean;
    compact?: boolean;
    onRemoveItem?: (productId: number) => void;
};

export function GiftBoxPreview({
    boxCode,
    boxName,
    items,
    lidClosed = false,
    interactive = false,
    compact = false,
    onRemoveItem,
}: GiftBoxPreviewProps) {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const registerBoxTarget = useFlyAnimationStore(
        (state) => state.registerBoxTarget,
    );
    const flyingItems = useFlyAnimationStore((state) => state.flyingItems);

    useEffect(() => {
        if (!interactive) return;
        registerBoxTarget(containerRef.current);
        return () => registerBoxTarget(null);
    }, [interactive, registerBoxTarget]);

    const visual = getBoxVisual(boxCode);
    const limit = getBoxProductLimit(boxCode);
    const emptySlotsCount = interactive ? Math.max(0, limit - items.length) : 0;
    const label = boxName ? `جعبه ${boxName}` : `جعبه ${boxCode}`;

    return (
        <div
            ref={containerRef}
            className={`relative mx-auto w-full overflow-visible ${
                compact ? "max-w-[200px] sm:max-w-[260px]" : visual.maxWidthClass
            } ${visual.aspectClass}`}
        >
            {/* Layer 1: Top-down open box (without lid) */}
            <Image
                src={visual.openImage}
                alt={`${label} (نمای باز از بالا)`}
                fill
                unoptimized={
                    typeof visual.openImage === "string" &&
                    visual.openImage.endsWith(".svg")
                }
                sizes={compact ? "(max-width: 640px) 200px, 260px" : "(max-width: 640px) 90vw, 560px"}
                className="select-none object-contain"
                priority
            />

            {/* Layer 2: Dynamic product PNG copies placed inside the box */}
            <div
                className={`absolute ${visual.innerInsetClass} z-10 grid ${visual.gridClass} place-items-center gap-2 sm:gap-3`}
            >
                <AnimatePresence mode="popLayout">
                    {items.map((slot) => {
                        const isInFlight =
                            interactive &&
                            flyingItems.some(
                                (flying) => flying.productId === slot.product.id,
                            );

                        return (
                            <motion.div
                                key={slot.slotKey}
                                layout
                                title={slot.product.name}
                                initial={{ opacity: 0, scale: 0.72, y: -14 }}
                                animate={{ opacity: 1, scale: 1, y: 0 }}
                                exit={{ opacity: 0, scale: 0.7, y: -8 }}
                                transition={{
                                    duration: 0.42,
                                    delay: isInFlight ? 0.58 : 0,
                                    ease: EASE_OUT_EXPO,
                                    layout: {
                                        type: "spring",
                                        stiffness: 320,
                                        damping: 26,
                                    },
                                }}
                                className="group relative flex h-full w-full items-center justify-center"
                            >
                                <div
                                    className={`relative h-full w-full min-h-12 transition-transform duration-200 ${
                                        compact
                                            ? "scale-110"
                                            : "scale-115 group-hover:scale-120"
                                    }`}
                                >
                                    {slot.product.image_url ? (
                                        <Image
                                            src={slot.product.image_url}
                                            alt={slot.product.name}
                                            fill
                                            sizes={compact ? "88px" : "130px"}
                                            className="object-contain drop-shadow-md"
                                        />
                                    ) : (
                                        <div className="flex h-full w-full items-center justify-center text-muted-foreground">
                                            <ImageIcon
                                                size={compact ? 22 : 28}
                                                strokeWidth={1.5}
                                            />
                                        </div>
                                    )}
                                </div>

                                {interactive && onRemoveItem && (
                                    <Button
                                        type="button"
                                        variant="destructive"
                                        size="icon-xs"
                                        aria-label={`حذف ${slot.product.name}`}
                                        onClick={() =>
                                            onRemoveItem(slot.product.id)
                                        }
                                        className="absolute -top-1 -left-1 z-10 size-5 rounded-full opacity-100 shadow-xs transition-opacity after:absolute after:-inset-2 sm:opacity-0 sm:group-hover:opacity-100"
                                    >
                                        <X />
                                    </Button>
                                )}
                            </motion.div>
                        );
                    })}
                </AnimatePresence>

                {Array.from({ length: emptySlotsCount }).map((_, idx) => (
                    <div
                        key={`empty-slot-${idx}`}
                        data-box-slot="empty"
                        aria-hidden="true"
                        className="flex h-full w-full max-h-24 items-center justify-center rounded-lg border border-dashed border-primary-foreground/25 bg-primary-foreground/10"
                    >
                        <span className="text-[10px] text-primary-foreground/60">
                            +
                        </span>
                    </div>
                ))}
            </div>

            {/* Empty-state hint when interactive and no products are selected */}
            {interactive && items.length === 0 && (
                <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
                    <Badge
                        variant="outline"
                        className="bg-background/90 px-3 py-1 text-[11px] text-muted-foreground shadow-xs backdrop-blur-xs"
                    >
                        محصولی انتخاب کنید تا داخل جعبه قرار بگیرد
                    </Badge>
                </div>
            )}

            {/* Layer 3: Animated box lid closing over the contents */}
            <motion.div
                aria-hidden={!lidClosed}
                initial={false}
                animate={
                    lidClosed
                        ? { y: 0, scale: 1, opacity: 1 }
                        : { y: -42, scale: 1.06, opacity: 0 }
                }
                transition={{ duration: 0.72, ease: EASE_OUT_EXPO }}
                className={`pointer-events-none absolute inset-0 z-20 will-change-transform ${
                    lidClosed ? "drop-shadow-xl" : ""
                }`}
            >
                <Image
                    src={visual.lidImage}
                    alt={`${label} (درب بسته)`}
                    fill
                    unoptimized={
                        typeof visual.lidImage === "string" &&
                        visual.lidImage.endsWith(".svg")
                    }
                    sizes={compact ? "(max-width: 640px) 200px, 260px" : "(max-width: 640px) 90vw, 560px"}
                    className="select-none object-contain"
                />
            </motion.div>
        </div>
    );
}

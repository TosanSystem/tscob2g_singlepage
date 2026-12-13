"use client";

import Image from "next/image";
import { ImageIcon, X } from "lucide-react";
import { useEffect, useRef } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
                compact ? "max-w-[300px]" : visual.maxWidthClass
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
                sizes={compact ? "300px" : "(max-width: 640px) 90vw, 560px"}
                className="select-none object-contain"
                priority
            />

            {/* Layer 2: Dynamic product PNG copies placed inside the box */}
            <div
                className={`absolute ${visual.innerInsetClass} z-10 grid ${visual.gridClass} place-items-center gap-2 sm:gap-3`}
            >
                {items.map((slot) => {
                    const isInFlight =
                        interactive &&
                        flyingItems.some(
                            (flying) => flying.productId === slot.product.id,
                        );

                    return (
                        <div
                            key={slot.slotKey}
                            title={slot.product.name}
                            style={
                                isInFlight
                                    ? { animationDelay: "620ms" }
                                    : undefined
                            }
                            className="animate-box-item-in group relative flex h-full w-full items-center justify-center"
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
                                    className="absolute -top-1 -left-1 z-10 size-5 rounded-full opacity-100 shadow-xs transition-opacity sm:opacity-0 sm:group-hover:opacity-100"
                                >
                                    <X />
                                </Button>
                            )}
                        </div>
                    );
                })}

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
            <div
                aria-hidden={!lidClosed}
                className={`pointer-events-none absolute inset-0 z-20 transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    lidClosed
                        ? "translate-y-0 scale-100 opacity-100 drop-shadow-xl"
                        : "-translate-y-10 scale-[1.06] opacity-0"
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
                    sizes={compact ? "300px" : "(max-width: 640px) 90vw, 560px"}
                    className="select-none object-contain"
                />
            </div>
        </div>
    );
}

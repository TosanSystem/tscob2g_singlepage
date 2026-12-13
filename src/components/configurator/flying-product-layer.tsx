"use client";

import Image from "next/image";
import { ImageIcon } from "lucide-react";
import type { CSSProperties } from "react";

import { useFlyAnimationStore } from "@/features/gift-configurator/stores/fly-animation-store";

type FlyingXStyle = CSSProperties & {
    "--fly-dx": string;
};

type FlyingYStyle = CSSProperties & {
    "--fly-dy": string;
};

export function FlyingProductLayer() {
    const flyingItems = useFlyAnimationStore((state) => state.flyingItems);
    const removeFlyingItem = useFlyAnimationStore(
        (state) => state.removeFlyingItem,
    );

    if (flyingItems.length === 0) return null;

    return (
        <div
            aria-hidden="true"
            className="pointer-events-none fixed inset-0 z-50 overflow-hidden"
        >
            {flyingItems.map((item) => {
                const xStyle: FlyingXStyle = {
                    left: item.from.x,
                    top: item.from.y,
                    width: item.from.width,
                    height: item.from.height,
                    "--fly-dx": `${item.dx}px`,
                };

                const yStyle: FlyingYStyle = {
                    "--fly-dy": `${item.dy}px`,
                };

                return (
                    <div
                        key={item.id}
                        style={xStyle}
                        onAnimationEnd={() => removeFlyingItem(item.id)}
                        className="animate-product-fly-x fixed"
                    >
                        <div
                            style={yStyle}
                            className="animate-product-fly-y relative flex h-full w-full items-center justify-center"
                        >
                            {item.imageUrl ? (
                                <Image
                                    src={item.imageUrl}
                                    alt={item.alt}
                                    fill
                                    sizes="120px"
                                    className="object-contain drop-shadow-lg"
                                />
                            ) : (
                                <ImageIcon
                                    size={36}
                                    strokeWidth={1.35}
                                    className="text-primary drop-shadow-md"
                                />
                            )}
                        </div>
                    </div>
                );
            })}
        </div>
    );
}

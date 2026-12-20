"use client";

import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import { ImageIcon } from "lucide-react";

import { useFlyAnimationStore } from "@/features/gift-configurator/stores/fly-animation-store";

export function FlyingProductLayer() {
    const flyingItems = useFlyAnimationStore((state) => state.flyingItems);
    const removeFlyingItem = useFlyAnimationStore(
        (state) => state.removeFlyingItem,
    );

    return (
        <div
            aria-hidden="true"
            className="pointer-events-none fixed inset-0 z-[55] overflow-hidden"
        >
            <AnimatePresence>
                {flyingItems.map((item) => (
                    <motion.div
                        key={item.id}
                        style={{
                            left: item.from.x,
                            top: item.from.y,
                            width: item.from.width,
                            height: item.from.height,
                        }}
                        initial={{ x: 0, y: 0, scale: 1, opacity: 1 }}
                        animate={{
                            x: [0, item.dx],
                            y: item.targetIsMobile
                                ? [0, -44, item.dy + 4, item.dy]
                                : [0, -52, item.dy + 4, item.dy],
                            scale: item.targetIsMobile
                                ? [1, 1.18, Math.max(item.endScale, 0.62), item.endScale]
                                : [1, 1.24, 1.12, item.endScale],
                            opacity: [1, 1, 1, 0],
                        }}
                        transition={{
                            duration: 0.72,
                            times: [0, 0.28, 0.82, 1],
                            ease: [0.22, 1, 0.36, 1],
                        }}
                        onAnimationComplete={() => removeFlyingItem(item.id)}
                        className="fixed will-change-transform"
                    >
                        <div className="relative flex h-full w-full items-center justify-center">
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
                    </motion.div>
                ))}
            </AnimatePresence>
        </div>
    );
}

"use client";

import Image from "next/image";
import { ArrowLeft, Check, Gift } from "lucide-react";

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
import { MotionStagger, MotionStaggerItem } from "@/components/ui/motion";
import {
    BOX_GRADE_LABELS,
    SELECTABLE_BOX_GRADES,
} from "@/features/gift-configurator/pricing";
import { useConfigurationStore } from "@/features/gift-configurator/stores/configuration-store";
import {
    getBoxProductLimit,
    type GiftBox,
} from "@/features/gift-configurator/types";

const BOX_CARD_IMAGE_SIZE_CLASS: Record<string, string> = {
    S: "h-14 w-14 sm:h-16 sm:w-16",
    M: "h-18 w-18 sm:h-20 sm:w-20",
    L: "h-22 w-22 sm:h-24 sm:w-24",
};

export function BoxSelection({ boxes }: { boxes: GiftBox[] }) {
    const box = useConfigurationStore((state) => state.box);
    const selectBox = useConfigurationStore((state) => state.selectBox);

    return (
        <section id="box-size">
            <Card className="py-6 sm:py-8">
                <CardHeader className="px-4 pb-2 text-center sm:px-6">
                    <CardTitle className="text-lg font-bold sm:text-xl">
                        ۱. اندازه جعبه هدیه خود را انتخاب کنید
                    </CardTitle>

                    <CardDescription className="text-xs">
                        برای هر اندازه جعبه، تعداد محصولات مشخص است
                    </CardDescription>
                </CardHeader>

                <CardContent className="px-3 sm:px-6">
                    <MotionStagger className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
                        {boxes.map((item) => {
                            const active = box?.id === item.id;
                            const size = item.code;

                            return (
                                <MotionStaggerItem
                                    key={item.id}
                                    whileHover={{ y: -3 }}
                                    transition={{
                                        type: "spring",
                                        stiffness: 360,
                                        damping: 24,
                                    }}
                                    className="flex"
                                >
                                    <Card
                                        className={`relative w-full justify-between py-4 transition ${
                                            active
                                                ? "bg-primary/5 ring-2 ring-primary"
                                                : "hover:ring-primary/50"
                                        }`}
                                    >
                                    {size === "M" && (
                                        <Badge className="absolute left-3 top-3 z-10 text-[10px] font-bold">
                                            محبوب‌ترین
                                        </Badge>
                                    )}

                                    {/* Box image + information */}
                                    <CardContent className="flex min-w-0 flex-row items-center gap-3 pt-2 sm:flex-col sm:text-center lg:flex-row lg:text-right">
                                        <div className="flex h-22 w-22 shrink-0 items-center justify-center sm:h-24 sm:w-24">
                                            <div
                                                className={`relative ${
                                                    BOX_CARD_IMAGE_SIZE_CLASS[
                                                        size
                                                    ] ?? "h-14 w-14 sm:h-16 sm:w-16"
                                                }`}
                                            >
                                                <Image
                                                    src={BoxImage.src}
                                                    alt={`جعبه ${item.name}`}
                                                    fill
                                                    sizes="96px"
                                                    className="object-contain"
                                                />
                                            </div>
                                        </div>

                                        <div className="min-w-0 w-full">
                                            <span className="font-mono text-3xl font-black italic leading-none text-foreground sm:text-4xl">
                                                {size}
                                            </span>

                                            <p className="mt-1.5 text-sm font-semibold sm:mt-2">
                                                {item.name}
                                            </p>

                                            <Badge
                                                variant="ghost"
                                                className="mt-1.5 text-[11px] font-bold text-primary"
                                            >
                                                حداکثر{" "}
                                                {getBoxProductLimit(size)} محصول
                                            </Badge>

                                            <ul
                                                aria-label={`گریدهای قابل انتخاب ${item.name}`}
                                                className="mt-2.5 flex flex-col gap-1.5 text-[11px] text-muted-foreground"
                                            >
                                                {SELECTABLE_BOX_GRADES.map(
                                                    (tier) => (
                                                        <li
                                                            key={tier}
                                                            className="flex items-center justify-start gap-1.5 rounded-md bg-muted/50 px-2 py-1 font-medium text-foreground sm:justify-center lg:justify-start"
                                                        >
                                                            <span
                                                                aria-hidden="true"
                                                                className="size-1.5 shrink-0 rounded-full bg-primary"
                                                            />
                                                            <span>
                                                                {
                                                                    BOX_GRADE_LABELS[
                                                                        tier
                                                                    ]
                                                                }
                                                            </span>
                                                        </li>
                                                    ),
                                                )}
                                            </ul>
                                        </div>
                                    </CardContent>

                                    <CardFooter className="border-0 bg-transparent px-4 pb-4 pt-2">
                                        <Button
                                            type="button"
                                            variant={
                                                active ? "default" : "outline"
                                            }
                                            aria-pressed={active}
                                            onClick={() => selectBox(item)}
                                            className="w-full text-xs font-semibold"
                                        >
                                            {active ? (
                                                <Check data-icon="inline-start" />
                                            ) : (
                                                <Gift data-icon="inline-start" />
                                            )}
                                            انتخاب جعبه {size}
                                        </Button>
                                    </CardFooter>
                                </Card>
                                </MotionStaggerItem>
                            );
                        })}
                    </MotionStagger>
                </CardContent>

                <CardFooter className="flex justify-center border-0 bg-transparent px-4 pt-2 sm:justify-end sm:px-6">
                    <a
                        href="#products"
                        className={buttonVariants({
                            size: "sm",
                            className:
                                "h-9 w-full gap-2 text-xs font-bold sm:w-auto sm:px-5",
                        })}
                    >
                        ادامه به انتخاب محصولات
                        <ArrowLeft size={14} />
                    </a>
                </CardFooter>
            </Card>
        </section>
    );
}

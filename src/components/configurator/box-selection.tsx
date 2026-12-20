"use client";

import Image from "next/image";
import { ArrowLeft, Check } from "lucide-react";

import BoxImage from "@/assets/images/box/gift-box.png";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatPersianNumber } from "@/features/admin/constants";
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
    S: "h-16 w-16 sm:h-20 sm:w-20",
    M: "h-20 w-20 sm:h-24 sm:w-24",
    L: "h-24 w-24 sm:h-28 sm:w-28",
};

export function BoxSelection({
    boxes,
    onNext,
}: {
    boxes: GiftBox[];
    onNext: () => void;
}) {
    const box = useConfigurationStore((state) => state.box);
    const selectBox = useConfigurationStore((state) => state.selectBox);

    return (
        <section id="box-size" className="mx-auto flex w-full max-w-4xl flex-col gap-6 sm:gap-8">
            <div className="mx-auto max-w-xl text-center">
                <h2 className="text-xl font-black tracking-tight text-foreground sm:text-2xl lg:text-3xl">
                    اندازه جعبه هدیه را انتخاب کنید
                </h2>
                <p className="mt-2 text-xs leading-6 text-muted-foreground sm:text-sm">
                    ظرفیت هر جعبه بر اساس تعداد محصولات متفاوت است. گرید
                    بسته‌بندی را در مرحله بعد مشخص می‌کنید.
                </p>
            </div>

            <div
                role="radiogroup"
                aria-label="اندازه جعبه هدیه"
                className="grid grid-cols-1 gap-3.5 sm:grid-cols-3 sm:gap-4 lg:gap-5"
            >
                {boxes.map((item) => {
                    const active = box?.id === item.id;
                    const size = item.code;
                    const limit = getBoxProductLimit(size);

                    return (
                        <button
                            key={item.id}
                            type="button"
                            role="radio"
                            aria-checked={active}
                            onClick={() => selectBox(item)}
                            className={`group relative flex flex-row items-center gap-4 rounded-2xl p-4 text-right transition-all outline-none focus-visible:ring-2 focus-visible:ring-ring sm:flex-col sm:items-center sm:justify-between sm:gap-5 sm:p-6 sm:text-center ${
                                active
                                    ? "bg-primary/[0.04] ring-2 ring-primary shadow-sm"
                                    : "bg-card ring-1 ring-border hover:ring-foreground/30"
                            }`}
                        >
                            {size === "M" && (
                                <Badge className="absolute top-3 left-3 text-[10px] font-bold">
                                    محبوب‌ترین
                                </Badge>
                            )}

                            {/* Progressive box visual */}
                            <div className="flex h-24 w-24 shrink-0 items-center justify-center sm:h-28 sm:w-28">
                                <div
                                    className={`relative transition-transform duration-300 group-hover:scale-105 ${
                                        BOX_CARD_IMAGE_SIZE_CLASS[size] ??
                                        "h-20 w-20"
                                    }`}
                                >
                                    <Image
                                        src={BoxImage.src}
                                        alt={`جعبه ${item.name}`}
                                        fill
                                        priority
                                        sizes="112px"
                                        className="object-contain drop-shadow-sm"
                                    />
                                </div>
                            </div>

                            {/* Box info */}
                            <div className="flex min-w-0 flex-1 flex-col sm:w-full sm:items-center">
                                <div className="flex items-baseline gap-2 sm:flex-col sm:items-center sm:gap-1">
                                    <span className="font-mono text-3xl font-black italic leading-none text-foreground sm:text-4xl">
                                        {size}
                                    </span>
                                    <span className="text-sm font-bold text-foreground sm:text-base">
                                        {item.name}
                                    </span>
                                </div>

                                <span className="mt-1.5 text-xs font-semibold text-primary">
                                    حداکثر {formatPersianNumber(limit)} محصول
                                </span>

                                <ul
                                    aria-label={`گریدهای قابل انتخاب ${item.name}`}
                                    className="mt-3 flex flex-wrap gap-1.5 sm:w-full sm:flex-col"
                                >
                                    {SELECTABLE_BOX_GRADES.map((tier) => (
                                        <li
                                            key={tier}
                                            className="flex items-center gap-1.5 rounded-md bg-muted/65 px-2 py-1 text-[11px] font-medium text-foreground sm:justify-center"
                                        >
                                            <span
                                                aria-hidden="true"
                                                className="size-1.5 shrink-0 rounded-full bg-primary"
                                            />
                                            <span>{BOX_GRADE_LABELS[tier]}</span>
                                        </li>
                                    ))}
                                </ul>
                            </div>

                            {/* Selection indicator pill */}
                            <div
                                className={`hidden w-full items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition-colors sm:flex ${
                                    active
                                        ? "bg-primary text-primary-foreground"
                                        : "bg-muted/80 text-foreground group-hover:bg-muted"
                                }`}
                            >
                                {active && <Check size={14} strokeWidth={2.5} />}
                                <span>
                                    {active ? "انتخاب شده" : `انتخاب جعبه ${size}`}
                                </span>
                            </div>

                            {/* Mobile check circle */}
                            <span
                                aria-hidden="true"
                                className={`flex size-6 shrink-0 items-center justify-center rounded-full border transition-colors sm:hidden ${
                                    active
                                        ? "border-primary bg-primary text-primary-foreground"
                                        : "border-border bg-background"
                                }`}
                            >
                                {active && <Check size={13} strokeWidth={3} />}
                            </span>
                        </button>
                    );
                })}
            </div>

            <div className="flex flex-col items-center gap-3 pt-1">
                <Button
                    type="button"
                    size="lg"
                    disabled={!box}
                    onClick={onNext}
                    className="h-11 w-full gap-2 px-8 text-sm font-bold sm:h-12 sm:w-auto sm:min-w-64"
                >
                    <span>انتخاب محصولات</span>
                    <ArrowLeft size={16} />
                </Button>
                {box && (
                    <p className="text-xs text-muted-foreground">
                        جعبه انتخاب‌شده:{" "}
                        <span className="font-semibold text-foreground">
                            {box.name} ({box.code})
                        </span>{" "}
                        — ظرفیت {formatPersianNumber(getBoxProductLimit(box.code))}{" "}
                        محصول
                    </p>
                )}
            </div>
        </section>
    );
}

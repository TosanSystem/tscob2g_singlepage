"use client";

import { animate } from "framer-motion";
import {
    CheckCircle2,
    Clock,
    Layers,
    PackageCheck,
    type LucideIcon,
} from "lucide-react";
import { useEffect, useState } from "react";

import { Card, CardContent } from "@/components/ui/card";
import {
    EASE_OUT_EXPO,
    MotionStagger,
    MotionStaggerItem,
} from "@/components/ui/motion";
import { formatPersianNumber } from "@/features/admin/constants";

export type DashboardStats = {
    total: number;
    awaitingConfirmation: number;
    confirmed: number;
    completed: number;
};

type StatCardConfig = {
    key: keyof DashboardStats;
    title: string;
    description: string;
    icon: LucideIcon;
    accentClass: string;
};

const STAT_CARDS: StatCardConfig[] = [
    {
        key: "total",
        title: "کل درخواست‌ها",
        description: "تمامی درخواست‌های ثبت‌شده در سیستم",
        icon: Layers,
        accentClass: "bg-primary/10 text-primary",
    },
    {
        key: "awaitingConfirmation",
        title: "در انتظار تایید",
        description: "درخواست‌های نیازمند بررسی و تایید",
        icon: Clock,
        accentClass: "bg-warning/15 text-warning-foreground",
    },
    {
        key: "confirmed",
        title: "تایید شده",
        description: "درخواست‌های تاییدشده برای آماده‌سازی",
        icon: CheckCircle2,
        accentClass: "bg-info/15 text-info",
    },
    {
        key: "completed",
        title: "تکمیل شده",
        description: "درخواست‌های تحویل‌داده‌شده به مقصد",
        icon: PackageCheck,
        accentClass: "bg-success/15 text-success",
    },
];

function AnimatedCount({ value }: { value: number }) {
    const [displayValue, setDisplayValue] = useState(0);

    useEffect(() => {
        if (value <= 0) {
            const resetId = window.requestAnimationFrame(() =>
                setDisplayValue(0),
            );
            return () => window.cancelAnimationFrame(resetId);
        }

        const controls = animate(0, value, {
            duration: 0.75,
            ease: EASE_OUT_EXPO,
            onUpdate: (latest) => setDisplayValue(Math.round(latest)),
        });

        return () => controls.stop();
    }, [value]);

    return (
        <span className="font-mono text-2xl font-black tabular-nums text-foreground">
            {formatPersianNumber(displayValue)}
        </span>
    );
}

export function StatsGrid({ stats }: { stats: DashboardStats }) {
    return (
        <section aria-label="آمار درخواست‌ها">
            <MotionStagger className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {STAT_CARDS.map((card) => {
                    const Icon = card.icon;
                    const value = stats[card.key];

                    return (
                        <MotionStaggerItem
                            key={card.key}
                            whileHover={{ y: -2 }}
                            transition={{
                                type: "spring",
                                stiffness: 360,
                                damping: 24,
                            }}
                        >
                            <Card className="h-full py-4">
                        <CardContent className="flex items-start justify-between gap-3 px-4">
                            <div className="min-w-0 flex-1">
                                <p className="text-xs font-semibold text-muted-foreground">
                                    {card.title}
                                </p>

                                <div className="mt-2">
                                    <AnimatedCount value={value} />
                                </div>

                                <p className="mt-1.5 text-[11px] leading-4 text-muted-foreground">
                                    {card.description}
                                </p>
                            </div>

                            <span
                                className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${card.accentClass}`}
                            >
                                <Icon size={20} />
                            </span>
                        </CardContent>
                    </Card>
                        </MotionStaggerItem>
                );
            })}
            </MotionStagger>
        </section>
    );
}

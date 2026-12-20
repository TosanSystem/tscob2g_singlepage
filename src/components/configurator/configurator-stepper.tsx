"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { Check } from "lucide-react";

import { EASE_OUT_EXPO } from "@/components/ui/motion";
import { formatPersianNumber } from "@/features/admin/constants";

export type ConfiguratorStep = 1 | 2 | 3 | 4;

type StepDefinition = {
    id: ConfiguratorStep;
    title: string;
    shortTitle: string;
};

export const CONFIGURATOR_STEPS: StepDefinition[] = [
    { id: 1, title: "اندازه جعبه", shortTitle: "جعبه" },
    { id: 2, title: "انتخاب محصولات", shortTitle: "محصولات" },
    { id: 3, title: "پیش‌نمایش و گرید", shortTitle: "پیش‌نمایش" },
    { id: 4, title: "اطلاعات و ثبت", shortTitle: "ثبت نهایی" },
];

export function ConfiguratorStepper({
    currentStep,
    hasBox,
    selectedCount,
    onSelectStep,
}: {
    currentStep: ConfiguratorStep;
    hasBox: boolean;
    selectedCount: number;
    onSelectStep: (step: ConfiguratorStep) => void;
}) {
    function canVisitStep(stepId: ConfiguratorStep): boolean {
        if (stepId === 1) return true;
        if (stepId === 2) return hasBox;
        return hasBox && selectedCount > 0;
    }

    const activeDefinition =
        CONFIGURATOR_STEPS.find((item) => item.id === currentStep) ??
        CONFIGURATOR_STEPS[0];

    return (
        <header className="sticky top-0 z-30 border-b border-border/80 bg-background/92 backdrop-blur-md">
            <div className="mx-auto flex w-full max-w-7xl flex-col gap-2.5 px-3 py-3 sm:grid sm:grid-cols-[1fr_auto_1fr] sm:items-center sm:gap-4 sm:px-6">
                {/* Brand link + mobile step indicator */}
                <div className="flex items-center justify-between gap-3">
                    <Link
                        href="/"
                        className="group flex shrink-0 items-baseline gap-2 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                        <span className="font-sans text-xl font-black tracking-tight text-primary transition-opacity group-hover:opacity-80">
                            TSCO
                        </span>
                        <span className="hidden text-xs font-medium text-muted-foreground sm:inline">
                            هدیه سازمانی
                        </span>
                    </Link>

                    <div className="flex items-center gap-1.5 text-xs sm:hidden">
                        <span className="font-semibold text-foreground">
                            {activeDefinition.title}
                        </span>
                        <span className="text-muted-foreground tabular-nums">
                            ({formatPersianNumber(currentStep)} از{" "}
                            {formatPersianNumber(4)})
                        </span>
                    </div>
                </div>

                {/* Desktop / Tablet horizontal interactive stepper */}
                <nav
                    aria-label="مراحل طراحی جعبه هدیه"
                    className="hidden items-center gap-1 sm:flex"
                >
                    {CONFIGURATOR_STEPS.map((item, idx) => {
                        const isActive = currentStep === item.id;
                        const isCompleted = currentStep > item.id;
                        const unlocked = canVisitStep(item.id);

                        return (
                            <div
                                key={item.id}
                                className="flex items-center gap-1"
                            >
                                <button
                                    type="button"
                                    disabled={!unlocked}
                                    aria-current={
                                        isActive ? "step" : undefined
                                    }
                                    onClick={() => {
                                        if (unlocked) onSelectStep(item.id);
                                    }}
                                    className={`relative flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-45 ${
                                        isActive
                                            ? "text-primary"
                                            : isCompleted
                                              ? "text-foreground hover:bg-muted/70"
                                              : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
                                    }`}
                                >
                                    {isActive && (
                                        <motion.span
                                            layoutId="configurator-active-step"
                                            transition={{
                                                type: "spring",
                                                stiffness: 420,
                                                damping: 34,
                                            }}
                                            className="absolute inset-0 -z-10 rounded-lg bg-primary/10 ring-1 ring-primary/25"
                                        />
                                    )}

                                    <span
                                        className={`flex size-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold tabular-nums transition-colors ${
                                            isActive
                                                ? "bg-primary text-primary-foreground"
                                                : isCompleted
                                                  ? "bg-primary text-primary-foreground"
                                                  : "bg-muted text-muted-foreground"
                                        }`}
                                    >
                                        {isCompleted ? (
                                            <Check size={11} strokeWidth={3} />
                                        ) : (
                                            formatPersianNumber(item.id)
                                        )}
                                    </span>

                                    <span className="hidden whitespace-nowrap md:inline">
                                        {item.title}
                                    </span>
                                    <span className="whitespace-nowrap md:hidden">
                                        {item.shortTitle}
                                    </span>
                                </button>

                                {idx < CONFIGURATOR_STEPS.length - 1 && (
                                    <span
                                        aria-hidden="true"
                                        className={`h-px w-4 transition-colors lg:w-6 ${
                                            currentStep > item.id
                                                ? "bg-primary/50"
                                                : "bg-border"
                                        }`}
                                    />
                                )}
                            </div>
                        );
                    })}
                </nav>

                {/* Spacer to keep stepper centered on sm+ */}
                <div className="hidden sm:block" aria-hidden="true" />

                {/* Mobile segmented progress track */}
                <div
                    role="progressbar"
                    aria-valuemin={1}
                    aria-valuemax={4}
                    aria-valuenow={currentStep}
                    aria-label="پیشرفت مراحل سفارش"
                    className="grid grid-cols-4 gap-1.5 sm:hidden"
                >
                    {CONFIGURATOR_STEPS.map((item) => {
                        const filled = currentStep >= item.id;
                        const unlocked = canVisitStep(item.id);
                        return (
                            <button
                                key={item.id}
                                type="button"
                                disabled={!unlocked}
                                onClick={() => {
                                    if (unlocked) onSelectStep(item.id);
                                }}
                                aria-label={`مرحله ${item.id}: ${item.title}`}
                                className="h-1.5 overflow-hidden rounded-full bg-muted disabled:cursor-not-allowed"
                            >
                                <motion.span
                                    initial={false}
                                    animate={{
                                        scaleX: filled ? 1 : 0,
                                    }}
                                    transition={{
                                        duration: 0.3,
                                        ease: EASE_OUT_EXPO,
                                    }}
                                    style={{ transformOrigin: "right" }}
                                    className={`block size-full rounded-full ${
                                        item.id === currentStep
                                            ? "bg-primary"
                                            : "bg-primary/65"
                                    }`}
                                />
                            </button>
                        );
                    })}
                </div>
            </div>
        </header>
    );
}

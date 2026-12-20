"use client";

import { Check, Clipboard, MessageSquareCheck } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

import { GiftBoxPreview } from "@/components/configurator/gift-box-preview";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import type { BoxSlotItem } from "@/features/gift-configurator/box-visuals";
import {
    BOX_GRADE_LABELS,
    formatToman,
    type BoxGradeCode,
} from "@/features/gift-configurator/pricing";
import type { BoxSizeCode } from "@/features/gift-configurator/types";

const REDIRECT_SECONDS = 10;
const LID_CLOSE_DELAY_MS = 550;
const CIRCLE_RADIUS = 32;
const CIRCLE_CIRCUMFERENCE = 2 * Math.PI * CIRCLE_RADIUS;

type OrderConfirmationModalProps = {
    trackingCode: string | null;
    boxCode: BoxSizeCode;
    boxName?: string;
    boxGrade?: BoxGradeCode;
    totalPrice?: number;
    items: BoxSlotItem[];
    smsSent?: boolean;
    contactPhone?: string;
    onFinish: () => void;
};

function ConfirmationDialogBody({
    trackingCode,
    boxCode,
    boxName,
    boxGrade = "NORMAL",
    totalPrice = 0,
    items,
    smsSent = false,
    contactPhone,
    onFinish,
}: Omit<OrderConfirmationModalProps, "trackingCode"> & {
    trackingCode: string;
}) {
    const [lidClosed, setLidClosed] = useState(false);
    const [secondsLeft, setSecondsLeft] = useState(REDIRECT_SECONDS);
    const [copied, setCopied] = useState(false);
    const finishedRef = useRef(false);

    const triggerFinish = useCallback(() => {
        if (finishedRef.current) return;
        finishedRef.current = true;
        onFinish();
    }, [onFinish]);

    useEffect(() => {
        const lidTimer = window.setTimeout(() => {
            setLidClosed(true);
        }, LID_CLOSE_DELAY_MS);

        return () => window.clearTimeout(lidTimer);
    }, []);

    useEffect(() => {
        const intervalId = window.setInterval(() => {
            setSecondsLeft((prev) => Math.max(0, prev - 1));
        }, 1000);

        return () => window.clearInterval(intervalId);
    }, []);

    useEffect(() => {
        if (secondsLeft <= 0) {
            triggerFinish();
        }
    }, [secondsLeft, triggerFinish]);

    async function copyTrackingCode() {
        try {
            await navigator.clipboard.writeText(trackingCode);
            setCopied(true);
            window.setTimeout(() => setCopied(false), 2000);
        } catch {
            setCopied(false);
        }
    }

    const dashOffset =
        CIRCLE_CIRCUMFERENCE * (1 - secondsLeft / REDIRECT_SECONDS);

    return (
        <Dialog
            open
            onOpenChange={(open) => {
                if (!open) triggerFinish();
            }}
        >
            <DialogContent
                showCloseButton={false}
                className="gap-2.5 p-4 text-center sm:max-w-lg sm:gap-3.5 sm:p-6"
            >
                <div className="pt-0.5 sm:pt-1">
                    <GiftBoxPreview
                        boxCode={boxCode}
                        boxName={boxName}
                        items={items}
                        lidClosed={lidClosed}
                        compact
                    />
                    <p className="mt-1.5 text-[11px] font-medium text-emerald-700 sm:mt-2 sm:text-xs">
                        {lidClosed
                            ? "جعبه هدیه شما بسته‌بندی شد!"
                            : "در حال بسته‌بندی هدیه شما..."}
                    </p>
                </div>

                <DialogHeader className="items-center gap-1 text-center sm:text-center">
                    <DialogTitle className="flex flex-wrap items-center justify-center gap-2 text-sm font-bold leading-snug sm:text-base">
                        <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 sm:size-6">
                            <Check size={14} />
                        </span>
                        ثبت درخواست شما با موفقیت انجام شد!
                    </DialogTitle>
                    <DialogDescription className="text-[11px] sm:text-xs">
                        به‌زودی همکاران ما با شما تماس خواهند گرفت.
                    </DialogDescription>
                </DialogHeader>

                <Card size="sm" className="bg-muted/40 py-2.5 sm:py-3">
                    <CardContent className="flex items-center justify-between gap-2 px-3 sm:gap-3 sm:px-4">
                        <div className="min-w-0 text-right">
                            <p className="text-[10px] text-muted-foreground sm:text-[11px]">
                                شماره پیگیری شما
                            </p>
                            <p
                                dir="ltr"
                                className="mt-0.5 truncate font-mono text-xs font-bold text-foreground sm:mt-1 sm:text-sm"
                            >
                                {trackingCode}
                            </p>
                        </div>

                        <Button
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            onClick={copyTrackingCode}
                            aria-label="کپی شماره پیگیری"
                            className="shrink-0 text-muted-foreground hover:text-primary"
                        >
                            {copied ? (
                                <Check className="text-emerald-600" />
                            ) : (
                                <Clipboard />
                            )}
                        </Button>
                    </CardContent>
                </Card>

                {smsSent && contactPhone && (
                    <div className="flex items-center justify-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50/70 px-2.5 py-1.5 text-[10px] font-medium text-emerald-700 sm:px-3 sm:py-2 sm:text-[11px]">
                        <MessageSquareCheck size={14} className="shrink-0" />
                        <span className="leading-relaxed">
                            پیامک تاییدیه و کد پیگیری به شماره{" "}
                            <span dir="ltr" className="font-mono font-bold">
                                {contactPhone}
                            </span>{" "}
                            ارسال شد.
                        </span>
                    </div>
                )}

                {totalPrice > 0 && (
                    <Card size="sm" className="bg-muted/30 py-2 sm:py-2.5">
                        <CardContent className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 px-3 text-[11px] sm:px-4 sm:text-xs">
                            <span className="text-muted-foreground">
                                جمع برآوردی ({boxName ?? `جعبه ${boxCode}`} —{" "}
                                {BOX_GRADE_LABELS[boxGrade]})
                            </span>
                            <span className="font-bold text-primary tabular-nums">
                                {formatToman(totalPrice)}
                            </span>
                        </CardContent>
                    </Card>
                )}

                <div className="flex flex-col items-center gap-1 py-0.5 sm:gap-1.5 sm:py-1">
                    <div
                        className="relative flex size-14 items-center justify-center sm:size-18"
                        role="timer"
                        aria-live="polite"
                        aria-label={`بازگشت خودکار تا ${secondsLeft} ثانیه دیگر`}
                    >
                        <svg
                            viewBox="0 0 80 80"
                            className="size-full -rotate-90"
                            aria-hidden="true"
                        >
                            <circle
                                cx="40"
                                cy="40"
                                r={CIRCLE_RADIUS}
                                fill="none"
                                strokeWidth="6"
                                className="stroke-muted"
                            />
                            <circle
                                cx="40"
                                cy="40"
                                r={CIRCLE_RADIUS}
                                fill="none"
                                strokeWidth="6"
                                strokeLinecap="round"
                                strokeDasharray={CIRCLE_CIRCUMFERENCE}
                                strokeDashoffset={dashOffset}
                                className="stroke-primary transition-[stroke-dashoffset] duration-1000 ease-linear"
                            />
                        </svg>
                        <span className="absolute font-mono text-sm font-bold tabular-nums text-foreground sm:text-lg">
                            {secondsLeft}
                        </span>
                    </div>

                    <p className="text-[11px] text-muted-foreground sm:text-xs">
                        بازگشت خودکار به صفحه اصلی تا{" "}
                        <span className="font-bold text-foreground">
                            {secondsLeft}
                        </span>{" "}
                        ثانیه دیگر
                    </p>
                </div>

                <DialogFooter className="sm:justify-center">
                    <Button
                        type="button"
                        onClick={triggerFinish}
                        className="h-9 w-full text-xs font-bold sm:h-10 sm:text-sm"
                    >
                        بازگشت به صفحه اصلی
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

export function OrderConfirmationModal({
    trackingCode,
    ...props
}: OrderConfirmationModalProps) {
    if (!trackingCode) return null;

    return (
        <ConfirmationDialogBody
            key={trackingCode}
            trackingCode={trackingCode}
            {...props}
        />
    );
}

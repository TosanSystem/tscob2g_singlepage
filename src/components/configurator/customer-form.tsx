"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Check, Clipboard, Headphones, ShieldCheck, Truck } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { Controller, useForm } from "react-hook-form";

import { Button } from "@/components/ui/button";
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";

import { useConfigurationStore } from "@/features/gift-configurator/stores/configuration-store";
import {
    configurationSchema,
    type ConfigurationFormValues,
} from "@/features/gift-configurator/schemas/configuration-schema";
import {
    VISITOR_REQUEST_OPTIONS,
    type Product,
} from "@/features/gift-configurator/types";

const fieldClass =
    "h-10 rounded-lg border-border bg-card text-right text-xs shadow-none placeholder:text-muted-foreground/65 focus-visible:ring-primary";

const REDIRECT_SECONDS = 10;
const CIRCLE_RADIUS = 36;
const CIRCLE_CIRCUMFERENCE = 2 * Math.PI * CIRCLE_RADIUS;

export function CustomerForm({ products }: { products: Product[] }) {
    const router = useRouter();
    const box = useConfigurationStore((state) => state.box);
    const selected = useConfigurationStore((state) => state.selected);
    const details = useConfigurationStore((state) => state.details);
    const setDetails = useConfigurationStore((state) => state.setDetails);

    const trackingCode = useConfigurationStore(
        (state) => state.savedTrackingCode,
    );

    const setTrackingCode = useConfigurationStore(
        (state) => state.setTrackingCode,
    );
    const reset = useConfigurationStore((state) => state.reset);

    const [secondsLeft, setSecondsLeft] = useState(REDIRECT_SECONDS);
    const [copied, setCopied] = useState(false);

    const handleRedirectHome = useCallback(() => {
        reset();
        router.push("/");
    }, [reset, router]);

    useEffect(() => {
        if (!trackingCode) return;

        const intervalId = window.setInterval(() => {
            setSecondsLeft((prev) => Math.max(0, prev - 1));
        }, 1000);

        return () => window.clearInterval(intervalId);
    }, [trackingCode]);

    useEffect(() => {
        if (trackingCode && secondsLeft <= 0) {
            handleRedirectHome();
        }
    }, [trackingCode, secondsLeft, handleRedirectHome]);

    const selectedProducts = products.filter((item) => selected[item.id]);

    const form = useForm<ConfigurationFormValues>({
        resolver: zodResolver(configurationSchema),
        defaultValues: {
            contactName: details.contactName ?? "",
            companyName: details.companyName ?? "",
            jobTitle: details.jobTitle ?? "",
            phone: details.phone ?? "",
            requests: details.requests ?? [],
        },
    });

    async function onSubmit(values: ConfigurationFormValues) {
        if (!box) {
            form.setError("root", {
                message: "ابتدا اندازه جعبه هدیه را انتخاب کنید.",
            });

            document
                .getElementById("box-size")
                ?.scrollIntoView({ behavior: "smooth" });

            return;
        }

        if (selectedProducts.length === 0) {
            form.setError("root", {
                message: "حداقل یک محصول برای جعبه انتخاب کنید.",
            });

            document
                .getElementById("products")
                ?.scrollIntoView({ behavior: "smooth" });

            return;
        }

        setDetails(values);
        form.clearErrors("root");

        try {
            const response = await fetch("/api/configurations", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    ...values,

                    boxId: box.id,

                    selections: selectedProducts.map((item) => ({
                        productId: item.id,
                        quantity: selected[item.id]?.quantity ?? 1,
                    })),
                }),
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.error ?? "ثبت درخواست انجام نشد.");
            }

            setSecondsLeft(REDIRECT_SECONDS);
            setCopied(false);
            setTrackingCode(result.configuration.tracking_code);
        } catch (error) {
            form.setError("root", {
                message:
                    error instanceof Error
                        ? error.message
                        : "خطا در ارتباط با سرور. دوباره تلاش کنید.",
            });
        }
    }

    async function copyTrackingCode() {
        if (!trackingCode) return;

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
        <>
            <section id="customer-info">
            <Card className="py-6 sm:py-8">
                <CardHeader className="px-4 pb-2 text-center sm:px-6">
                    <CardTitle className="text-lg font-bold sm:text-xl">
                        ۴. اطلاعات بازدیدکنندگان
                    </CardTitle>

                    <CardDescription className="text-xs">
                        لطفا اطلاعات خود را برای ثبت درخواست وارد کنید.
                    </CardDescription>
                </CardHeader>

                <CardContent className="px-4 sm:px-6">
                    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_290px]">
                        <form
                            onSubmit={form.handleSubmit(onSubmit)}
                            noValidate
                            className="flex flex-col gap-5"
                        >
                            <div className="grid gap-4 sm:grid-cols-2">
                                <label className="flex flex-col gap-1.5 text-xs font-semibold">
                                    نام و نام خانوادگی{" "}
                                    <span className="text-primary">*</span>
                                    <Input
                                        className={fieldClass}
                                        placeholder="مثال: محمد رضایی"
                                        {...form.register("contactName")}
                                    />
                                    {form.formState.errors.contactName && (
                                        <span className="font-normal text-primary">
                                            {
                                                form.formState.errors
                                                    .contactName.message
                                            }
                                        </span>
                                    )}
                                </label>

                                <label className="flex flex-col gap-1.5 text-xs font-semibold">
                                    نام شرکت{" "}
                                    <span className="text-primary">*</span>
                                    <Input
                                        className={fieldClass}
                                        placeholder="مثال: شرکت توسعه فناوری"
                                        {...form.register("companyName")}
                                    />
                                    {form.formState.errors.companyName && (
                                        <span className="font-normal text-primary">
                                            {
                                                form.formState.errors
                                                    .companyName.message
                                            }
                                        </span>
                                    )}
                                </label>

                                <label className="flex flex-col gap-1.5 text-xs font-semibold">
                                    سمت <span className="text-primary">*</span>
                                    <Input
                                        className={fieldClass}
                                        placeholder="مثال: مدیر خرید"
                                        {...form.register("jobTitle")}
                                    />
                                    {form.formState.errors.jobTitle && (
                                        <span className="font-normal text-primary">
                                            {
                                                form.formState.errors.jobTitle
                                                    .message
                                            }
                                        </span>
                                    )}
                                </label>

                                <label className="flex flex-col gap-1.5 text-xs font-semibold">
                                    شماره تماس{" "}
                                    <span className="text-primary">*</span>
                                    <Input
                                        dir="ltr"
                                        className={`${fieldClass} text-left`}
                                        placeholder="09123456789 یا 021-12345678"
                                        {...form.register("phone")}
                                    />
                                    {form.formState.errors.phone && (
                                        <span className="font-normal text-primary">
                                            {
                                                form.formState.errors.phone
                                                    .message
                                            }
                                        </span>
                                    )}
                                </label>
                            </div>

                            <Card size="sm" className="py-4">
                                <CardContent className="px-4">
                                    <fieldset className="flex flex-col gap-2.5">
                                        <legend className="text-xs font-semibold">
                                            درخواست
                                        </legend>

                                        <p className="text-[11px] text-muted-foreground">
                                            می‌توانید یک یا چند مورد را بدون
                                            محدودیت انتخاب کنید.
                                        </p>

                                        <Controller
                                            control={form.control}
                                            name="requests"
                                            defaultValue={[]}
                                            render={({ field }) => {
                                                const selectedRequests =
                                                    Array.isArray(field.value)
                                                        ? field.value
                                                        : [];

                                                return (
                                                    <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:gap-x-6 sm:gap-y-2.5">
                                                        {VISITOR_REQUEST_OPTIONS.map(
                                                            (option) => {
                                                                const checked =
                                                                    selectedRequests.includes(
                                                                        option.value,
                                                                    );
                                                                const checkboxId = `visitor-request-${option.value}`;

                                                                return (
                                                                    <label
                                                                        key={
                                                                            option.value
                                                                        }
                                                                        htmlFor={
                                                                            checkboxId
                                                                        }
                                                                        className="flex cursor-pointer items-center gap-2 text-xs font-medium"
                                                                    >
                                                                        <Checkbox
                                                                            id={
                                                                                checkboxId
                                                                            }
                                                                            checked={
                                                                                checked
                                                                            }
                                                                            onCheckedChange={(
                                                                                value,
                                                                            ) => {
                                                                                const isChecked =
                                                                                    value ===
                                                                                    true;
                                                                                const nextValues =
                                                                                    isChecked
                                                                                        ? [
                                                                                              ...selectedRequests,
                                                                                              option.value,
                                                                                          ]
                                                                                        : selectedRequests.filter(
                                                                                              (
                                                                                                  item,
                                                                                              ) =>
                                                                                                  item !==
                                                                                                  option.value,
                                                                                          );
                                                                                field.onChange(
                                                                                    nextValues,
                                                                                );
                                                                            }}
                                                                        />
                                                                        <span>
                                                                            {
                                                                                option.prefix
                                                                            }
                                                                            -{" "}
                                                                            {
                                                                                option.label
                                                                            }
                                                                        </span>
                                                                    </label>
                                                                );
                                                            },
                                                        )}
                                                    </div>
                                                );
                                            }}
                                        />
                                    </fieldset>
                                </CardContent>
                            </Card>

                            {form.formState.errors.root && (
                                <p
                                    role="alert"
                                    className="text-xs text-primary"
                                >
                                    {form.formState.errors.root.message}
                                </p>
                            )}

                            <div className="flex justify-end">
                                <Button
                                    type="submit"
                                    disabled={form.formState.isSubmitting}
                                    className="h-10 gap-2 px-5 text-xs font-bold"
                                >
                                    {form.formState.isSubmitting
                                        ? "در حال ثبت..."
                                        : "ثبت نهایی و دریافت هدیه"}

                                    <Check data-icon="inline-start" />
                                </Button>
                            </div>
                        </form>

                        <aside>
                            <Card className="bg-muted/40 py-5">
                                <CardHeader className="px-5">
                                    <CardTitle className="text-sm font-bold">
                                        چرا انتخاب شما مهم است؟
                                    </CardTitle>
                                </CardHeader>

                                <CardContent className="flex flex-col gap-4 px-5">
                                    <div className="flex items-start gap-3">
                                        <Truck
                                            size={23}
                                            className="shrink-0 text-muted-foreground"
                                        />

                                        <div>
                                            <p className="text-xs font-semibold">
                                                ارسال هدیه به موقع
                                            </p>

                                            <p className="mt-1 text-[10px] leading-5 text-muted-foreground">
                                                اطلاعات شما برای ارسال سریع و
                                                دقیق هدیه استفاده می‌شود.
                                            </p>
                                        </div>
                                    </div>

                                    <div className="flex items-start gap-3">
                                        <ShieldCheck
                                            size={23}
                                            className="shrink-0 text-muted-foreground"
                                        />

                                        <div>
                                            <p className="text-xs font-semibold">
                                                کیفیت تضمین‌شده
                                            </p>

                                            <p className="mt-1 text-[10px] leading-5 text-muted-foreground">
                                                تمامی محصولات TSCO اورجینال و با
                                                گارانتی هستند.
                                            </p>
                                        </div>
                                    </div>

                                    <div className="flex items-start gap-3">
                                        <Headphones
                                            size={23}
                                            className="shrink-0 text-muted-foreground"
                                        />

                                        <div>
                                            <p className="text-xs font-semibold">
                                                پشتیبانی اختصاصی
                                            </p>

                                            <p className="mt-1 text-[10px] leading-5 text-muted-foreground">
                                                برای پاسخ به سوالات و پیگیری
                                                سفارش در کنار شما هستیم.
                                            </p>
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>
                        </aside>
                    </div>
                </CardContent>
            </Card>
        </section>

        <Dialog
            open={Boolean(trackingCode)}
            onOpenChange={(open) => {
                if (!open) handleRedirectHome();
            }}
        >
            <DialogContent showCloseButton={false} className="text-center">
                <div className="mx-auto flex size-14 items-center justify-center rounded-full border-2 border-emerald-500 bg-emerald-50 text-emerald-600">
                    <Check size={28} />
                </div>

                <DialogHeader className="items-center text-center sm:text-center">
                    <DialogTitle className="text-base font-bold">
                        ثبت درخواست شما با موفقیت انجام شد!
                    </DialogTitle>
                    <DialogDescription className="text-xs">
                        به‌زودی همکاران ما با شما تماس خواهند گرفت.
                    </DialogDescription>
                </DialogHeader>

                <Card size="sm" className="bg-muted/40 py-3">
                    <CardContent className="flex items-center justify-between gap-3 px-4">
                        <div className="text-right">
                            <p className="text-[11px] text-muted-foreground">
                                شماره پیگیری شما
                            </p>
                            <p
                                dir="ltr"
                                className="mt-1 font-mono text-sm font-bold text-foreground"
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
                            className="text-muted-foreground hover:text-primary"
                        >
                            {copied ? (
                                <Check className="text-emerald-600" />
                            ) : (
                                <Clipboard />
                            )}
                        </Button>
                    </CardContent>
                </Card>

                <div className="flex flex-col items-center gap-2 py-2">
                    <div
                        className="relative flex size-24 items-center justify-center"
                        role="timer"
                        aria-live="polite"
                        aria-label={`بازگشت خودکار تا ${secondsLeft} ثانیه دیگر`}
                    >
                        <svg
                            viewBox="0 0 88 88"
                            className="size-full -rotate-90"
                            aria-hidden="true"
                        >
                            <circle
                                cx="44"
                                cy="44"
                                r={CIRCLE_RADIUS}
                                fill="none"
                                strokeWidth="6"
                                className="stroke-muted"
                            />
                            <circle
                                cx="44"
                                cy="44"
                                r={CIRCLE_RADIUS}
                                fill="none"
                                strokeWidth="6"
                                strokeLinecap="round"
                                strokeDasharray={CIRCLE_CIRCUMFERENCE}
                                strokeDashoffset={dashOffset}
                                className="stroke-primary transition-[stroke-dashoffset] duration-1000 ease-linear"
                            />
                        </svg>
                        <span className="absolute font-mono text-xl font-bold tabular-nums text-foreground">
                            {secondsLeft}
                        </span>
                    </div>

                    <p className="text-xs text-muted-foreground">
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
                        onClick={handleRedirectHome}
                        className="w-full font-bold"
                    >
                        بازگشت به صفحه اصلی
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
        </>
    );
}

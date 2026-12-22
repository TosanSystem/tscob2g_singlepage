"use client";

import Image from "next/image";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowRight, Check, ImageIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useMemo, useState } from "react";
import { Controller, useForm } from "react-hook-form";

import type { ConfiguratorStep } from "@/components/configurator/configurator-stepper";
import { OrderConfirmationModal } from "@/components/configurator/order-confirmation-modal";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { formatPersianNumber } from "@/features/admin/constants";
import { expandSelectedItems } from "@/features/gift-configurator/box-visuals";
import {
    BOX_GRADE_LABELS,
    calculateBoxPricing,
    formatToman,
} from "@/features/gift-configurator/pricing";
import {
    configurationSchema,
    type ConfigurationFormValues,
} from "@/features/gift-configurator/schemas/configuration-schema";
import { useConfigurationStore } from "@/features/gift-configurator/stores/configuration-store";
import {
    VISITOR_REQUEST_OPTIONS,
    type Product,
} from "@/features/gift-configurator/types";

const fieldClass =
    "h-11 rounded-lg border-border bg-card text-right text-base shadow-none placeholder:text-muted-foreground/65 focus-visible:ring-primary md:h-10 md:text-xs";

export function CustomerForm({
    products,
    onBack,
    onGoToStep,
}: {
    products: Product[];
    onBack: () => void;
    onGoToStep: (step: ConfiguratorStep) => void;
}) {
    const router = useRouter();
    const box = useConfigurationStore((state) => state.box);
    const grade = useConfigurationStore((state) => state.grade);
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
    const [smsSent, setSmsSent] = useState(false);

    const handleRedirectHome = useCallback(() => {
        setSmsSent(false);
        reset();
        router.push("/");
    }, [reset, router]);

    const selectedProducts = useMemo(
        () => products.filter((item) => selected[item.id]),
        [products, selected],
    );

    const slotItems = useMemo(
        () => expandSelectedItems(products, selected),
        [products, selected],
    );

    const { totalPrice } = useMemo(
        () => calculateBoxPricing(box, grade, selectedProducts),
        [box, grade, selectedProducts],
    );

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
            onGoToStep(1);
            return;
        }

        if (selectedProducts.length === 0) {
            form.setError("root", {
                message: "حداقل یک محصول برای جعبه انتخاب کنید.",
            });
            onGoToStep(2);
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
                    boxGrade: grade,
                    selections: selectedProducts.map((item) => ({
                        productId: item.id,
                        quantity: 1,
                    })),
                }),
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.error ?? "ثبت درخواست انجام نشد.");
            }

            setSmsSent(Boolean(result.sms?.sent));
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

    return (
        <>
            <section
                id="customer-info"
                className="mx-auto flex w-full max-w-2xl flex-col gap-5"
            >
                <div className="mx-auto max-w-lg text-center">
                    <h2 className="text-xl font-black tracking-tight text-foreground sm:text-2xl">
                        اطلاعات تماس و ثبت درخواست
                    </h2>
                    <p className="mt-1.5 text-xs leading-6 text-muted-foreground sm:text-sm">
                        اطلاعات سازمانی خود را وارد کنید تا کد پیگیری و پیامک
                        تاییدیه بلافاصله صادر شود.
                    </p>
                </div>

                {/* Compact centered order summary strip */}
                <div className="flex flex-col gap-3 rounded-2xl bg-muted/40 p-3.5 ring-1 ring-border/70 sm:flex-row sm:items-center sm:justify-between sm:p-4">
                    <div className="flex min-w-0 items-center gap-3">
                        <div className="flex items-center -space-x-2 space-x-reverse">
                            {selectedProducts.slice(0, 4).map((product) => (
                                <div
                                    key={product.id}
                                    title={product.name}
                                    className="relative size-9 shrink-0 overflow-hidden rounded-lg bg-card ring-2 ring-background shadow-2xs"
                                >
                                    {product.image_url ? (
                                        <Image
                                            src={product.image_url}
                                            alt={product.name}
                                            fill
                                            sizes="36px"
                                            className="object-contain p-1"
                                        />
                                    ) : (
                                        <ImageIcon
                                            size={14}
                                            className="m-auto mt-2.5 text-muted-foreground"
                                        />
                                    )}
                                </div>
                            ))}
                            {selectedProducts.length > 4 && (
                                <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-[11px] font-bold text-primary ring-2 ring-background tabular-nums">
                                    +
                                    {formatPersianNumber(
                                        selectedProducts.length - 4,
                                    )}
                                </span>
                            )}
                        </div>

                        <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                                <span className="text-xs font-bold text-foreground">
                                    {box?.name ?? "جعبه متوسط"} ({box?.code ?? "M"})
                                </span>
                                <Badge
                                    variant="secondary"
                                    className="text-[10px]"
                                >
                                    {grade === "NORMAL"
                                        ? "استاندارد"
                                        : BOX_GRADE_LABELS[grade]}
                                </Badge>
                            </div>
                            <p className="mt-0.5 text-[11px] text-muted-foreground tabular-nums">
                                {formatPersianNumber(selectedProducts.length)}{" "}
                                محصول انتخاب‌شده
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 border-t border-border/60 pt-2.5 sm:flex-col sm:items-end sm:border-t-0 sm:pt-0">
                        <span className="text-[11px] text-muted-foreground">
                            جمع برآوردی
                        </span>
                        <span className="text-base font-black text-primary tabular-nums">
                            {formatToman(totalPrice)}
                        </span>
                    </div>
                </div>

                {/* Centered visitor form */}
                <form
                    onSubmit={form.handleSubmit(onSubmit)}
                    noValidate
                    className="flex flex-col gap-5 rounded-2xl bg-card p-4 ring-1 ring-border/80 sm:p-6"
                >
                    <div className="grid gap-4 sm:grid-cols-2">
                        <label className="flex flex-col gap-1.5 text-xs font-semibold">
                            <span>
                                نام و نام خانوادگی{" "}
                                <span className="text-primary">*</span>
                            </span>
                            <Input
                                autoComplete="name"
                                aria-invalid={Boolean(
                                    form.formState.errors.contactName,
                                )}
                                aria-describedby={
                                    form.formState.errors.contactName
                                        ? "contactName-error"
                                        : undefined
                                }
                                className={fieldClass}
                                placeholder="مثال: محمد رضایی"
                                {...form.register("contactName")}
                            />
                            {form.formState.errors.contactName && (
                                <span
                                    id="contactName-error"
                                    className="font-normal text-primary"
                                >
                                    {form.formState.errors.contactName.message}
                                </span>
                            )}
                        </label>

                        <label className="flex flex-col gap-1.5 text-xs font-semibold">
                            <span>
                                نام شرکت{" "}
                                <span className="text-primary">*</span>
                            </span>
                            <Input
                                autoComplete="organization"
                                aria-invalid={Boolean(
                                    form.formState.errors.companyName,
                                )}
                                aria-describedby={
                                    form.formState.errors.companyName
                                        ? "companyName-error"
                                        : undefined
                                }
                                className={fieldClass}
                                placeholder="مثال: شرکت توسعه فناوری"
                                {...form.register("companyName")}
                            />
                            {form.formState.errors.companyName && (
                                <span
                                    id="companyName-error"
                                    className="font-normal text-primary"
                                >
                                    {form.formState.errors.companyName.message}
                                </span>
                            )}
                        </label>

                        <label className="flex flex-col gap-1.5 text-xs font-semibold">
                            <span>
                                سمت <span className="text-primary">*</span>
                            </span>
                            <Input
                                autoComplete="organization-title"
                                aria-invalid={Boolean(
                                    form.formState.errors.jobTitle,
                                )}
                                aria-describedby={
                                    form.formState.errors.jobTitle
                                        ? "jobTitle-error"
                                        : undefined
                                }
                                className={fieldClass}
                                placeholder="مثال: مدیر خرید"
                                {...form.register("jobTitle")}
                            />
                            {form.formState.errors.jobTitle && (
                                <span
                                    id="jobTitle-error"
                                    className="font-normal text-primary"
                                >
                                    {form.formState.errors.jobTitle.message}
                                </span>
                            )}
                        </label>

                        <label className="flex flex-col gap-1.5 text-xs font-semibold">
                            <span>
                                شماره تماس{" "}
                                <span className="text-primary">*</span>
                            </span>
                            <Input
                                dir="ltr"
                                type="tel"
                                inputMode="tel"
                                autoComplete="tel"
                                aria-invalid={Boolean(
                                    form.formState.errors.phone,
                                )}
                                aria-describedby={
                                    form.formState.errors.phone
                                        ? "phone-error"
                                        : undefined
                                }
                                className={`${fieldClass} text-left`}
                                placeholder="09123456789 یا 021-12345678"
                                {...form.register("phone")}
                            />
                            {form.formState.errors.phone && (
                                <span
                                    id="phone-error"
                                    className="font-normal text-primary"
                                >
                                    {form.formState.errors.phone.message}
                                </span>
                            )}
                        </label>
                    </div>

                    <fieldset className="flex flex-col gap-2.5 rounded-xl bg-muted/40 p-3.5 ring-1 ring-border/60 sm:p-4">
                        <legend className="px-1 text-xs font-semibold text-foreground">
                            درخواست تکمیلی
                        </legend>

                        <Controller
                            control={form.control}
                            name="requests"
                            defaultValue={[]}
                            render={({ field }) => {
                                const selectedRequests = Array.isArray(
                                    field.value,
                                )
                                    ? field.value
                                    : [];

                                return (
                                    <div className="flex flex-col gap-2.5">
                                        {VISITOR_REQUEST_OPTIONS.map(
                                            (option) => {
                                                const checked =
                                                    selectedRequests.includes(
                                                        option.value,
                                                    );
                                                const checkboxId = `visitor-request-${option.value}`;

                                                return (
                                                    <label
                                                        key={option.value}
                                                        htmlFor={checkboxId}
                                                        className="flex cursor-pointer items-center gap-2.5 text-xs font-medium text-foreground"
                                                    >
                                                        <Checkbox
                                                            id={checkboxId}
                                                            checked={checked}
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
                                                            {option.label}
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

                    {form.formState.errors.root && (
                        <p
                            role="alert"
                            className="rounded-lg border border-primary/30 bg-primary/5 px-3 py-2 text-xs text-primary"
                        >
                            {form.formState.errors.root.message}
                        </p>
                    )}

                    <div className="flex flex-col-reverse gap-2.5 border-t border-border/70 pt-4 sm:flex-row sm:items-center sm:justify-between">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={onBack}
                            className="h-10 w-full gap-1.5 text-xs font-semibold sm:w-auto"
                        >
                            <ArrowRight size={14} />
                            <span>بازگشت به پیش‌نمایش</span>
                        </Button>

                        <Button
                            type="submit"
                            disabled={form.formState.isSubmitting}
                            className="h-10 w-full gap-2 px-6 text-xs font-bold sm:w-auto sm:min-w-48"
                        >
                            <Check data-icon="inline-start" />
                            {form.formState.isSubmitting
                                ? "در حال ثبت..."
                                : "ثبت نهایی درخواست"}
                        </Button>
                    </div>
                </form>
            </section>

            <OrderConfirmationModal
                trackingCode={trackingCode}
                boxCode={box?.code ?? "M"}
                boxName={box?.name}
                boxGrade={grade}
                totalPrice={totalPrice}
                items={slotItems}
                smsSent={smsSent}
                contactPhone={details.phone}
                onFinish={handleRedirectHome}
            />
        </>
    );
}

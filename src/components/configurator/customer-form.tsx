"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Check, Headphones, ShieldCheck, Truck } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useMemo, useState } from "react";
import { Controller, useForm } from "react-hook-form";

import { OrderConfirmationModal } from "@/components/configurator/order-confirmation-modal";
import { Button } from "@/components/ui/button";
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { expandSelectedItems } from "@/features/gift-configurator/box-visuals";
import { calculateBoxPricing } from "@/features/gift-configurator/pricing";
import {
    configurationSchema,
    type ConfigurationFormValues,
} from "@/features/gift-configurator/schemas/configuration-schema";
import { useConfigurationStore } from "@/features/gift-configurator/stores/configuration-store";
import {
    VISITOR_REQUEST_OPTIONS,
    type Product,
} from "@/features/gift-configurator/types";
import { smoothScrollTo } from "@/lib/smooth-scroll";

const fieldClass =
    "h-10 rounded-lg border-border bg-card text-right text-xs shadow-none placeholder:text-muted-foreground/65 focus-visible:ring-primary";

export function CustomerForm({ products }: { products: Product[] }) {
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

            smoothScrollTo("#box-size", { offset: -20 });

            return;
        }

        if (selectedProducts.length === 0) {
            form.setError("root", {
                message: "حداقل یک محصول برای جعبه انتخاب کنید.",
            });

            smoothScrollTo("#products", { offset: -20 });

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
                                        سمت{" "}
                                        <span className="text-primary">*</span>
                                        <Input
                                            className={fieldClass}
                                            placeholder="مثال: مدیر خرید"
                                            {...form.register("jobTitle")}
                                        />
                                        {form.formState.errors.jobTitle && (
                                            <span className="font-normal text-primary">
                                                {
                                                    form.formState.errors
                                                        .jobTitle.message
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

                                            <Controller
                                                control={form.control}
                                                name="requests"
                                                defaultValue={[]}
                                                render={({ field }) => {
                                                    const selectedRequests =
                                                        Array.isArray(
                                                            field.value,
                                                        )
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
                                        className="h-10 w-full gap-2 px-5 text-xs font-bold sm:w-auto"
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
                                                    اطلاعات شما برای ارسال سریع
                                                    و دقیق هدیه استفاده می‌شود.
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
                                                    تمامی محصولات TSCO اورجینال
                                                    و با گارانتی هستند.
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

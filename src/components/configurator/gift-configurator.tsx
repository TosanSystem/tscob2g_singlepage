"use client";

import useSWR from "swr";
import { AnimatePresence, motion } from "framer-motion";
import { useCallback, useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";

import { BoxSelection } from "@/components/configurator/box-selection";
import {
    ConfiguratorStepper,
    type ConfiguratorStep,
} from "@/components/configurator/configurator-stepper";
import { ConfigurationReview } from "@/components/configurator/configuration-review";
import { CustomerForm } from "@/components/configurator/customer-form";
import { FlyingProductLayer } from "@/components/configurator/flying-product-layer";
import { MobileFloatingBoxDock } from "@/components/configurator/mobile-floating-box-dock";
import { ProductSelection } from "@/components/configurator/product-selection";
import { Button } from "@/components/ui/button";
import { EASE_OUT_EXPO } from "@/components/ui/motion";
import { Skeleton } from "@/components/ui/skeleton";
import { useConfigurationStore } from "@/features/gift-configurator/stores/configuration-store";
import type {
    GiftBox,
    Product,
    ProductCategory,
} from "@/features/gift-configurator/types";
import { smoothScrollTo } from "@/lib/smooth-scroll";

const fetcher = async (url: string) => {
    const response = await fetch(url);
    if (!response.ok) throw new Error("دریافت اطلاعات با خطا مواجه شد.");
    return response.json();
};

type CatalogResponse = { products: Product[]; categories: ProductCategory[] };
type BoxResponse = { boxes: GiftBox[] };

const stepVariants = {
    enter: (direction: 1 | -1) => ({
        opacity: 0,
        x: direction > 0 ? -28 : 28,
    }),
    center: {
        opacity: 1,
        x: 0,
    },
    exit: (direction: 1 | -1) => ({
        opacity: 0,
        x: direction > 0 ? 28 : -28,
    }),
};

function LoadingCatalog() {
    return (
        <div role="status" className="flex flex-col gap-6 pt-4">
            <div className="mx-auto flex w-full max-w-md flex-col items-center gap-2">
                <Skeleton className="h-7 w-64 rounded-lg" />
                <Skeleton className="h-4 w-48 rounded-md" />
            </div>
            <div className="grid gap-4 sm:grid-cols-3 sm:gap-5">
                <Skeleton className="h-56 rounded-2xl" />
                <Skeleton className="h-56 rounded-2xl" />
                <Skeleton className="h-56 rounded-2xl" />
            </div>
        </div>
    );
}

export function GiftConfigurator() {
    const catalog = useSWR<CatalogResponse>("/api/products", fetcher);
    const boxData = useSWR<BoxResponse>("/api/boxes", fetcher);
    const currentBox = useConfigurationStore((state) => state.box);
    const selected = useConfigurationStore((state) => state.selected);
    const selectBox = useConfigurationStore((state) => state.selectBox);

    const [step, setStep] = useState<ConfiguratorStep>(1);
    const [direction, setDirection] = useState<1 | -1>(1);

    const selectedCount = Object.keys(selected).length;

    useEffect(() => {
        if (!currentBox && boxData.data?.boxes.length) {
            selectBox(
                boxData.data.boxes.find((box) => box.code === "M") ??
                    boxData.data.boxes[0],
            );
        }
    }, [boxData.data, currentBox, selectBox]);

    const goToStep = useCallback((nextStep: ConfiguratorStep) => {
        setStep((prevStep) => {
            if (prevStep === nextStep) return prevStep;
            setDirection(nextStep > prevStep ? 1 : -1);
            return nextStep;
        });
        smoothScrollTo(0, { immediate: false });
    }, []);

    const loading = catalog.isLoading || boxData.isLoading;
    const error = catalog.error || boxData.error;

    return (
        <div
            id="gift-top"
            className="flex min-h-[100dvh] flex-col overflow-x-clip bg-background"
        >
            <FlyingProductLayer />

            <ConfiguratorStepper
                currentStep={step}
                hasBox={Boolean(currentBox)}
                selectedCount={selectedCount}
                onSelectStep={goToStep}
            />

            <main
                id="main-content"
                className={`mx-auto flex w-full max-w-7xl flex-1 flex-col px-3 pt-5 sm:px-6 sm:pt-8 ${
                    step === 2
                        ? "justify-start pb-36 lg:pb-12"
                        : "justify-center pb-12"
                }`}
            >
                <h1 className="sr-only">
                    طراحی و سفارش جعبه هدیه سازمانی تسکو (TSCO)
                </h1>

                {loading ? (
                    <LoadingCatalog />
                ) : error ? (
                    <div
                        role="alert"
                        className="mx-auto my-auto flex max-w-md flex-col items-center gap-4 rounded-2xl border border-destructive/25 bg-destructive/5 px-6 py-10 text-center text-sm text-destructive"
                    >
                        <p className="leading-7">
                            {error.message} اتصال پایگاه داده را بررسی کنید و
                            دوباره تلاش کنید.
                        </p>
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="gap-1.5 text-xs text-foreground"
                            onClick={() => {
                                void catalog.mutate();
                                void boxData.mutate();
                            }}
                        >
                            <RefreshCw size={14} />
                            تلاش مجدد
                        </Button>
                    </div>
                ) : catalog.data && boxData.data ? (
                    <AnimatePresence mode="wait" custom={direction}>
                        <motion.div
                            key={step}
                            custom={direction}
                            variants={stepVariants}
                            initial="enter"
                            animate="center"
                            exit="exit"
                            transition={{
                                duration: 0.28,
                                ease: EASE_OUT_EXPO,
                            }}
                            className="w-full"
                        >
                            {step === 1 && (
                                <BoxSelection
                                    boxes={boxData.data.boxes}
                                    onNext={() => goToStep(2)}
                                />
                            )}

                            {step === 2 && (
                                <ProductSelection
                                    products={catalog.data.products}
                                    categories={catalog.data.categories}
                                    onBack={() => goToStep(1)}
                                    onNext={() => goToStep(3)}
                                />
                            )}

                            {step === 3 && (
                                <ConfigurationReview
                                    products={catalog.data.products}
                                    onBack={() => goToStep(2)}
                                    onNext={() => goToStep(4)}
                                />
                            )}

                            {step === 4 && (
                                <CustomerForm
                                    products={catalog.data.products}
                                    onBack={() => goToStep(3)}
                                    onGoToStep={goToStep}
                                />
                            )}
                        </motion.div>
                    </AnimatePresence>
                ) : null}
            </main>

            {catalog.data && boxData.data && step === 2 ? (
                <MobileFloatingBoxDock
                    products={catalog.data.products}
                    onContinue={() => goToStep(3)}
                />
            ) : null}
        </div>
    );
}

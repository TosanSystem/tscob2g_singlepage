"use client";

import useSWR from "swr";
import { useEffect } from "react";
import { ArrowLeft, PackageCheck, RefreshCw } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { MotionReveal } from "@/components/ui/motion";
import { Skeleton } from "@/components/ui/skeleton";
import { BoxSelection } from "@/components/configurator/box-selection";
import { ProductSelection } from "@/components/configurator/product-selection";
import { ConfigurationReview } from "@/components/configurator/configuration-review";
import { CustomerForm } from "@/components/configurator/customer-form";
import { FlyingProductLayer } from "@/components/configurator/flying-product-layer";
import { MobileFloatingBoxDock } from "@/components/configurator/mobile-floating-box-dock";
import { useConfigurationStore } from "@/features/gift-configurator/stores/configuration-store";
import type {
    GiftBox,
    Product,
    ProductCategory,
} from "@/features/gift-configurator/types";

const fetcher = async (url: string) => {
    const response = await fetch(url);
    if (!response.ok) throw new Error("دریافت اطلاعات با خطا مواجه شد.");
    return response.json();
};

type CatalogResponse = { products: Product[]; categories: ProductCategory[] };
type BoxResponse = { boxes: GiftBox[] };

function LoadingCatalog() {
    return (
        <div role="status" className="flex flex-col gap-5">
            <Card className="py-6 sm:py-8">
                <CardContent className="grid gap-4 px-6 md:grid-cols-3">
                    <Skeleton className="h-36 rounded-xl" />
                    <Skeleton className="h-36 rounded-xl" />
                    <Skeleton className="h-36 rounded-xl" />
                </CardContent>
            </Card>
            <Card className="py-6 sm:py-8">
                <CardContent className="grid gap-6 px-6 lg:grid-cols-[185px_minmax(0,1fr)_250px]">
                    <Skeleton className="h-64 rounded-xl" />
                    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                        {Array.from({ length: 6 }).map((_, idx) => (
                            <Skeleton key={idx} className="h-44 rounded-xl" />
                        ))}
                    </div>
                    <Skeleton className="h-72 rounded-xl" />
                </CardContent>
            </Card>
        </div>
    );
}

export function GiftConfigurator() {
    const catalog = useSWR<CatalogResponse>("/api/products", fetcher);
    const boxData = useSWR<BoxResponse>("/api/boxes", fetcher);
    const currentBox = useConfigurationStore((state) => state.box);
    const selectBox = useConfigurationStore((state) => state.selectBox);

    useEffect(() => {
        if (!currentBox && boxData.data?.boxes.length)
            selectBox(
                boxData.data.boxes.find((box) => box.code === "M") ??
                    boxData.data.boxes[0],
            );
    }, [boxData.data, currentBox, selectBox]);

    const loading = catalog.isLoading || boxData.isLoading;
    const error = catalog.error || boxData.error;

    return (
        <div id="gift-top" className="min-h-screen overflow-x-clip bg-background">
            <FlyingProductLayer />
            <main className="mx-auto flex w-full max-w-7xl flex-col gap-5 px-3 pb-36 pt-4 sm:gap-6 sm:px-6 sm:pt-6 lg:pb-12">
                <h1 className="sr-only">
                    طراحی و سفارش جعبه هدیه سازمانی تسکو (TSCO)
                </h1>
                {loading ? (
                    <LoadingCatalog />
                ) : error ? (
                    <Card role="alert" className="ring-destructive/30">
                        <CardContent className="flex flex-col items-center gap-3 py-8 text-center text-sm text-destructive">
                            <p>
                                {error.message} مطمئن شوید پایگاه داده آماده است
                                و دوباره تلاش کنید.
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
                        </CardContent>
                    </Card>
                ) : catalog.data && boxData.data ? (
                    <>
                        <MotionReveal>
                            <BoxSelection boxes={boxData.data.boxes} />
                        </MotionReveal>
                        <MotionReveal delay={0.04}>
                            <ProductSelection
                                products={catalog.data.products}
                                categories={catalog.data.categories}
                            />
                        </MotionReveal>
                        <MotionReveal delay={0.04}>
                            <ConfigurationReview
                                products={catalog.data.products}
                            />
                        </MotionReveal>
                        <MotionReveal delay={0.04}>
                            <CustomerForm products={catalog.data.products} />
                        </MotionReveal>
                    </>
                ) : null}
                <MotionReveal delay={0.04}>
                    <footer id="why-tsco">
                        <Card
                            size="sm"
                            className="bg-emerald-50/60 ring-emerald-200"
                        >
                            <CardContent className="flex flex-col gap-3 text-xs sm:flex-row sm:items-center sm:justify-between">
                                <div className="flex items-center gap-2 text-emerald-700">
                                    <PackageCheck size={19} />
                                    <span className="font-semibold">
                                        انتخابی شایسته برای همکاران و مشتریان شما
                                    </span>
                                </div>
                                <span className="text-muted-foreground">
                                    تمامی محصولات دارای ضمانت اصالت و کیفیت TSCO
                                    هستند.
                                </span>
                                <a
                                    href="#gift-top"
                                    className={buttonVariants({
                                        variant: "link",
                                        size: "sm",
                                        className: "gap-2 px-0 font-semibold",
                                    })}
                                >
                                    بازگشت به بالا <ArrowLeft size={14} />
                                </a>
                            </CardContent>
                        </Card>
                    </footer>
                </MotionReveal>
            </main>
            {catalog.data && boxData.data ? (
                <MobileFloatingBoxDock products={catalog.data.products} />
            ) : null}
        </div>
    );
}

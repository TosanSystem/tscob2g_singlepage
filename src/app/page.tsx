import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, Award, Gift, Truck } from "lucide-react";

import BoxImage from "@/assets/images/box/gift-box.png";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
    MotionFloat,
    MotionPage,
    MotionStagger,
    MotionStaggerItem,
} from "@/components/ui/motion";
import {
    getSiteUrl,
    SITE_DEFAULT_TITLE,
    SITE_DESCRIPTION,
    SITE_NAME,
} from "@/lib/seo";

export const metadata: Metadata = {
    title: {
        absolute: SITE_DEFAULT_TITLE,
    },
    description: SITE_DESCRIPTION,
    alternates: {
        canonical: "/",
    },
};

export default function Home() {
    const siteUrl = getSiteUrl();
    const structuredData = {
        "@context": "https://schema.org",
        "@graph": [
            {
                "@type": "Organization",
                name: SITE_NAME,
                url: siteUrl,
            },
            {
                "@type": "WebSite",
                name: SITE_NAME,
                url: siteUrl,
                inLanguage: "fa-IR",
                description: SITE_DESCRIPTION,
            },
        ],
    };

    return (
        <main
            id="main-content"
            className="relative mx-auto flex min-h-[100dvh] w-full max-w-5xl flex-col items-center justify-center gap-4 overflow-x-clip px-3 py-6 sm:px-6 sm:py-10"
        >
            {/* Subtle TSCO ambient radial accent */}
            <div
                aria-hidden="true"
                className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
            >
                <div className="absolute -top-24 left-1/2 h-80 w-80 -translate-x-1/2 rounded-full bg-primary/[0.06] blur-3xl sm:h-[26rem] sm:w-[26rem]" />
                <div className="absolute -bottom-24 right-0 h-64 w-64 rounded-full bg-primary/[0.04] blur-3xl" />
            </div>

            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{
                    __html: JSON.stringify(structuredData),
                }}
            />
            <MotionPage className="w-full">
                <Card className="w-full overflow-hidden py-6 shadow-sm ring-1 ring-border/70 sm:py-10 lg:py-12">
                    <CardContent className="grid items-center gap-6 px-4 sm:gap-8 sm:px-8 md:grid-cols-[1.15fr_0.85fr] md:px-10">
                        <div className="order-2 flex flex-col items-center text-center md:order-1 md:items-start md:text-right">
                            <div className="mb-3 flex flex-col text-primary sm:mb-4">
                                <span className="font-sans text-2xl font-black leading-none tracking-tight sm:text-3xl">
                                    TSCO
                                </span>
                                <span className="mt-1 text-[10px] font-semibold sm:text-[11px]">
                                    تجربه‌ای متفاوت، انتخابی هوشمند
                                </span>
                            </div>

                            <Badge
                                variant="outline"
                                className="mb-2.5 border-primary/25 bg-primary/[0.03] px-3 py-1 text-[11px] font-semibold text-primary sm:mb-3"
                            >
                                هدیه سازمانی TSCO
                            </Badge>

                            <h1 className="max-w-xl text-balance text-2xl font-black leading-[1.4] tracking-tight sm:text-3xl lg:text-4xl">
                                هدیه‌ای که{" "}
                                <span className="text-primary">خودت</span> انتخاب
                                می‌کنی
                            </h1>

                            <p className="mt-2.5 max-w-lg text-xs leading-6 text-muted-foreground sm:mt-3 sm:text-sm sm:leading-7">
                                اندازه جعبه هدیه سازمان خود را انتخاب کنید،
                                محصولات دلخواه را بچینید و درخواست خود را در چند
                                لحظه ثبت کنید.
                            </p>

                            <MotionStagger
                                delay={0.12}
                                className="mt-5 grid w-full grid-cols-1 gap-2.5 sm:mt-6 sm:grid-cols-3 sm:gap-3"
                            >
                                <MotionStaggerItem>
                                    <Card
                                        size="sm"
                                        className="h-full bg-muted/40 py-2.5 sm:py-3"
                                    >
                                        <CardContent className="flex items-center gap-2.5 px-3 text-right">
                                            <Award
                                                size={18}
                                                className="shrink-0 text-primary"
                                            />
                                            <div className="min-w-0">
                                                <p className="text-xs font-bold">
                                                    انتخاب آزاد
                                                </p>
                                                <p className="text-[10px] text-muted-foreground">
                                                    محصولات متنوع دیجیتال
                                                </p>
                                            </div>
                                        </CardContent>
                                    </Card>
                                </MotionStaggerItem>

                                <MotionStaggerItem>
                                    <Card
                                        size="sm"
                                        className="h-full bg-muted/40 py-2.5 sm:py-3"
                                    >
                                        <CardContent className="flex items-center gap-2.5 px-3 text-right">
                                            <Gift
                                                size={18}
                                                className="shrink-0 text-primary"
                                            />
                                            <div className="min-w-0">
                                                <p className="text-xs font-bold">
                                                    سفارشی‌سازی کامل
                                                </p>
                                                <p className="text-[10px] text-muted-foreground">
                                                    مطابق نیاز سازمان شما
                                                </p>
                                            </div>
                                        </CardContent>
                                    </Card>
                                </MotionStaggerItem>

                                <MotionStaggerItem>
                                    <Card
                                        size="sm"
                                        className="h-full bg-muted/40 py-2.5 sm:py-3"
                                    >
                                        <CardContent className="flex items-center gap-2.5 px-3 text-right">
                                            <Truck
                                                size={18}
                                                className="shrink-0 text-primary"
                                            />
                                            <div className="min-w-0">
                                                <p className="text-xs font-bold">
                                                    ارسال سراسری
                                                </p>
                                                <p className="text-[10px] text-muted-foreground">
                                                    تحویل سریع و مطمئن
                                                </p>
                                            </div>
                                        </CardContent>
                                    </Card>
                                </MotionStaggerItem>
                            </MotionStagger>

                            <Link
                                href="/gift"
                                className={buttonVariants({
                                    size: "lg",
                                    className:
                                        "mt-6 h-11 w-full gap-2 text-sm font-bold shadow-sm sm:mt-7 sm:h-12 sm:w-auto sm:min-w-60",
                                })}
                            >
                                شروع انتخاب هدیه
                                <ArrowLeft data-icon="inline-end" />
                            </Link>
                        </div>

                        <MotionFloat className="order-1 relative mx-auto flex aspect-square w-full max-w-44 items-center justify-center rounded-2xl bg-muted/45 p-4 ring-1 ring-border/50 sm:max-w-56 sm:p-5 md:order-2 md:max-w-72 md:p-6">
                            <Image
                                src={BoxImage}
                                alt="جعبه هدیه سازمانی TSCO"
                                fill
                                priority
                                sizes="(max-width: 640px) 176px, (max-width: 768px) 224px, 288px"
                                className="object-contain p-4 sm:p-5 md:p-6"
                            />
                        </MotionFloat>
                    </CardContent>
                </Card>
            </MotionPage>
            <Link
                href="/login"
                className="text-xs font-medium text-muted-foreground transition-colors hover:text-primary"
            >
                ورود همکاران و پنل مدیریت
            </Link>
        </main>
    );
}

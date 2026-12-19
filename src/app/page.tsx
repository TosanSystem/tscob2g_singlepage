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
        <main className="mx-auto flex min-h-screen w-full max-w-5xl items-center justify-center px-4 py-10">
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{
                    __html: JSON.stringify(structuredData),
                }}
            />
            <MotionPage className="w-full">
                <Card className="w-full py-8 sm:py-12">
                    <CardContent className="grid items-center gap-8 px-6 sm:px-10 md:grid-cols-[1.15fr_0.85fr]">
                    <div className="flex flex-col items-center text-center md:items-start md:text-right">
                        <div className="mb-4 flex flex-col text-primary">
                            <span className="font-sans text-3xl font-black leading-7 tracking-tight">
                                TSCO
                            </span>
                            <span className="mt-1 text-[10px] font-semibold">
                                تجربه‌ای متفاوت، انتخابی هوشمند
                            </span>
                        </div>

                        <Badge
                            variant="outline"
                            className="mb-3 border-primary/20 px-3 py-1 text-primary"
                        >
                            هدیه سازمانی TSCO
                        </Badge>

                        <h1 className="max-w-xl text-balance text-3xl font-black leading-[1.45] tracking-tight sm:text-4xl">
                            هدیه‌ای که{" "}
                            <span className="text-primary">خودت</span> انتخاب
                            می‌کنی
                        </h1>

                        <p className="mt-3 max-w-lg text-sm leading-7 text-muted-foreground">
                            اندازه جعبه هدیه سازمان خود را انتخاب کنید، محصولات
                            دلخواه را بچینید و درخواست خود را در چند لحظه ثبت
                            کنید.
                        </p>

                        <MotionStagger
                            delay={0.12}
                            className="mt-6 grid w-full gap-3 sm:grid-cols-3"
                        >
                            <MotionStaggerItem>
                                <Card size="sm" className="h-full bg-muted/40 py-3">
                                    <CardContent className="flex items-center gap-2.5 px-3 text-right">
                                        <Award
                                            size={18}
                                            className="shrink-0 text-primary"
                                        />
                                        <div>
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
                                <Card size="sm" className="h-full bg-muted/40 py-3">
                                    <CardContent className="flex items-center gap-2.5 px-3 text-right">
                                        <Gift
                                            size={18}
                                            className="shrink-0 text-primary"
                                        />
                                        <div>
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
                                <Card size="sm" className="h-full bg-muted/40 py-3">
                                    <CardContent className="flex items-center gap-2.5 px-3 text-right">
                                        <Truck
                                            size={18}
                                            className="shrink-0 text-primary"
                                        />
                                        <div>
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
                                    "mt-7 h-11 w-full max-w-xs gap-2 text-sm font-bold",
                            })}
                        >
                            شروع انتخاب هدیه
                            <ArrowLeft data-icon="inline-end" />
                        </Link>
                    </div>

                    <MotionFloat className="relative mx-auto flex aspect-square w-full max-w-72 items-center justify-center rounded-2xl bg-muted/40 p-6">
                        <Image
                            src={BoxImage}
                            alt="جعبه هدیه سازمانی TSCO"
                            fill
                            priority
                            sizes="(max-width: 768px) 288px, 320px"
                            className="object-contain p-6"
                        />
                    </MotionFloat>
                </CardContent>
            </Card>
            </MotionPage>
        </main>
    );
}

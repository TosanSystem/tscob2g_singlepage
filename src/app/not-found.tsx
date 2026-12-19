import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Gift } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { MotionPage } from "@/components/ui/motion";

export const metadata: Metadata = {
    title: "صفحه مورد نظر یافت نشد (۴۰۴)",
    robots: {
        index: false,
        follow: false,
    },
};

export default function NotFound() {
    return (
        <main className="mx-auto flex min-h-screen w-full max-w-lg items-center justify-center px-4 py-10">
            <MotionPage className="w-full">
                <Card className="w-full py-8 sm:py-10">
                <CardContent className="flex flex-col items-center gap-4 px-6 text-center">
                    <div className="flex flex-col text-primary">
                        <span className="font-sans text-2xl font-black leading-6 tracking-tight">
                            TSCO
                        </span>
                    </div>

                    <Badge variant="outline" className="font-mono text-xs text-primary">
                        404
                    </Badge>

                    <h1 className="text-xl font-bold text-foreground">
                        صفحه مورد نظر یافت نشد
                    </h1>

                    <p className="max-w-sm text-xs leading-6 text-muted-foreground">
                        ممکن است آدرس واردشده اشتباه باشد یا این صفحه جابه‌جا شده
                        باشد. می‌توانید به صفحه اصلی یا بخش انتخاب جعبه هدیه
                        برگردید.
                    </p>

                    <div className="mt-2 flex w-full flex-col gap-2.5 sm:w-auto sm:flex-row">
                        <Link
                            href="/"
                            className={buttonVariants({
                                size: "default",
                                className: "gap-2 text-xs font-bold",
                            })}
                        >
                            <ArrowRight size={15} />
                            بازگشت به صفحه اصلی
                        </Link>
                        <Link
                            href="/gift"
                            className={buttonVariants({
                                variant: "outline",
                                size: "default",
                                className: "gap-2 text-xs font-semibold",
                            })}
                        >
                            <Gift size={15} />
                            طراحی جعبه هدیه
                        </Link>
                    </div>
                </CardContent>
            </Card>
            </MotionPage>
        </main>
    );
}

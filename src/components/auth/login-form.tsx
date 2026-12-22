"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Eye, EyeOff, LogIn } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { MotionPage } from "@/components/ui/motion";
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
    loginSchema,
    type LoginFormValues,
} from "@/features/auth/schemas/login-schema";

type LoginErrorResponse = {
    error?: string;
    issues?: {
        username?: string[];
        password?: string[];
    };
};

export function LoginForm() {
    const router = useRouter();
    const [showPassword, setShowPassword] = useState(false);

    const form = useForm<LoginFormValues>({
        resolver: zodResolver(loginSchema),
        defaultValues: {
            username: "",
            password: "",
        },
    });

    async function onSubmit(values: LoginFormValues) {
        form.clearErrors();

        try {
            const response = await fetch("/api/auth/login", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify(values),
            });

            let result: LoginErrorResponse | null = null;
            try {
                result = await response.json();
            } catch {
                result = null;
            }

            if (!response.ok) {
                if (result?.issues?.username?.[0]) {
                    form.setError("username", {
                        message: result.issues.username[0],
                    });
                }
                if (result?.issues?.password?.[0]) {
                    form.setError("password", {
                        message: result.issues.password[0],
                    });
                }
                form.setError("root", {
                    message:
                        result?.error ?? "ورود انجام نشد. دوباره تلاش کنید.",
                });
                return;
            }

            router.push("/admin");
            router.refresh();
        } catch {
            form.setError("root", {
                message: "خطا در ارتباط با سرور. دوباره تلاش کنید.",
            });
        }
    }

    return (
        <MotionPage className="w-full">
            <Card className="w-full py-6 sm:py-8">
            <CardHeader className="items-center px-6 text-center">
                <div className="mb-2 flex flex-col items-center text-primary">
                    <span className="font-sans text-3xl font-black leading-7 tracking-tight">
                        TSCO
                    </span>
                    <span className="mt-1 text-[10px] font-semibold">
                        تجربه‌ای متفاوت، انتخابی هوشمند
                    </span>
                </div>

                <Badge variant="outline" className="mb-2">
                    پنل مدیریت و همکاری B2B
                </Badge>

                <CardTitle className="text-lg font-bold">
                    ورود به حساب کاربری
                </CardTitle>

                <CardDescription className="text-xs">
                    نام کاربری و رمز عبور خود را وارد کنید.
                </CardDescription>
            </CardHeader>

            <CardContent className="px-6">
                <form
                    onSubmit={form.handleSubmit(onSubmit)}
                    noValidate
                    className="flex flex-col gap-4"
                >
                    <label className="flex flex-col gap-1.5 text-xs font-semibold">
                        نام کاربری <span className="text-primary">*</span>
                        <Input
                            dir="ltr"
                            autoComplete="username"
                            placeholder="username"
                            aria-invalid={Boolean(
                                form.formState.errors.username,
                            )}
                            className="h-11 bg-card text-left text-base shadow-none md:h-10 md:text-xs"
                            {...form.register("username")}
                        />
                        {form.formState.errors.username && (
                            <span className="font-normal text-destructive">
                                {form.formState.errors.username.message}
                            </span>
                        )}
                    </label>

                    <label className="flex flex-col gap-1.5 text-xs font-semibold">
                        رمز عبور <span className="text-primary">*</span>
                        <div className="relative">
                            <Input
                                dir="ltr"
                                type={showPassword ? "text" : "password"}
                                autoComplete="current-password"
                                placeholder="••••••••"
                                aria-invalid={Boolean(
                                    form.formState.errors.password,
                                )}
                                className="h-11 bg-card pr-10 text-left text-base shadow-none md:h-10 md:text-xs"
                                {...form.register("password")}
                            />
                            <Button
                                type="button"
                                variant="ghost"
                                size="icon-sm"
                                onClick={() =>
                                    setShowPassword((prev) => !prev)
                                }
                                aria-label={
                                    showPassword
                                        ? "مخفی کردن رمز عبور"
                                        : "نمایش رمز عبور"
                                }
                                className="absolute top-1/2 right-1.5 -translate-y-1/2 text-muted-foreground after:absolute after:-inset-1.5 hover:text-foreground"
                            >
                                {showPassword ? <EyeOff /> : <Eye />}
                            </Button>
                        </div>
                        {form.formState.errors.password && (
                            <span className="font-normal text-destructive">
                                {form.formState.errors.password.message}
                            </span>
                        )}
                    </label>

                    <AnimatePresence initial={false}>
                        {form.formState.errors.root && (
                            <motion.p
                                key="login-root-error"
                                role="alert"
                                initial={{ opacity: 0, y: -6 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -4 }}
                                transition={{ duration: 0.22 }}
                                className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive"
                            >
                                {form.formState.errors.root.message}
                            </motion.p>
                        )}
                    </AnimatePresence>

                    <Button
                        type="submit"
                        size="lg"
                        disabled={form.formState.isSubmitting}
                        className="mt-2 h-10 w-full gap-2 text-xs font-bold"
                    >
                        {form.formState.isSubmitting
                            ? "در حال بررسی..."
                            : "ورود به پنل"}
                        <LogIn data-icon="inline-end" />
                    </Button>

                    <Link
                        href="/"
                        className={buttonVariants({
                            variant: "ghost",
                            size: "sm",
                            className:
                                "mt-1 w-full gap-1.5 text-xs text-muted-foreground",
                        })}
                    >
                        <ArrowRight size={14} />
                        بازگشت به صفحه اصلی
                    </Link>
                </form>
            </CardContent>
        </Card>
        </MotionPage>
    );
}

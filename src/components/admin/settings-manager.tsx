"use client";

import { Check, Save, Settings2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
    Card,
    CardContent,
    CardDescription,
    CardFooter,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";

const BOX_SIZE_SETTING_OPTIONS: Record<string, string> = {
    S: "کوچک (S)",
    M: "متوسط (M)",
    L: "بزرگ (L)",
};

export type AppSettingRow = {
    id: number;
    key: string;
    value: string;
    label: string;
    description: string | null;
    group_name: string;
};

export function SettingsManager({
    initialSettings,
}: {
    initialSettings: AppSettingRow[];
}) {
    const router = useRouter();
    const [settings, setSettings] = useState<AppSettingRow[]>(initialSettings);
    const [savingSettings, setSavingSettings] = useState(false);
    const [feedback, setFeedback] = useState<string | null>(null);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);

    function updateSettingValue(key: string, value: string) {
        setSettings((prev) =>
            prev.map((item) => (item.key === key ? { ...item, value } : item)),
        );
    }

    async function saveGeneralSettings() {
        setSavingSettings(true);
        setFeedback(null);
        setErrorMsg(null);

        try {
            const response = await fetch("/api/admin/settings", {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    settings: settings.map((s) => ({
                        key: s.key,
                        value: s.value,
                    })),
                }),
            });

            const result = (await response.json().catch(() => null)) as {
                error?: string;
            } | null;

            if (!response.ok) {
                setErrorMsg(result?.error ?? "ذخیره تنظیمات انجام نشد.");
                return;
            }

            setFeedback("تنظیمات وب‌اپلیکیشن با موفقیت ذخیره شد.");
            router.refresh();
        } catch {
            setErrorMsg("خطا در ارتباط با سرور.");
        } finally {
            setSavingSettings(false);
        }
    }

    return (
        <div className="flex flex-col gap-6">
            <div>
                <h1 className="text-xl font-bold text-foreground">
                    تنظیمات وب‌اپلیکیشن
                </h1>
                <p className="mt-1 text-xs text-muted-foreground">
                    پیکربندی تنظیمات عمومی سامانه، اطلاعات پشتیبانی و رفتار صفحه
                    پیکربندی هدیه
                </p>
            </div>

            {feedback && (
                <div className="flex items-center gap-2 rounded-lg border border-success/30 bg-success/15 px-4 py-2.5 text-xs font-medium text-success">
                    <Check size={15} />
                    <span>{feedback}</span>
                </div>
            )}

            {errorMsg && (
                <p
                    role="alert"
                    className="rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-2.5 text-xs text-destructive"
                >
                    {errorMsg}
                </p>
            )}

            <Card className="py-5">
                <CardHeader className="px-5 pb-2">
                    <CardTitle className="flex items-center gap-2 text-base font-bold">
                        <Settings2 size={17} className="text-primary" />
                        تنظیمات عمومی وب‌اپلیکیشن
                    </CardTitle>
                    <CardDescription className="text-xs">
                        تنظیمات ثبت درخواست، اطلاعات تماس و رفتار صفحه پیکربندی
                    </CardDescription>
                </CardHeader>

                <CardContent className="grid gap-4 px-5 pt-2 sm:grid-cols-2">
                    {settings.map((setting) => {
                        const isBoolean =
                            setting.key === "gift_submissions_enabled";
                        const isBoxSize = setting.key === "default_box_size";

                        return (
                            <div
                                key={setting.key}
                                className="flex flex-col gap-1.5 rounded-xl border border-border bg-muted/25 p-3.5"
                            >
                                <div className="flex items-center justify-between gap-2">
                                    <label
                                        htmlFor={`setting-${setting.key}`}
                                        className="text-xs font-bold text-foreground"
                                    >
                                        {setting.label}
                                    </label>
                                    <Badge
                                        variant="outline"
                                        className="font-mono text-[10px]"
                                    >
                                        {setting.group_name}
                                    </Badge>
                                </div>

                                {setting.description && (
                                    <p className="text-[11px] text-muted-foreground">
                                        {setting.description}
                                    </p>
                                )}

                                {isBoolean ? (
                                    <label className="mt-1 flex cursor-pointer items-center gap-2 text-xs">
                                        <Checkbox
                                            id={`setting-${setting.key}`}
                                            checked={setting.value === "true"}
                                            onCheckedChange={(checked) =>
                                                updateSettingValue(
                                                    setting.key,
                                                    checked === true
                                                        ? "true"
                                                        : "false",
                                                )
                                            }
                                        />
                                        <span>
                                            {setting.value === "true"
                                                ? "فعال"
                                                : "غیرفعال"}
                                        </span>
                                    </label>
                                ) : isBoxSize ? (
                                    <Select
                                        value={setting.value}
                                        items={BOX_SIZE_SETTING_OPTIONS}
                                        onValueChange={(val) => {
                                            if (val) {
                                                updateSettingValue(
                                                    setting.key,
                                                    val,
                                                );
                                            }
                                        }}
                                    >
                                        <SelectTrigger
                                            id={`setting-${setting.key}`}
                                            className="mt-1 h-9 w-full text-xs"
                                        >
                                            <SelectValue>
                                                {BOX_SIZE_SETTING_OPTIONS[
                                                    setting.value
                                                ] ?? setting.value}
                                            </SelectValue>
                                        </SelectTrigger>
                                        <SelectContent>
                                            {Object.entries(
                                                BOX_SIZE_SETTING_OPTIONS,
                                            ).map(([value, label]) => (
                                                <SelectItem
                                                    key={value}
                                                    value={value}
                                                >
                                                    {label}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                ) : (
                                    <Input
                                        id={`setting-${setting.key}`}
                                        value={setting.value}
                                        onChange={(e) =>
                                            updateSettingValue(
                                                setting.key,
                                                e.target.value,
                                            )
                                        }
                                        className="mt-1 h-9 bg-card text-xs"
                                    />
                                )}
                            </div>
                        );
                    })}
                </CardContent>

                <CardFooter className="justify-end px-5 py-4">
                    <Button
                        type="button"
                        disabled={savingSettings}
                        onClick={saveGeneralSettings}
                        className="gap-2 text-xs font-bold"
                    >
                        <Save size={14} />
                        {savingSettings
                            ? "در حال ذخیره..."
                            : "ذخیره تنظیمات وب‌اپلیکیشن"}
                    </Button>
                </CardFooter>
            </Card>
        </div>
    );
}

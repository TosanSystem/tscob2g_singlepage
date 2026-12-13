"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Lock } from "lucide-react";
import { useEffect } from "react";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
import { Textarea } from "@/components/ui/textarea";
import {
    ALL_GIFT_STATUSES,
    GIFT_STATUS_META,
    GIFT_STATUS_VALUES,
} from "@/features/admin/constants";
import {
    actorCanEditAttribute,
    actorCanReadAttribute,
    type AdminGiftRequestRow,
    type BoxSizeOption,
} from "@/features/admin/request-types";
import type { AuthActor } from "@/features/auth/types";
import { VISITOR_REQUEST_OPTIONS } from "@/features/gift-configurator/types";

const visitorRequestValues = VISITOR_REQUEST_OPTIONS.map((o) => o.value) as [
    (typeof VISITOR_REQUEST_OPTIONS)[number]["value"],
    ...(typeof VISITOR_REQUEST_OPTIONS)[number]["value"][],
];

const editRequestSchema = z.object({
    status: z.enum(GIFT_STATUS_VALUES),
    contact_name: z.string().trim().max(150),
    contact_job_title: z.string().trim().max(150),
    contact_phone: z.string().trim().max(30),
    company_name_snapshot: z.string().trim().max(255),
    box_size_id: z.string(),
    customer_notes: z.string().trim().max(2000),
    visitor_requests: z.array(z.enum(visitorRequestValues)),
});

type EditRequestFormValues = z.infer<typeof editRequestSchema>;

export function RequestEditDialog({
    request,
    actor,
    boxSizes,
    open,
    onOpenChange,
    onSaved,
}: {
    request: AdminGiftRequestRow | null;
    actor: AuthActor;
    boxSizes: BoxSizeOption[];
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onSaved: () => void;
}) {
    const canReadStatus = actorCanReadAttribute(
        actor,
        "gift_requests",
        "status",
    );
    const canReadContactName = actorCanReadAttribute(
        actor,
        "gift_requests",
        "contact_name",
    );
    const canReadJobTitle = actorCanReadAttribute(
        actor,
        "gift_requests",
        "contact_job_title",
    );
    const canReadPhone = actorCanReadAttribute(
        actor,
        "gift_requests",
        "contact_phone",
    );
    const canReadCompany = actorCanReadAttribute(
        actor,
        "gift_requests",
        "company_name_snapshot",
    );
    const canReadBoxSize = actorCanReadAttribute(
        actor,
        "gift_requests",
        "box_size_id",
    );
    const canReadNotes = actorCanReadAttribute(
        actor,
        "gift_requests",
        "customer_notes",
    );
    const canReadVisitorRequests = actorCanReadAttribute(
        actor,
        "gift_requests",
        "visitor_requests",
    );

    const canEditStatus = actorCanEditAttribute(
        actor,
        "gift_requests",
        "status",
    );
    const canEditContactName = actorCanEditAttribute(
        actor,
        "gift_requests",
        "contact_name",
    );
    const canEditJobTitle = actorCanEditAttribute(
        actor,
        "gift_requests",
        "contact_job_title",
    );
    const canEditPhone = actorCanEditAttribute(
        actor,
        "gift_requests",
        "contact_phone",
    );
    const canEditCompany = actorCanEditAttribute(
        actor,
        "gift_requests",
        "company_name_snapshot",
    );
    const canEditBoxSize = actorCanEditAttribute(
        actor,
        "gift_requests",
        "box_size_id",
    );
    const canEditNotes = actorCanEditAttribute(
        actor,
        "gift_requests",
        "customer_notes",
    );
    const canEditVisitorRequests = actorCanEditAttribute(
        actor,
        "gift_requests",
        "visitor_requests",
    );

    const form = useForm<EditRequestFormValues>({
        resolver: zodResolver(editRequestSchema),
        defaultValues: {
            status: request?.status ?? "AWAITING_CONFIRMATION",
            contact_name:
                canReadContactName || canEditContactName
                    ? (request?.contact_name ?? "")
                    : "",
            contact_job_title:
                canReadJobTitle || canEditJobTitle
                    ? (request?.contact_job_title ?? "")
                    : "",
            contact_phone:
                canReadPhone || canEditPhone
                    ? (request?.contact_phone ?? "")
                    : "",
            company_name_snapshot:
                canReadCompany || canEditCompany
                    ? (request?.company_name_snapshot ?? "")
                    : "",
            box_size_id: String(request?.box_size_id ?? boxSizes[0]?.id ?? 1),
            customer_notes:
                canReadNotes || canEditNotes
                    ? (request?.customer_notes ?? "")
                    : "",
            visitor_requests:
                canReadVisitorRequests || canEditVisitorRequests
                    ? (request?.visitor_requests ?? []).filter(
                          (v): v is (typeof visitorRequestValues)[number] =>
                              visitorRequestValues.includes(
                                  v as (typeof visitorRequestValues)[number],
                              ),
                      )
                    : [],
        },
    });

    useEffect(() => {
        if (!request) return;
        form.reset({
            status: request.status,
            contact_name:
                canReadContactName || canEditContactName
                    ? request.contact_name
                    : "",
            contact_job_title:
                canReadJobTitle || canEditJobTitle
                    ? (request.contact_job_title ?? "")
                    : "",
            contact_phone:
                canReadPhone || canEditPhone ? request.contact_phone : "",
            company_name_snapshot:
                canReadCompany || canEditCompany
                    ? request.company_name_snapshot
                    : "",
            box_size_id: String(request.box_size_id),
            customer_notes:
                canReadNotes || canEditNotes
                    ? (request.customer_notes ?? "")
                    : "",
            visitor_requests:
                canReadVisitorRequests || canEditVisitorRequests
                    ? request.visitor_requests.filter(
                          (v): v is (typeof visitorRequestValues)[number] =>
                              visitorRequestValues.includes(
                                  v as (typeof visitorRequestValues)[number],
                              ),
                      )
                    : [],
        });
    }, [
        request,
        form,
        canReadContactName,
        canEditContactName,
        canReadJobTitle,
        canEditJobTitle,
        canReadPhone,
        canEditPhone,
        canReadCompany,
        canEditCompany,
        canReadNotes,
        canEditNotes,
        canReadVisitorRequests,
        canEditVisitorRequests,
    ]);

    if (!request) return null;

    async function onSubmit(values: EditRequestFormValues) {
        if (!request) return;

        let hasValidationError = false;
        if (canEditContactName && values.contact_name.length < 2) {
            form.setError("contact_name", {
                message: "نام حداقل ۲ کاراکتر باشد",
            });
            hasValidationError = true;
        }
        if (canEditPhone && values.contact_phone.length < 7) {
            form.setError("contact_phone", {
                message: "شماره تماس معتبر نیست",
            });
            hasValidationError = true;
        }
        if (canEditCompany && values.company_name_snapshot.length < 2) {
            form.setError("company_name_snapshot", {
                message: "نام شرکت حداقل ۲ کاراکتر باشد",
            });
            hasValidationError = true;
        }
        if (hasValidationError) return;

        const payload: Record<string, unknown> = {};
        if (canEditStatus) payload.status = values.status;
        if (canEditContactName) payload.contact_name = values.contact_name;
        if (canEditJobTitle)
            payload.contact_job_title = values.contact_job_title;
        if (canEditPhone) payload.contact_phone = values.contact_phone;
        if (canEditCompany)
            payload.company_name_snapshot = values.company_name_snapshot;
        if (canEditBoxSize) payload.box_size_id = Number(values.box_size_id);
        if (canEditNotes) payload.customer_notes = values.customer_notes;
        if (canEditVisitorRequests)
            payload.visitor_requests = values.visitor_requests;

        if (Object.keys(payload).length === 0) {
            form.setError("root", {
                message: "هیچ فیلدی برای نقش شما قابل ویرایش نیست.",
            });
            return;
        }

        try {
            const response = await fetch(`/api/admin/requests/${request.id}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
            });

            const result = (await response.json().catch(() => null)) as {
                error?: string;
            } | null;

            if (!response.ok) {
                form.setError("root", {
                    message: result?.error ?? "به‌روزرسانی انجام نشد.",
                });
                return;
            }

            onOpenChange(false);
            onSaved();
        } catch {
            form.setError("root", {
                message: "خطا در ارتباط با سرور.",
            });
        }
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
                <DialogHeader>
                    <DialogTitle className="text-base font-bold">
                        ویرایش درخواست{" "}
                        <span dir="ltr" className="font-mono text-primary">
                            {request.tracking_code}
                        </span>
                    </DialogTitle>
                    <DialogDescription className="text-xs">
                        فقط فیلدهای مجاز مطابق دسترسی نقش شما قابل ویرایش هستند.
                    </DialogDescription>
                </DialogHeader>

                <form
                    onSubmit={form.handleSubmit(onSubmit)}
                    className="flex flex-col gap-4"
                >
                    <div className="grid gap-3 sm:grid-cols-2">
                        <label className="flex flex-col gap-1.5 text-xs font-semibold">
                            <span className="flex items-center gap-1.5">
                                نام و نام خانوادگی
                                {!canEditContactName && (
                                    <Badge variant="outline" className="text-[10px]">
                                        <Lock size={10} /> فقط خواندنی
                                    </Badge>
                                )}
                            </span>
                            {!canReadContactName && !canEditContactName ? (
                                <Input
                                    disabled
                                    value="بدون مجوز مشاهده"
                                    className="h-9 text-xs text-muted-foreground"
                                />
                            ) : (
                                <Input
                                    disabled={!canEditContactName}
                                    className="h-9 text-xs"
                                    {...form.register("contact_name")}
                                />
                            )}
                            {form.formState.errors.contact_name && (
                                <span className="font-normal text-destructive">
                                    {form.formState.errors.contact_name.message}
                                </span>
                            )}
                        </label>

                        <label className="flex flex-col gap-1.5 text-xs font-semibold">
                            <span className="flex items-center gap-1.5">
                                سمت
                                {!canEditJobTitle && (
                                    <Badge variant="outline" className="text-[10px]">
                                        <Lock size={10} /> فقط خواندنی
                                    </Badge>
                                )}
                            </span>
                            {!canReadJobTitle && !canEditJobTitle ? (
                                <Input
                                    disabled
                                    value="بدون مجوز مشاهده"
                                    className="h-9 text-xs text-muted-foreground"
                                />
                            ) : (
                                <Input
                                    disabled={!canEditJobTitle}
                                    className="h-9 text-xs"
                                    {...form.register("contact_job_title")}
                                />
                            )}
                        </label>

                        <label className="flex flex-col gap-1.5 text-xs font-semibold">
                            <span className="flex items-center gap-1.5">
                                شماره تماس
                                {!canEditPhone && (
                                    <Badge variant="outline" className="text-[10px]">
                                        <Lock size={10} /> فقط خواندنی
                                    </Badge>
                                )}
                            </span>
                            {!canReadPhone && !canEditPhone ? (
                                <Input
                                    disabled
                                    value="بدون مجوز مشاهده"
                                    className="h-9 text-xs text-muted-foreground"
                                />
                            ) : (
                                <Input
                                    dir="ltr"
                                    disabled={!canEditPhone}
                                    className="h-9 text-left text-xs"
                                    {...form.register("contact_phone")}
                                />
                            )}
                            {form.formState.errors.contact_phone && (
                                <span className="font-normal text-destructive">
                                    {
                                        form.formState.errors.contact_phone
                                            .message
                                    }
                                </span>
                            )}
                        </label>

                        <label className="flex flex-col gap-1.5 text-xs font-semibold">
                            <span className="flex items-center gap-1.5">
                                نام شرکت
                                {!canEditCompany && (
                                    <Badge variant="outline" className="text-[10px]">
                                        <Lock size={10} /> فقط خواندنی
                                    </Badge>
                                )}
                            </span>
                            {!canReadCompany && !canEditCompany ? (
                                <Input
                                    disabled
                                    value="بدون مجوز مشاهده"
                                    className="h-9 text-xs text-muted-foreground"
                                />
                            ) : (
                                <Input
                                    disabled={!canEditCompany}
                                    className="h-9 text-xs"
                                    {...form.register("company_name_snapshot")}
                                />
                            )}
                            {form.formState.errors.company_name_snapshot && (
                                <span className="font-normal text-destructive">
                                    {
                                        form.formState.errors
                                            .company_name_snapshot.message
                                    }
                                </span>
                            )}
                        </label>

                        <label className="flex flex-col gap-1.5 text-xs font-semibold">
                            <span className="flex items-center gap-1.5">
                                وضعیت درخواست
                                {!canEditStatus && (
                                    <Badge variant="outline" className="text-[10px]">
                                        <Lock size={10} /> فقط خواندنی
                                    </Badge>
                                )}
                            </span>
                            {!canReadStatus && !canEditStatus ? (
                                <Input
                                    disabled
                                    value="بدون مجوز مشاهده"
                                    className="h-9 text-xs text-muted-foreground"
                                />
                            ) : (
                                <select
                                    disabled={!canEditStatus}
                                    className="h-9 rounded-lg border border-input bg-card px-2.5 text-xs outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50"
                                    {...form.register("status")}
                                >
                                    {ALL_GIFT_STATUSES.map((status) => (
                                        <option key={status} value={status}>
                                            {GIFT_STATUS_META[status].label}
                                        </option>
                                    ))}
                                </select>
                            )}
                        </label>

                        <label className="flex flex-col gap-1.5 text-xs font-semibold">
                            <span className="flex items-center gap-1.5">
                                اندازه جعبه
                                {!canEditBoxSize && (
                                    <Badge variant="outline" className="text-[10px]">
                                        <Lock size={10} /> فقط خواندنی
                                    </Badge>
                                )}
                            </span>
                            {!canReadBoxSize && !canEditBoxSize ? (
                                <Input
                                    disabled
                                    value="بدون مجوز مشاهده"
                                    className="h-9 text-xs text-muted-foreground"
                                />
                            ) : (
                                <select
                                    disabled={!canEditBoxSize}
                                    className="h-9 rounded-lg border border-input bg-card px-2.5 text-xs outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50"
                                    {...form.register("box_size_id")}
                                >
                                    {boxSizes.map((box) => (
                                        <option key={box.id} value={box.id}>
                                            {box.name} ({box.code})
                                        </option>
                                    ))}
                                </select>
                            )}
                        </label>
                    </div>

                    <div className="flex flex-col gap-2 rounded-lg border border-border p-3">
                        <span className="flex items-center gap-1.5 text-xs font-semibold">
                            درخواست‌های بازدیدکننده
                            {!canEditVisitorRequests && (
                                <Badge variant="outline" className="text-[10px]">
                                    <Lock size={10} /> فقط خواندنی
                                </Badge>
                            )}
                        </span>

                        {!canReadVisitorRequests && !canEditVisitorRequests ? (
                            <p className="text-xs text-muted-foreground">
                                بدون مجوز مشاهده
                            </p>
                        ) : (
                            <Controller
                                control={form.control}
                                name="visitor_requests"
                                render={({ field }) => {
                                    const values = Array.isArray(field.value)
                                        ? field.value
                                        : [];

                                    return (
                                        <div className="flex flex-col gap-2">
                                            {VISITOR_REQUEST_OPTIONS.map(
                                                (option) => {
                                                    const checked =
                                                        values.includes(
                                                            option.value,
                                                        );
                                                    return (
                                                        <label
                                                            key={option.value}
                                                            className="flex cursor-pointer items-center gap-2 text-xs"
                                                        >
                                                            <Checkbox
                                                                disabled={
                                                                    !canEditVisitorRequests
                                                                }
                                                                checked={
                                                                    checked
                                                                }
                                                                onCheckedChange={(
                                                                    next,
                                                                ) => {
                                                                    const updated =
                                                                        next ===
                                                                        true
                                                                            ? [
                                                                                  ...values,
                                                                                  option.value,
                                                                              ]
                                                                            : values.filter(
                                                                                  (
                                                                                      item,
                                                                                  ) =>
                                                                                      item !==
                                                                                      option.value,
                                                                              );
                                                                    field.onChange(
                                                                        updated,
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
                        )}
                    </div>

                    <label className="flex flex-col gap-1.5 text-xs font-semibold">
                        <span className="flex items-center gap-1.5">
                            یادداشت‌ها
                            {!canEditNotes && (
                                <Badge variant="outline" className="text-[10px]">
                                    <Lock size={10} /> فقط خواندنی
                                </Badge>
                            )}
                        </span>
                        {!canReadNotes && !canEditNotes ? (
                            <Textarea
                                disabled
                                value="بدون مجوز مشاهده"
                                className="min-h-20 text-xs text-muted-foreground"
                            />
                        ) : (
                            <Textarea
                                disabled={!canEditNotes}
                                className="min-h-20 text-xs"
                                {...form.register("customer_notes")}
                            />
                        )}
                    </label>

                    {form.formState.errors.root && (
                        <p
                            role="alert"
                            className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive"
                        >
                            {form.formState.errors.root.message}
                        </p>
                    )}

                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => onOpenChange(false)}
                        >
                            انصراف
                        </Button>
                        <Button
                            type="submit"
                            disabled={form.formState.isSubmitting}
                        >
                            {form.formState.isSubmitting
                                ? "در حال ذخیره..."
                                : "ذخیره تغییرات"}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}

"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import {
    Building2,
    Calendar,
    Check,
    ChevronDown,
    Clipboard,
    ClipboardList,
    Code2,
    History,
    ImageIcon,
    Mail,
    Package,
    Phone,
    RefreshCw,
    Send,
    User,
} from "lucide-react";
import { useEffect, useState } from "react";

import type { gift_requests_status } from "@/../generated/prisma/client";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/toast";
import {
    ALL_GIFT_STATUSES,
    formatPersianDateTime,
    formatPersianNumber,
    GIFT_STATUS_META,
} from "@/features/admin/constants";
import {
    actorCanEditAttribute,
    actorCanReadAttribute,
    actorHasPermission,
    type AdminGiftRequestRow,
} from "@/features/admin/request-types";
import type { AuthActor } from "@/features/auth/types";
import {
    BOX_GRADE_LABELS,
    formatProductPrice,
    formatToman,
} from "@/features/gift-configurator/pricing";
import type { TimyarGiftRequestPayload } from "@/lib/erp/timyar";
import { VISITOR_REQUEST_OPTIONS } from "@/features/gift-configurator/types";

type TimyarSyncSummaryResponse = {
    configured: boolean;
    enabled: boolean;
    attemptCount: number;
    lastSync: {
        status: "sent" | "failed";
        syncedAt: string | null;
        httpStatus: number | null;
        error: string | null;
        responsePreview: string | null;
        triggeredBy: string;
        manualTrigger: boolean;
    } | null;
    payload: TimyarGiftRequestPayload;
    result?: {
        sent: boolean;
        status: "sent" | "failed" | "disabled" | "unconfigured";
        error: string | null;
    };
    message?: string;
};

const VISITOR_REQUEST_LABEL_MAP = new Map<string, string>([
    ...VISITOR_REQUEST_OPTIONS.map((o) => [o.value, o.label] as [string, string]),
    ["corporate_gifts_price_list", "دریافت لیست قیمت هدایای سازمانی"],
    ["computer_accessories_price_list", "دریافت لیست قیمت لوازم جانبی کامپیوتر"],
    ["corporate_catalog", "دریافت کاتالوگ سازمانی"],
]);

export function RequestDetailsDialog({
    request,
    actor,
    open,
    loading = false,
    onOpenChange,
    onStatusChanged,
}: {
    request: AdminGiftRequestRow | null;
    actor?: AuthActor;
    open: boolean;
    loading?: boolean;
    onOpenChange: (open: boolean) => void;
    onStatusChanged?: (
        requestId: number,
        nextStatus: gift_requests_status,
    ) => void;
}) {
    const router = useRouter();
    const [updatingStatus, setUpdatingStatus] = useState(false);
    const [statusError, setStatusError] = useState<string | null>(null);

    const [timyarInfo, setTimyarInfo] =
        useState<TimyarSyncSummaryResponse | null>(null);
    const [timyarLoading, setTimyarLoading] = useState(false);
    const [timyarSending, setTimyarSending] = useState(false);
    const [timyarFeedback, setTimyarFeedback] = useState<{
        type: "success" | "warning" | "error";
        text: string;
    } | null>(null);
    const [showTimyarJson, setShowTimyarJson] = useState(false);
    const [copiedJson, setCopiedJson] = useState(false);

    useEffect(() => {
        if (!open || !request?.id) {
            setTimyarInfo(null);
            setTimyarFeedback(null);
            setShowTimyarJson(false);
            return;
        }

        const controller = new AbortController();
        setTimyarLoading(true);
        setTimyarFeedback(null);

        fetch(`/api/admin/requests/${request.id}/timyar`, {
            signal: controller.signal,
            cache: "no-store",
        })
            .then(async (res) => {
                if (!res.ok) return null;
                return (await res.json()) as TimyarSyncSummaryResponse;
            })
            .then((data) => {
                if (data) setTimyarInfo(data);
            })
            .catch(() => {
                // Ignore abort / network errors on passive status fetch
            })
            .finally(() => {
                if (!controller.signal.aborted) setTimyarLoading(false);
            });

        return () => controller.abort();
    }, [open, request?.id]);

    if (!open) return null;

    const canReadStatus =
        !actor || actorCanReadAttribute(actor, "gift_requests", "status");
    const canReadContactName =
        !actor || actorCanReadAttribute(actor, "gift_requests", "contact_name");
    const canReadJobTitle =
        !actor ||
        actorCanReadAttribute(actor, "gift_requests", "contact_job_title");
    const canReadPhone =
        !actor ||
        actorCanReadAttribute(actor, "gift_requests", "contact_phone");
    const canReadCompany =
        !actor ||
        actorCanReadAttribute(actor, "gift_requests", "company_name_snapshot");
    const canReadBoxSize =
        !actor || actorCanReadAttribute(actor, "gift_requests", "box_size_id");
    const canReadVisitorRequests =
        !actor ||
        actorCanReadAttribute(actor, "gift_requests", "visitor_requests");
    const canReadNotes =
        !actor ||
        actorCanReadAttribute(actor, "gift_requests", "customer_notes");

    const canEditStatus =
        Boolean(actor) &&
        canReadStatus &&
        actorHasPermission(actor!, "gift_requests:update") &&
        actorCanEditAttribute(actor!, "gift_requests", "status");

    const canTriggerTimyar =
        Boolean(actor) && actorHasPermission(actor!, "gift_requests:update");

    async function handleManualTimyarSync() {
        if (!request) return;
        setTimyarSending(true);
        setTimyarFeedback(null);

        try {
            const response = await fetch(
                `/api/admin/requests/${request.id}/timyar`,
                {
                    method: "POST",
                },
            );

            const body = (await response.json().catch(() => null)) as
                | (TimyarSyncSummaryResponse & { error?: string })
                | null;

            if (!response.ok || !body) {
                setTimyarFeedback({
                    type: "error",
                    text: body?.error ?? "ارسال دستی به تیمیار انجام نشد.",
                });
                return;
            }

            setTimyarInfo(body);

            if (body.result?.sent) {
                const msg =
                    body.message ?? "درخواست با موفقیت به API تیمیار ارسال شد.";
                setTimyarFeedback({ type: "success", text: msg });
                toast.success(msg);
                router.refresh();
            } else if (
                body.result?.status === "unconfigured" ||
                body.result?.status === "disabled"
            ) {
                setTimyarFeedback({
                    type: "warning",
                    text:
                        body.message ??
                        "آدرس API تیمیار هنوز در سرور تنظیم نشده است.",
                });
            } else {
                setTimyarFeedback({
                    type: "error",
                    text:
                        body.message ??
                        "ارسال به API تیمیار با خطا مواجه شد.",
                });
            }
        } catch {
            setTimyarFeedback({
                type: "error",
                text: "خطا در ارتباط با سرور هنگام ارسال به تیمیار.",
            });
        } finally {
            setTimyarSending(false);
        }
    }

    async function handleCopyTimyarJson() {
        if (!timyarInfo?.payload) return;
        try {
            await navigator.clipboard.writeText(
                JSON.stringify(timyarInfo.payload, null, 2),
            );
            setCopiedJson(true);
            toast.success("متن JSON کپی شد.");
            window.setTimeout(() => setCopiedJson(false), 2000);
        } catch {
            setCopiedJson(false);
        }
    }

    async function handleStatusChange(nextStatus: gift_requests_status) {
        if (!request) return;
        setUpdatingStatus(true);
        setStatusError(null);

        try {
            const response = await fetch(`/api/admin/requests/${request.id}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ status: nextStatus }),
            });

            if (!response.ok) {
                const body = (await response.json().catch(() => null)) as {
                    error?: string;
                } | null;
                setStatusError(body?.error ?? "تغییر وضعیت انجام نشد.");
                return;
            }

            onStatusChanged?.(request.id, nextStatus);
            toast.success("وضعیت درخواست به‌روزرسانی شد.");
            router.refresh();
        } catch {
            setStatusError("خطا در ارتباط با سرور.");
        } finally {
            setUpdatingStatus(false);
        }
    }

    const statusMeta = request ? GIFT_STATUS_META[request.status] : null;
    const totalUnits = request
        ? request.items.reduce((sum, item) => sum + item.quantity, 0)
        : 0;

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
                {loading || !request || !statusMeta ? (
                    <>
                        <DialogHeader>
                            <DialogTitle className="text-base font-bold">
                                در حال بارگذاری جزئیات درخواست...
                            </DialogTitle>
                        </DialogHeader>
                        <div className="flex flex-col gap-4 py-2">
                            <div className="grid gap-3 sm:grid-cols-2">
                                <Skeleton className="h-32 rounded-xl" />
                                <Skeleton className="h-32 rounded-xl" />
                            </div>
                            <Skeleton className="h-12 rounded-lg" />
                            <div className="grid gap-2 sm:grid-cols-2">
                                <Skeleton className="h-16 rounded-xl" />
                                <Skeleton className="h-16 rounded-xl" />
                            </div>
                        </div>
                    </>
                ) : (
                    <>
                        <DialogHeader>
                            <div className="flex flex-wrap items-center gap-2">
                                <DialogTitle className="text-base font-bold">
                                    جزئیات درخواست{" "}
                                    <span
                                        dir="ltr"
                                        className="font-mono text-primary"
                                    >
                                        {request.tracking_code}
                                    </span>
                                </DialogTitle>

                                {!canReadStatus ? (
                                    <Badge
                                        variant="outline"
                                        className="text-[10px] text-muted-foreground"
                                    >
                                        بدون مجوز مشاهده وضعیت
                                    </Badge>
                                ) : canEditStatus ? (
                                    <DropdownMenu>
                                        <DropdownMenuTrigger
                                            render={
                                                <Button
                                                    type="button"
                                                    variant="outline"
                                                    size="xs"
                                                    disabled={updatingStatus}
                                                    className={`h-6 gap-1 rounded-full px-2.5 text-[10px] font-semibold ${statusMeta.badgeClass}`}
                                                />
                                            }
                                        >
                                            <span>{statusMeta.label}</span>
                                            <ChevronDown size={11} />
                                        </DropdownMenuTrigger>
                                        <DropdownMenuContent
                                            align="start"
                                            className="w-44"
                                        >
                                            {ALL_GIFT_STATUSES.map((status) => (
                                                <DropdownMenuItem
                                                    key={status}
                                                    disabled={
                                                        status ===
                                                        request.status
                                                    }
                                                    onClick={() =>
                                                        handleStatusChange(
                                                            status,
                                                        )
                                                    }
                                                >
                                                    <span
                                                        className="size-2 rounded-full"
                                                        style={{
                                                            backgroundColor:
                                                                GIFT_STATUS_META[
                                                                    status
                                                                ].chartColor,
                                                        }}
                                                    />
                                                    <span>
                                                        {
                                                            GIFT_STATUS_META[
                                                                status
                                                            ].label
                                                        }
                                                    </span>
                                                </DropdownMenuItem>
                                            ))}
                                        </DropdownMenuContent>
                                    </DropdownMenu>
                                ) : (
                                    <Badge
                                        variant="outline"
                                        className={`text-[10px] ${statusMeta.badgeClass}`}
                                    >
                                        {statusMeta.label}
                                    </Badge>
                                )}
                            </div>
                            <DialogDescription className="text-xs">
                                ثبت‌شده در{" "}
                                {formatPersianDateTime(request.submitted_at)}
                            </DialogDescription>
                        </DialogHeader>

                        {statusError && (
                            <p
                                role="alert"
                                className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive"
                            >
                                {statusError}
                            </p>
                        )}

                        <div className="flex flex-col gap-4">
                            {/* Visitor & Box Info */}
                            <div className="grid gap-3 sm:grid-cols-2">
                                <Card size="sm" className="bg-muted/30 py-3">
                                    <CardContent className="flex flex-col gap-2 px-4 text-xs">
                                        <p className="font-bold text-foreground">
                                            اطلاعات بازدیدکننده و شرکت
                                        </p>
                                        <span className="flex items-center gap-1.5 text-muted-foreground">
                                            <User
                                                size={13}
                                                className="text-primary"
                                            />
                                            {canReadContactName ? (
                                                <strong className="text-foreground">
                                                    {request.contact_name}
                                                </strong>
                                            ) : (
                                                <span>بدون مجوز مشاهده</span>
                                            )}
                                            {canReadJobTitle &&
                                            request.contact_job_title
                                                ? `(${request.contact_job_title})`
                                                : ""}
                                        </span>
                                        <span className="flex items-center gap-1.5 text-muted-foreground">
                                            <Building2
                                                size={13}
                                                className="text-primary"
                                            />
                                            {canReadCompany
                                                ? request.company_name_snapshot
                                                : "بدون مجوز مشاهده"}
                                        </span>
                                        <span
                                            dir="ltr"
                                            className="flex items-center justify-end gap-1.5 font-mono text-[11px] text-muted-foreground"
                                        >
                                            {canReadPhone
                                                ? request.contact_phone
                                                : "بدون مجوز مشاهده"}
                                            <Phone
                                                size={12}
                                                className="text-primary"
                                            />
                                        </span>
                                        {request.contact_email && (
                                            <span
                                                dir="ltr"
                                                className="flex items-center justify-end gap-1.5 font-mono text-[11px] text-muted-foreground"
                                            >
                                                {request.contact_email}
                                                <Mail
                                                    size={12}
                                                    className="text-primary"
                                                />
                                            </span>
                                        )}
                                    </CardContent>
                                </Card>

                                <Card size="sm" className="bg-muted/30 py-3">
                                    <CardContent className="flex flex-col gap-2 px-4 text-xs">
                                        <p className="font-bold text-foreground">
                                            مشخصات جعبه و زمان‌بندی
                                        </p>
                                        <span className="flex items-center gap-1.5 text-muted-foreground">
                                            <Package
                                                size={13}
                                                className="text-primary"
                                            />
                                            {canReadBoxSize
                                                ? `جعبه ${request.box_sizes.name} (${request.box_sizes.code}) — گرید ${BOX_GRADE_LABELS[request.box_grade] ?? request.box_grade} (${formatPersianNumber(totalUnits)} محصول)`
                                                : "بدون مجوز مشاهده اندازه جعبه"}
                                        </span>
                                        {request.total_price_snapshot > 0 && (
                                            <span className="text-[11px] font-bold text-primary">
                                                مبلغ کل:{" "}
                                                {formatToman(
                                                    request.total_price_snapshot,
                                                )}
                                            </span>
                                        )}
                                        <span className="flex items-center gap-1.5 text-muted-foreground">
                                            <Calendar
                                                size={13}
                                                className="text-primary"
                                            />
                                            آخرین بروزرسانی:{" "}
                                            {formatPersianDateTime(
                                                request.updated_at,
                                            )}
                                        </span>
                                        {request.confirmed_at && (
                                            <span className="text-[11px] text-muted-foreground">
                                                تایید شده در:{" "}
                                                {formatPersianDateTime(
                                                    request.confirmed_at,
                                                )}
                                            </span>
                                        )}
                                        {request.delivered_at && (
                                            <span className="text-[11px] text-muted-foreground">
                                                تحویل شده در:{" "}
                                                {formatPersianDateTime(
                                                    request.delivered_at,
                                                )}
                                            </span>
                                        )}
                                    </CardContent>
                                </Card>
                            </div>

                            {/* Visitor Requests (catalog / price lists) */}
                            <div className="flex flex-col gap-2">
                                <p className="flex items-center gap-1.5 text-xs font-bold">
                                    <ClipboardList
                                        size={14}
                                        className="text-primary"
                                    />
                                    درخواست‌های ثبت‌شده بازدیدکننده
                                </p>
                                {!canReadVisitorRequests ? (
                                    <p className="text-xs text-muted-foreground">
                                        بدون مجوز مشاهده
                                    </p>
                                ) : request.visitor_requests.length > 0 ? (
                                    <div className="flex flex-wrap gap-1.5">
                                        {request.visitor_requests.map(
                                            (reqKey) => (
                                                <Badge
                                                    key={reqKey}
                                                    variant="secondary"
                                                    className="text-[11px]"
                                                >
                                                    {VISITOR_REQUEST_LABEL_MAP.get(
                                                        reqKey,
                                                    ) ?? reqKey}
                                                </Badge>
                                            ),
                                        )}
                                    </div>
                                ) : (
                                    <p className="text-xs text-muted-foreground">
                                        موردی انتخاب نشده است.
                                    </p>
                                )}
                            </div>

                            {canReadNotes && request.customer_notes && (
                                <div className="rounded-lg border border-border bg-muted/30 p-3 text-xs">
                                    <p className="font-bold text-foreground">
                                        یادداشت‌ها
                                    </p>
                                    <p className="mt-1 whitespace-pre-wrap text-muted-foreground">
                                        {request.customer_notes}
                                    </p>
                                </div>
                            )}

                            <Separator />

                            {/* Selected Products Inside the Box */}
                            <div className="flex flex-col gap-2">
                                <p className="text-xs font-bold">
                                    محصولات داخل جعبه (
                                    {formatPersianNumber(request.items.length)}{" "}
                                    نوع / {formatPersianNumber(totalUnits)} عدد)
                                </p>

                                <div className="grid gap-2 sm:grid-cols-2">
                                    {request.items.map((item) => (
                                        <Card
                                            key={item.id}
                                            size="sm"
                                            className="py-2"
                                        >
                                            <CardContent className="flex items-center justify-between gap-2.5 px-3">
                                                <div className="flex min-w-0 items-center gap-2.5">
                                                    <div className="relative flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-md bg-muted">
                                                        {item.image_url ? (
                                                            <Image
                                                                src={
                                                                    item.image_url
                                                                }
                                                                alt={
                                                                    item.product_name_snapshot
                                                                }
                                                                fill
                                                                sizes="40px"
                                                                className="object-contain p-0.5"
                                                            />
                                                        ) : (
                                                            <ImageIcon
                                                                size={18}
                                                                className="text-muted-foreground"
                                                            />
                                                        )}
                                                    </div>
                                                    <div className="min-w-0">
                                                        <p className="truncate text-xs font-semibold">
                                                            {
                                                                item.product_name_snapshot
                                                            }
                                                        </p>
                                                        <p
                                                            dir="ltr"
                                                            className="truncate text-right font-mono text-[10px] text-muted-foreground"
                                                        >
                                                            {item.sku_snapshot}
                                                        </p>
                                                    </div>
                                                </div>

                                                <Badge
                                                    variant="ghost"
                                                    className="shrink-0 text-[10px] font-bold text-primary tabular-nums"
                                                >
                                                    {formatProductPrice(
                                                        item.unit_price_snapshot,
                                                    )}
                                                </Badge>
                                            </CardContent>
                                        </Card>
                                    ))}
                                </div>
                            </div>

                            {/* Timyar ERP Integration Section */}
                            <Separator />
                            <Card size="sm" className="bg-muted/25 py-3">
                                <CardContent className="flex flex-col gap-3 px-4 text-xs">
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <Send
                                                size={14}
                                                className="text-primary"
                                            />
                                            <span className="font-bold text-foreground">
                                                وضعیت ارسال به ERP تیمیار
                                            </span>
                                            {timyarLoading ? (
                                                <Skeleton className="h-5 w-20 rounded-full" />
                                            ) : timyarInfo?.lastSync?.status ===
                                              "sent" ? (
                                                <Badge
                                                    variant="outline"
                                                    className="border-success/30 bg-success/15 text-[10px] text-success"
                                                >
                                                    ارسال شده
                                                </Badge>
                                            ) : timyarInfo?.lastSync?.status ===
                                              "failed" ? (
                                                <Badge
                                                    variant="outline"
                                                    className="border-destructive/30 bg-destructive/10 text-[10px] text-destructive"
                                                >
                                                    خطا در ارسال
                                                </Badge>
                                            ) : (
                                                <Badge
                                                    variant="outline"
                                                    className="text-[10px] text-muted-foreground"
                                                >
                                                    ارسال نشده
                                                </Badge>
                                            )}
                                        </div>

                                        {canTriggerTimyar && (
                                            <Button
                                                type="button"
                                                size="xs"
                                                variant={
                                                    timyarInfo?.lastSync
                                                        ?.status === "sent"
                                                        ? "outline"
                                                        : "default"
                                                }
                                                disabled={timyarSending}
                                                onClick={handleManualTimyarSync}
                                                className="gap-1.5 text-[11px] font-bold"
                                            >
                                                {timyarSending ? (
                                                    <RefreshCw
                                                        size={12}
                                                        className="animate-spin"
                                                    />
                                                ) : (
                                                    <Send size={12} />
                                                )}
                                                <span>
                                                    {timyarSending
                                                        ? "در حال ارسال..."
                                                        : timyarInfo?.lastSync
                                                            ? "ارسال مجدد به تیمیار"
                                                            : "ارسال دستی به تیمیار"}
                                                </span>
                                            </Button>
                                        )}
                                    </div>

                                    {!timyarLoading &&
                                        timyarInfo &&
                                        !timyarInfo.configured && (
                                            <p className="rounded-lg border border-warning/30 bg-warning/10 px-3 py-2 text-[11px] text-warning-foreground">
                                                آدرس API تیمیار (
                                                <span
                                                    dir="ltr"
                                                    className="font-mono font-semibold"
                                                >
                                                    TIMYAR_API_URL
                                                </span>
                                                ) هنوز در تنظیمات سرور ثبت نشده
                                                است. پس از ثبت آدرس، ارسال
                                                خودکار و دستی فعال می‌شود.
                                            </p>
                                        )}

                                    {timyarInfo?.lastSync ? (
                                        <div className="flex flex-col gap-1.5 rounded-lg bg-background/70 p-2.5 ring-1 ring-border/60 text-[11px]">
                                            <div className="flex flex-wrap items-center justify-between gap-2">
                                                <span className="text-muted-foreground">
                                                    آخرین تلاش:{" "}
                                                    <strong className="text-foreground">
                                                        {formatPersianDateTime(
                                                            timyarInfo.lastSync
                                                                .syncedAt,
                                                        )}
                                                    </strong>
                                                </span>
                                                <span className="text-muted-foreground">
                                                    تعداد تلاش:{" "}
                                                    <strong className="text-foreground tabular-nums">
                                                        {formatPersianNumber(
                                                            timyarInfo.attemptCount,
                                                        )}
                                                    </strong>
                                                </span>
                                            </div>
                                            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-muted-foreground">
                                                <span>
                                                    روش:{" "}
                                                    <strong className="text-foreground">
                                                        {timyarInfo.lastSync
                                                            .manualTrigger
                                                            ? "ارسال دستی"
                                                            : "ارسال خودکار"}
                                                    </strong>{" "}
                                                    ({timyarInfo.lastSync.triggeredBy})
                                                </span>
                                                {timyarInfo.lastSync
                                                    .httpStatus !== null && (
                                                    <span
                                                        dir="ltr"
                                                        className="font-mono text-[10px]"
                                                    >
                                                        HTTP{" "}
                                                        {
                                                            timyarInfo.lastSync
                                                                .httpStatus
                                                        }
                                                    </span>
                                                )}
                                            </div>
                                            {timyarInfo.lastSync.error && (
                                                <p className="mt-1 break-words rounded bg-destructive/10 px-2 py-1 font-mono text-[10px] text-destructive">
                                                    {timyarInfo.lastSync.error}
                                                </p>
                                            )}
                                        </div>
                                    ) : (
                                        !timyarLoading && (
                                            <p className="text-[11px] text-muted-foreground">
                                                هنوز سابقه‌ای از ارسال این
                                                درخواست به API تیمیار ثبت نشده
                                                است.
                                            </p>
                                        )
                                    )}

                                    {timyarFeedback && (
                                        <p
                                            role="alert"
                                            className={`rounded-lg border px-3 py-2 text-[11px] ${
                                                timyarFeedback.type ===
                                                "success"
                                                    ? "border-success/30 bg-success/10 text-success"
                                                    : timyarFeedback.type ===
                                                        "warning"
                                                      ? "border-warning/30 bg-warning/10 text-warning-foreground"
                                                      : "border-destructive/30 bg-destructive/10 text-destructive"
                                            }`}
                                        >
                                            {timyarFeedback.text}
                                        </p>
                                    )}

                                    {timyarInfo?.payload && (
                                        <div className="flex flex-col gap-2">
                                            <div className="flex flex-wrap items-center justify-between gap-2">
                                                <Button
                                                    type="button"
                                                    variant="ghost"
                                                    size="xs"
                                                    onClick={() =>
                                                        setShowTimyarJson(
                                                            (prev) => !prev,
                                                        )
                                                    }
                                                    className="gap-1.5 px-1.5 text-[11px] text-muted-foreground hover:text-foreground"
                                                >
                                                    <Code2 size={13} />
                                                    <span>
                                                        {showTimyarJson
                                                            ? "مخفی کردن JSON ارسالی"
                                                            : "مشاهده JSON ارسالی"}
                                                    </span>
                                                </Button>

                                                <Button
                                                    type="button"
                                                    variant="ghost"
                                                    size="xs"
                                                    onClick={
                                                        handleCopyTimyarJson
                                                    }
                                                    className="gap-1.5 px-1.5 text-[11px] text-muted-foreground hover:text-primary"
                                                >
                                                    {copiedJson ? (
                                                        <Check
                                                            size={13}
                                                            className="text-primary"
                                                        />
                                                    ) : (
                                                        <Clipboard size={13} />
                                                    )}
                                                    <span>
                                                        {copiedJson
                                                            ? "کپی شد"
                                                            : "کپی JSON"}
                                                    </span>
                                                </Button>
                                            </div>

                                            {showTimyarJson && (
                                                <pre
                                                    dir="ltr"
                                                    className="max-h-60 overflow-auto rounded-lg bg-muted/60 p-3 text-left font-mono text-[10px] leading-5 text-foreground ring-1 ring-border/70"
                                                >
                                                    {JSON.stringify(
                                                        timyarInfo.payload,
                                                        null,
                                                        2,
                                                    )}
                                                </pre>
                                            )}
                                        </div>
                                    )}
                                </CardContent>
                            </Card>

                            {/* History */}
                            {request.history.length > 0 && (
                                <>
                                    <Separator />
                                    <div className="flex flex-col gap-2">
                                        <p className="flex items-center gap-1.5 text-xs font-bold">
                                            <History
                                                size={14}
                                                className="text-primary"
                                            />
                                            تاریخچه تغییرات
                                        </p>
                                        <div className="flex flex-col gap-1.5">
                                            {request.history.map((entry) => (
                                                <div
                                                    key={entry.id}
                                                    className="flex items-center justify-between gap-2 rounded-lg bg-muted/40 px-3 py-2 text-[11px]"
                                                >
                                                    <span className="text-foreground">
                                                        {entry.description}
                                                    </span>
                                                    <span className="shrink-0 text-[10px] text-muted-foreground">
                                                        {formatPersianDateTime(
                                                            entry.created_at,
                                                        )}
                                                    </span>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                </>
                            )}
                        </div>

                        <DialogFooter>
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => onOpenChange(false)}
                            >
                                بستن
                            </Button>
                        </DialogFooter>
                    </>
                )}
            </DialogContent>
        </Dialog>
    );
}

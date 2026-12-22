"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
    ArrowUpLeft,
    ChevronDown,
    Eye,
    FileSpreadsheet,
    Filter,
    Loader2,
    MoreHorizontal,
    Package,
    Pencil,
    Trash2,
    X,
} from "lucide-react";
import { useEffect, useState } from "react";

import type { gift_requests_status } from "@/../generated/prisma/client";
import { AdminSearchBox } from "@/components/admin/admin-search-box";
import { RequestDetailsDialog } from "@/components/admin/request-details-dialog";
import { RequestEditDialog } from "@/components/admin/request-edit-dialog";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import {
    Card,
    CardAction,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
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
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import {
    ALL_GIFT_STATUSES,
    formatPersianDate,
    formatPersianNumber,
    GIFT_STATUS_META,
} from "@/features/admin/constants";
import {
    actorCanEditAttribute,
    actorCanReadAttribute,
    actorHasPermission,
    type AdminGiftRequestRow,
    type BoxSizeOption,
} from "@/features/admin/request-types";
import type { AuthActor } from "@/features/auth/types";

function buildRequestsFilterUrl({
    q,
    status,
    box,
}: {
    q?: string;
    status?: string | null;
    box?: string | null;
}) {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (status) params.set("status", status);
    if (box) params.set("box", box);
    const qs = params.toString();
    return qs ? `/admin/requests?${qs}` : "/admin/requests";
}

export function RequestsTable({
    initialRequests,
    actor,
    boxSizes,
    initialQuery = "",
    activeStatus = null,
    activeBoxCode = null,
    compact = false,
}: {
    initialRequests: AdminGiftRequestRow[];
    actor: AuthActor;
    boxSizes: BoxSizeOption[];
    initialQuery?: string;
    activeStatus?: gift_requests_status | null;
    activeBoxCode?: string | null;
    compact?: boolean;
}) {
    const router = useRouter();
    const [rows, setRows] = useState<AdminGiftRequestRow[]>(initialRequests);
    const [updatingStatusId, setUpdatingStatusId] = useState<number | null>(
        null,
    );
    const [actionError, setActionError] = useState<string | null>(null);

    const [detailRequest, setDetailRequest] =
        useState<AdminGiftRequestRow | null>(null);
    const [editRequest, setEditRequest] = useState<AdminGiftRequestRow | null>(
        null,
    );
    const [deleteRequest, setDeleteRequest] =
        useState<AdminGiftRequestRow | null>(null);
    const [deleting, setDeleting] = useState(false);
    const [exporting, setExporting] = useState(false);

    useEffect(() => {
        setRows(initialRequests);
    }, [initialRequests]);

    const canSearch = actorHasPermission(actor, "search:use");
    const canUpdate = actorHasPermission(actor, "gift_requests:update");
    const canDelete = actorHasPermission(actor, "gift_requests:delete");
    const canReadContactName = actorCanReadAttribute(
        actor,
        "gift_requests",
        "contact_name",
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
    const canReadStatus = actorCanReadAttribute(actor, "gift_requests", "status");
    const canEditStatus =
        canUpdate &&
        canReadStatus &&
        actorCanEditAttribute(actor, "gift_requests", "status");

    async function handleQuickStatusChange(
        requestId: number,
        nextStatus: gift_requests_status,
    ) {
        setActionError(null);
        setUpdatingStatusId(requestId);
        const previousRows = rows;

        setRows((current) =>
            current.map((row) =>
                row.id === requestId ? { ...row, status: nextStatus } : row,
            ),
        );

        try {
            const response = await fetch(`/api/admin/requests/${requestId}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ status: nextStatus }),
            });

            if (!response.ok) {
                const body = (await response.json().catch(() => null)) as {
                    error?: string;
                } | null;
                setRows(previousRows);
                setActionError(body?.error ?? "تغییر وضعیت انجام نشد.");
                return;
            }

            router.refresh();
        } catch {
            setRows(previousRows);
            setActionError("خطا در ارتباط با سرور.");
        } finally {
            setUpdatingStatusId(null);
        }
    }

    async function handleConfirmDelete() {
        if (!deleteRequest) return;
        setDeleting(true);
        setActionError(null);

        try {
            const response = await fetch(
                `/api/admin/requests/${deleteRequest.id}`,
                {
                    method: "DELETE",
                },
            );

            if (!response.ok) {
                const body = (await response.json().catch(() => null)) as {
                    error?: string;
                } | null;
                setActionError(body?.error ?? "حذف درخواست انجام نشد.");
                return;
            }

            setRows((current) =>
                current.filter((item) => item.id !== deleteRequest.id),
            );
            setDeleteRequest(null);
            router.refresh();
        } catch {
            setActionError("خطا در ارتباط با سرور.");
        } finally {
            setDeleting(false);
        }
    }

    async function handleExportExcel() {
        setActionError(null);
        setExporting(true);

        try {
            const params = new URLSearchParams();
            if (initialQuery) params.set("q", initialQuery);
            if (activeStatus) params.set("status", activeStatus);
            if (activeBoxCode) params.set("box", activeBoxCode);
            const qs = params.toString();

            const response = await fetch(
                qs
                    ? `/api/admin/requests/export?${qs}`
                    : "/api/admin/requests/export",
            );

            if (!response.ok) {
                const body = (await response.json().catch(() => null)) as {
                    error?: string;
                } | null;
                setActionError(
                    body?.error ?? "تهیه خروجی اکسل درخواست‌ها انجام نشد.",
                );
                return;
            }

            const blob = await response.blob();
            const url = URL.createObjectURL(blob);
            const anchor = document.createElement("a");
            const dateStamp = new Date().toISOString().slice(0, 10);
            anchor.href = url;
            anchor.download = `tsco-gift-requests-${dateStamp}.xlsx`;
            document.body.appendChild(anchor);
            anchor.click();
            anchor.remove();
            URL.revokeObjectURL(url);
            toast.success("فایل اکسل درخواست‌ها دانلود شد.");
        } catch {
            setActionError("خطا در دانلود فایل اکسل.");
            toast.error("خطا در دانلود فایل اکسل.");
        } finally {
            setExporting(false);
        }
    }

    const activeBoxLabel =
        boxSizes.find((b) => b.code === activeBoxCode)?.name ?? activeBoxCode;

    return (
        <div className="flex flex-col gap-4">
            {/* Search & Dropdown Filters (Full Requests Page Mode) */}
            {!compact && (
                <Card size="sm" className="overflow-visible py-4">
                    <CardContent className="flex flex-col gap-3 px-4 sm:flex-row sm:items-center sm:justify-between">
                        {canSearch ? (
                            <AdminSearchBox
                                actor={actor}
                                initialQuery={initialQuery}
                                dropdownPlacement="inline"
                                className="w-full sm:max-w-md"
                                placeholder="جستجو در درخواست‌ها (کد پیگیری، نام درخواست‌کننده، شرکت)..."
                            />
                        ) : (
                            <div />
                        )}

                        <div className="flex flex-wrap items-center gap-2">
                            {/* Status Filter Dropdown */}
                            <DropdownMenu>
                                <DropdownMenuTrigger
                                    render={
                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            className="h-9 gap-1.5 text-xs"
                                        />
                                    }
                                >
                                    <Filter size={13} />
                                    <span>
                                        وضعیت:{" "}
                                        {activeStatus
                                            ? GIFT_STATUS_META[activeStatus]
                                                  .label
                                            : "همه"}
                                    </span>
                                    <ChevronDown size={13} />
                                </DropdownMenuTrigger>
                                <DropdownMenuContent
                                    align="end"
                                    className="w-48"
                                >
                                    <DropdownMenuItem
                                        onClick={() =>
                                            router.push(
                                                buildRequestsFilterUrl({
                                                    q: initialQuery,
                                                    status: null,
                                                    box: activeBoxCode,
                                                }),
                                            )
                                        }
                                    >
                                        همه وضعیت‌ها
                                    </DropdownMenuItem>
                                    <DropdownMenuSeparator />
                                    {ALL_GIFT_STATUSES.map((status) => (
                                        <DropdownMenuItem
                                            key={status}
                                            onClick={() =>
                                                router.push(
                                                    buildRequestsFilterUrl({
                                                        q: initialQuery,
                                                        status,
                                                        box: activeBoxCode,
                                                    }),
                                                )
                                            }
                                        >
                                            <span
                                                className="size-2 rounded-full"
                                                style={{
                                                    backgroundColor:
                                                        GIFT_STATUS_META[status]
                                                            .chartColor,
                                                }}
                                            />
                                            <span>
                                                {GIFT_STATUS_META[status].label}
                                            </span>
                                        </DropdownMenuItem>
                                    ))}
                                </DropdownMenuContent>
                            </DropdownMenu>

                            {/* Box Size Filter Dropdown */}
                            <DropdownMenu>
                                <DropdownMenuTrigger
                                    render={
                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            className="h-9 gap-1.5 text-xs"
                                        />
                                    }
                                >
                                    <Package size={13} />
                                    <span>
                                        جعبه:{" "}
                                        {activeBoxCode
                                            ? `${activeBoxLabel} (${activeBoxCode})`
                                            : "همه"}
                                    </span>
                                    <ChevronDown size={13} />
                                </DropdownMenuTrigger>
                                <DropdownMenuContent
                                    align="end"
                                    className="w-44"
                                >
                                    <DropdownMenuItem
                                        onClick={() =>
                                            router.push(
                                                buildRequestsFilterUrl({
                                                    q: initialQuery,
                                                    status: activeStatus,
                                                    box: null,
                                                }),
                                            )
                                        }
                                    >
                                        همه جعبه‌ها
                                    </DropdownMenuItem>
                                    <DropdownMenuSeparator />
                                    {boxSizes.map((box) => (
                                        <DropdownMenuItem
                                            key={box.id}
                                            onClick={() =>
                                                router.push(
                                                    buildRequestsFilterUrl({
                                                        q: initialQuery,
                                                        status: activeStatus,
                                                        box: box.code,
                                                    }),
                                                )
                                            }
                                        >
                                            {box.name} ({box.code})
                                        </DropdownMenuItem>
                                    ))}
                                </DropdownMenuContent>
                            </DropdownMenu>

                            {(initialQuery || activeStatus || activeBoxCode) && (
                                <Link
                                    href="/admin/requests"
                                    className={buttonVariants({
                                        variant: "ghost",
                                        size: "sm",
                                        className:
                                            "h-9 gap-1.5 text-xs text-destructive",
                                    })}
                                >
                                    <X size={14} />
                                    پاک کردن فیلترها
                                </Link>
                            )}

                            <Button
                                type="button"
                                variant="default"
                                size="sm"
                                onClick={handleExportExcel}
                                disabled={exporting || rows.length === 0}
                                className="h-9 gap-1.5 text-xs"
                            >
                                {exporting ? (
                                    <Loader2
                                        size={14}
                                        className="animate-spin"
                                    />
                                ) : (
                                    <FileSpreadsheet size={14} />
                                )}
                                <span>
                                    {exporting
                                        ? "در حال آماده‌سازی..."
                                        : "خروجی اکسل"}
                                </span>
                            </Button>
                        </div>
                    </CardContent>
                </Card>
            )}

            {actionError && (
                <p
                    role="alert"
                    className="rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-2.5 text-xs text-destructive"
                >
                    {actionError}
                </p>
            )}

            {/* Data Table */}
            <Card className={compact ? "py-5" : "py-2"}>
                {compact && (
                    <CardHeader className="px-5 pb-2">
                        <CardTitle className="text-base font-bold">
                            جدول خلاصه درخواست‌های هدیه
                        </CardTitle>
                        <CardDescription className="text-xs">
                            مدیریت سریع آخرین درخواست‌های ثبت‌شده
                        </CardDescription>
                        <CardAction>
                            <Link
                                href="/admin/requests"
                                className={buttonVariants({
                                    variant: "outline",
                                    size: "xs",
                                    className:
                                        "gap-1 text-[11px] font-semibold",
                                })}
                            >
                                مشاهده همه
                                <ArrowUpLeft size={13} />
                            </Link>
                        </CardAction>
                    </CardHeader>
                )}

                <CardContent className={compact ? "px-3 sm:px-5" : "px-2 sm:px-4"}>
                    {/* Mobile Card List */}
                    <div className="flex flex-col gap-2.5 md:hidden">
                        {rows.length > 0 ? (
                            rows.map((row) => {
                                const statusMeta = GIFT_STATUS_META[row.status];
                                const totalQty = row.items.reduce(
                                    (sum, item) => sum + item.quantity,
                                    0,
                                );

                                return (
                                    <div
                                        key={`m-${row.id}`}
                                        className="flex flex-col gap-2.5 rounded-xl border border-border bg-card p-3"
                                    >
                                        <div className="flex items-center justify-between gap-2">
                                            <span
                                                dir="ltr"
                                                className="font-mono text-xs font-bold text-primary"
                                            >
                                                {row.tracking_code}
                                            </span>
                                            {!canReadStatus ? (
                                                <span className="text-[11px] text-muted-foreground">
                                                    محدودشده
                                                </span>
                                            ) : (
                                                <Badge
                                                    variant="outline"
                                                    className={`text-[11px] ${statusMeta.badgeClass}`}
                                                >
                                                    {statusMeta.label}
                                                </Badge>
                                            )}
                                        </div>

                                        <div className="flex flex-col gap-0.5 text-xs">
                                            <span className="font-semibold text-foreground">
                                                {canReadContactName
                                                    ? row.contact_name
                                                    : "محدودشده"}
                                            </span>
                                            <span className="truncate text-[11px] text-muted-foreground">
                                                {canReadCompany
                                                    ? row.company_name_snapshot
                                                    : "محدودشده"}
                                            </span>
                                        </div>

                                        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-2 text-[11px] text-muted-foreground">
                                            <span>
                                                {canReadBoxSize
                                                    ? `جعبه ${row.box_sizes.code} (${formatPersianNumber(totalQty)} محصول)`
                                                    : "محدودشده"}
                                            </span>
                                            <span>
                                                {formatPersianDate(
                                                    row.submitted_at,
                                                )}
                                            </span>
                                        </div>

                                        <div className="flex items-center justify-end gap-2">
                                            <Button
                                                type="button"
                                                variant="outline"
                                                size="sm"
                                                onClick={() =>
                                                    setDetailRequest(row)
                                                }
                                                className="h-9 flex-1 gap-1.5 text-xs"
                                            >
                                                <Eye size={14} />
                                                جزئیات درخواست
                                            </Button>
                                        </div>
                                    </div>
                                );
                            })
                        ) : (
                            <p className="py-8 text-center text-xs text-muted-foreground">
                                درخواستی با این مشخصات پیدا نشد.
                            </p>
                        )}
                    </div>

                    {/* Desktop Table */}
                    <div className="hidden md:block">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>کد پیگیری</TableHead>
                                <TableHead>درخواست‌کننده</TableHead>
                                <TableHead>شرکت</TableHead>
                                <TableHead>جعبه / اقلام</TableHead>
                                <TableHead>وضعیت</TableHead>
                                <TableHead>تاریخ ثبت</TableHead>
                                <TableHead className="text-left">
                                    عملیات
                                </TableHead>
                            </TableRow>
                        </TableHeader>

                        <TableBody>
                            {rows.length > 0 ? (
                                rows.map((row) => {
                                    const statusMeta =
                                        GIFT_STATUS_META[row.status];
                                    const totalQty = row.items.reduce(
                                        (sum, item) => sum + item.quantity,
                                        0,
                                    );

                                    return (
                                        <TableRow key={row.id}>
                                            <TableCell>
                                                <span
                                                    dir="ltr"
                                                    className="font-mono text-xs font-bold text-primary"
                                                >
                                                    {row.tracking_code}
                                                </span>
                                            </TableCell>

                                            <TableCell>
                                                <div className="flex flex-col">
                                                    <span
                                                        className={
                                                            canReadContactName
                                                                ? "font-semibold text-foreground"
                                                                : "text-[11px] text-muted-foreground"
                                                        }
                                                    >
                                                        {canReadContactName
                                                            ? row.contact_name
                                                            : "محدودشده"}
                                                    </span>
                                                    <span
                                                        dir="ltr"
                                                        className="text-right font-mono text-[10px] text-muted-foreground"
                                                    >
                                                        {canReadPhone
                                                            ? row.contact_phone
                                                            : "محدودشده"}
                                                    </span>
                                                </div>
                                            </TableCell>

                                            <TableCell
                                                className={`max-w-44 truncate ${!canReadCompany ? "text-[11px] text-muted-foreground" : ""}`}
                                            >
                                                {canReadCompany
                                                    ? row.company_name_snapshot
                                                    : "محدودشده"}
                                            </TableCell>

                                            <TableCell>
                                                {canReadBoxSize ? (
                                                    <div className="flex items-center gap-1.5">
                                                        <Badge
                                                            variant="ghost"
                                                            className="text-[11px]"
                                                        >
                                                            {row.box_sizes.code}
                                                        </Badge>
                                                        <span className="text-[11px] text-muted-foreground">
                                                            (
                                                            {formatPersianNumber(
                                                                totalQty,
                                                            )}{" "}
                                                            عدد)
                                                        </span>
                                                    </div>
                                                ) : (
                                                    <span className="text-[11px] text-muted-foreground">
                                                        محدودشده
                                                    </span>
                                                )}
                                            </TableCell>

                                            {/* Quick inline status dropdown */}
                                            <TableCell>
                                                {!canReadStatus ? (
                                                    <span className="text-[11px] text-muted-foreground">
                                                        محدودشده
                                                    </span>
                                                ) : canEditStatus ? (
                                                    <DropdownMenu>
                                                        <DropdownMenuTrigger
                                                            render={
                                                                <Button
                                                                    type="button"
                                                                    variant="outline"
                                                                    size="xs"
                                                                    disabled={
                                                                        updatingStatusId ===
                                                                        row.id
                                                                    }
                                                                    className={`h-6 gap-1 rounded-full px-2 text-[10px] font-semibold ${statusMeta.badgeClass}`}
                                                                />
                                                            }
                                                        >
                                                            <span>
                                                                {
                                                                    statusMeta.label
                                                                }
                                                            </span>
                                                            <ChevronDown
                                                                size={11}
                                                            />
                                                        </DropdownMenuTrigger>

                                                        <DropdownMenuContent
                                                            align="start"
                                                            className="w-44"
                                                        >
                                                            {ALL_GIFT_STATUSES.map(
                                                                (status) => (
                                                                    <DropdownMenuItem
                                                                        key={
                                                                            status
                                                                        }
                                                                        disabled={
                                                                            status ===
                                                                            row.status
                                                                        }
                                                                        onClick={() =>
                                                                            handleQuickStatusChange(
                                                                                row.id,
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
                                                                                    ]
                                                                                        .chartColor,
                                                                            }}
                                                                        />
                                                                        <span>
                                                                            {
                                                                                GIFT_STATUS_META[
                                                                                    status
                                                                                ]
                                                                                    .label
                                                                            }
                                                                        </span>
                                                                    </DropdownMenuItem>
                                                                ),
                                                            )}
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
                                            </TableCell>

                                            <TableCell className="text-[11px] text-muted-foreground">
                                                {formatPersianDate(
                                                    row.submitted_at,
                                                )}
                                            </TableCell>

                                            <TableCell className="text-left">
                                                <div className="flex items-center justify-end gap-1">
                                                    <Button
                                                        type="button"
                                                        variant="outline"
                                                        size="xs"
                                                        onClick={() =>
                                                            setDetailRequest(
                                                                row,
                                                            )
                                                        }
                                                        className="gap-1 text-[11px]"
                                                    >
                                                        <Eye size={13} />
                                                        جزئیات
                                                    </Button>

                                                    <DropdownMenu>
                                                        <DropdownMenuTrigger
                                                            render={
                                                                <Button
                                                                    type="button"
                                                                    variant="ghost"
                                                                    size="icon-xs"
                                                                    aria-label="عملیات بیشتر"
                                                                />
                                                            }
                                                        >
                                                            <MoreHorizontal
                                                                size={15}
                                                            />
                                                        </DropdownMenuTrigger>

                                                        <DropdownMenuContent align="end">
                                                            <DropdownMenuItem
                                                                onClick={() =>
                                                                    setDetailRequest(
                                                                        row,
                                                                    )
                                                                }
                                                            >
                                                                <Eye />
                                                                <span>
                                                                    مشاهده
                                                                    جزئیات
                                                                </span>
                                                            </DropdownMenuItem>

                                                            {canUpdate && (
                                                                <DropdownMenuItem
                                                                    onClick={() =>
                                                                        setEditRequest(
                                                                            row,
                                                                        )
                                                                    }
                                                                >
                                                                    <Pencil />
                                                                    <span>
                                                                        ویرایش
                                                                        درخواست
                                                                    </span>
                                                                </DropdownMenuItem>
                                                            )}

                                                            {canDelete && (
                                                                <>
                                                                    <DropdownMenuSeparator />
                                                                    <DropdownMenuItem
                                                                        variant="destructive"
                                                                        onClick={() =>
                                                                            setDeleteRequest(
                                                                                row,
                                                                            )
                                                                        }
                                                                    >
                                                                        <Trash2 />
                                                                        <span>
                                                                            حذف
                                                                            درخواست
                                                                        </span>
                                                                    </DropdownMenuItem>
                                                                </>
                                                            )}
                                                        </DropdownMenuContent>
                                                    </DropdownMenu>
                                                </div>
                                            </TableCell>
                                        </TableRow>
                                    );
                                })
                            ) : (
                                <TableRow>
                                    <TableCell
                                        colSpan={7}
                                        className="py-12 text-center text-xs text-muted-foreground"
                                    >
                                        هیچ درخواستی مطابق با فیلترهای
                                        انتخاب‌شده پیدا نشد.
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                    </div>
                </CardContent>
            </Card>

            <RequestDetailsDialog
                request={detailRequest}
                actor={actor}
                open={Boolean(detailRequest)}
                onOpenChange={(open) => {
                    if (!open) setDetailRequest(null);
                }}
                onStatusChanged={(requestId, nextStatus) => {
                    setRows((current) =>
                        current.map((row) =>
                            row.id === requestId
                                ? { ...row, status: nextStatus }
                                : row,
                        ),
                    );
                    setDetailRequest((prev) =>
                        prev && prev.id === requestId
                            ? { ...prev, status: nextStatus }
                            : prev,
                    );
                }}
            />

            <RequestEditDialog
                request={editRequest}
                actor={actor}
                boxSizes={boxSizes}
                open={Boolean(editRequest)}
                onOpenChange={(open) => {
                    if (!open) setEditRequest(null);
                }}
                onSaved={() => router.refresh()}
            />

            <Dialog
                open={Boolean(deleteRequest)}
                onOpenChange={(open) => {
                    if (!open) setDeleteRequest(null);
                }}
            >
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle className="text-base font-bold text-destructive">
                            تایید حذف درخواست
                        </DialogTitle>
                        <DialogDescription className="text-xs">
                            آیا از حذف درخواست{" "}
                            <span
                                dir="ltr"
                                className="font-mono font-bold text-foreground"
                            >
                                {deleteRequest?.tracking_code}
                            </span>{" "}
                            اطمینان دارید؟ این عملیات غیرقابل بازگشت است.
                        </DialogDescription>
                    </DialogHeader>

                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => setDeleteRequest(null)}
                        >
                            انصراف
                        </Button>
                        <Button
                            type="button"
                            variant="destructive"
                            disabled={deleting}
                            onClick={handleConfirmDelete}
                        >
                            {deleting ? "در حال حذف..." : "بله، حذف شود"}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}

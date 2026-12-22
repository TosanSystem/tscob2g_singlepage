"use client";

import {
    Activity,
    AlertTriangle,
    ChevronDown,
    ChevronLeft,
    ChevronRight,
    Clock,
    Download,
    Eye,
    Filter,
    RefreshCw,
    Search,
    ShieldAlert,
    Users,
    X,
} from "lucide-react";
import { useMemo, useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
import { Input } from "@/components/ui/input";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import {
    formatPersianDateTime,
    formatPersianNumber,
} from "@/features/admin/constants";
import {
    AUDIT_ACTION_LABELS,
    AUDIT_RESOURCE_LABELS,
    AUDIT_SEVERITIES,
    AUDIT_SEVERITY_META,
    type AdminAuditLogRow,
    type AuditSeverity,
    type SecurityStats,
} from "@/features/admin/security-types";

const PAGE_SIZE = 15;

function escapeCsvCell(value: string): string {
    const neutralized = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
    return `"${neutralized.replaceAll('"', '""')}"`;
}

export function SecurityReport({
    initialLogs,
    initialStats,
}: {
    initialLogs: AdminAuditLogRow[];
    initialStats: SecurityStats;
}) {
    const [logs, setLogs] = useState<AdminAuditLogRow[]>(initialLogs);
    const [stats, setStats] = useState<SecurityStats>(initialStats);
    const [searchQuery, setSearchQuery] = useState("");
    const [severityFilter, setSeverityFilter] = useState<AuditSeverity | null>(
        null,
    );
    const [resourceFilter, setResourceFilter] = useState<string | null>(null);
    const [currentPage, setCurrentPage] = useState(1);
    const [refreshing, setRefreshing] = useState(false);
    const [refreshError, setRefreshError] = useState<string | null>(null);
    const [selectedLog, setSelectedLog] = useState<AdminAuditLogRow | null>(
        null,
    );

    const filteredLogs = useMemo(() => {
        const needle = searchQuery.trim().toLowerCase();
        return logs.filter((row) => {
            if (severityFilter && row.severity !== severityFilter) {
                return false;
            }
            if (resourceFilter && row.resource !== resourceFilter) {
                return false;
            }
            if (!needle) return true;
            return (
                row.actor_username.toLowerCase().includes(needle) ||
                (row.actor_name ?? "").toLowerCase().includes(needle) ||
                row.actor_role.toLowerCase().includes(needle) ||
                row.summary.toLowerCase().includes(needle) ||
                row.action.toLowerCase().includes(needle) ||
                (row.resource_id ?? "").toLowerCase().includes(needle) ||
                (row.ip_address ?? "").toLowerCase().includes(needle)
            );
        });
    }, [logs, searchQuery, severityFilter, resourceFilter]);

    const totalPages = Math.max(1, Math.ceil(filteredLogs.length / PAGE_SIZE));
    const safePage = Math.min(currentPage, totalPages);
    const pageStart = (safePage - 1) * PAGE_SIZE;
    const paginatedLogs = filteredLogs.slice(pageStart, pageStart + PAGE_SIZE);

    async function handleRefresh() {
        setRefreshing(true);
        setRefreshError(null);
        try {
            const response = await fetch(
                "/api/admin/security?page=1&pageSize=100",
            );
            const data = (await response.json().catch(() => null)) as {
                logs?: AdminAuditLogRow[];
                stats?: SecurityStats;
                error?: string;
            } | null;

            if (!response.ok || !data?.logs || !data?.stats) {
                setRefreshError(data?.error ?? "بروزرسانی گزارش انجام نشد.");
                return;
            }

            setLogs(data.logs);
            setStats(data.stats);
            setCurrentPage(1);
        } catch {
            setRefreshError("خطا در ارتباط با سرور.");
        } finally {
            setRefreshing(false);
        }
    }

    function handleExportCsv() {
        const headers = [
            "شناسه",
            "زمان",
            "نام و نام خانوادگی",
            "نام کاربری",
            "نقش",
            "عملیات",
            "بخش",
            "شناسه منبع",
            "شرح",
            "سطح اهمیت",
            "آدرس IP",
        ];

        const lines = [
            headers.map(escapeCsvCell).join(","),
            ...filteredLogs.map((row) =>
                [
                    String(row.id),
                    formatPersianDateTime(row.created_at),
                    row.actor_name ?? "",
                    row.actor_username,
                    row.actor_role,
                    AUDIT_ACTION_LABELS[row.action] ?? row.action,
                    AUDIT_RESOURCE_LABELS[row.resource] ?? row.resource,
                    row.resource_id ?? "",
                    row.summary,
                    AUDIT_SEVERITY_META[row.severity].label,
                    row.ip_address ?? "",
                ]
                    .map(escapeCsvCell)
                    .join(","),
            ),
        ];

        const blob = new Blob(["\uFEFF" + lines.join("\n")], {
            type: "text/csv;charset=utf-8;",
        });
        const url = URL.createObjectURL(blob);
        const anchor = document.createElement("a");
        anchor.href = url;
        anchor.download = `tsco-security-report-${new Date().toISOString().slice(0, 10)}.csv`;
        anchor.click();
        URL.revokeObjectURL(url);
    }

    const availableResources = useMemo(() => {
        const keys = new Set(Object.keys(AUDIT_RESOURCE_LABELS));
        for (const log of logs) {
            keys.add(log.resource);
        }
        return Array.from(keys);
    }, [logs]);

    return (
        <div className="flex flex-col gap-5">
            {/* Header */}
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h1 className="flex items-center gap-2 text-xl font-bold text-foreground">
                        <ShieldAlert size={22} className="text-primary" />
                        گزارش امنیت و فعالیت کاربران
                    </h1>
                    <p className="mt-1 text-xs text-muted-foreground">
                        ممیزی کامل ورودها، تغییرات قیمت‌ها، درخواست‌ها،
                        کاربران و تنظیمات سیستم
                    </p>
                </div>

                <div className="flex items-center gap-2">
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={refreshing}
                        onClick={handleRefresh}
                        className="gap-1.5 text-xs"
                    >
                        <RefreshCw
                            size={14}
                            className={refreshing ? "animate-spin" : ""}
                        />
                        بروزرسانی
                    </Button>

                    <Button
                        type="button"
                        size="sm"
                        disabled={filteredLogs.length === 0}
                        onClick={handleExportCsv}
                        className="gap-1.5 text-xs font-bold"
                    >
                        <Download size={14} />
                        خروجی اکسل (CSV)
                    </Button>
                </div>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <Card className="py-4">
                    <CardContent className="flex items-center justify-between gap-3 px-4">
                        <div>
                            <p className="text-xs text-muted-foreground">
                                کل رویدادهای ثبت‌شده
                            </p>
                            <p className="mt-1 text-2xl font-black text-foreground tabular-nums">
                                {formatPersianNumber(stats.totalLogs)}
                            </p>
                        </div>
                        <span className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                            <Activity size={20} />
                        </span>
                    </CardContent>
                </Card>

                <Card className="py-4">
                    <CardContent className="flex items-center justify-between gap-3 px-4">
                        <div>
                            <p className="text-xs text-muted-foreground">
                                فعالیت‌های ۲۴ ساعت اخیر
                            </p>
                            <p className="mt-1 text-2xl font-black text-foreground tabular-nums">
                                {formatPersianNumber(stats.last24hCount)}
                            </p>
                        </div>
                        <span className="flex size-10 items-center justify-center rounded-xl bg-info/15 text-info">
                            <Clock size={20} />
                        </span>
                    </CardContent>
                </Card>

                <Card className="py-4">
                    <CardContent className="flex items-center justify-between gap-3 px-4">
                        <div>
                            <p className="text-xs text-muted-foreground">
                                هشدارها و رویدادهای حساس
                            </p>
                            <p className="mt-1 text-2xl font-black text-destructive tabular-nums">
                                {formatPersianNumber(
                                    stats.warningOrCriticalCount,
                                )}
                            </p>
                        </div>
                        <span className="flex size-10 items-center justify-center rounded-xl bg-destructive/10 text-destructive">
                            <AlertTriangle size={20} />
                        </span>
                    </CardContent>
                </Card>

                <Card className="py-4">
                    <CardContent className="flex items-center justify-between gap-3 px-4">
                        <div>
                            <p className="text-xs text-muted-foreground">
                                کاربران دارای فعالیت ثبت‌شده
                            </p>
                            <p className="mt-1 text-2xl font-black text-foreground tabular-nums">
                                {formatPersianNumber(stats.uniqueActorsCount)}
                            </p>
                        </div>
                        <span className="flex size-10 items-center justify-center rounded-xl bg-success/15 text-success">
                            <Users size={20} />
                        </span>
                    </CardContent>
                </Card>
            </div>

            {refreshError && (
                <p
                    role="alert"
                    className="rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-2.5 text-xs text-destructive"
                >
                    {refreshError}
                </p>
            )}

            {/* Filters */}
            <Card size="sm" className="py-4">
                <CardContent className="flex flex-col gap-3 px-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="relative w-full min-w-0 sm:max-w-sm">
                        <Search
                            size={15}
                            className="pointer-events-none absolute right-3 top-2.5 text-muted-foreground"
                        />
                        <Input
                            value={searchQuery}
                            onChange={(e) => {
                                setSearchQuery(e.target.value);
                                setCurrentPage(1);
                            }}
                            placeholder="جستجوی کاربر، شرح رویداد، عملیات یا IP..."
                            className="h-9 bg-muted/50 pr-9 pl-8 text-xs shadow-none"
                        />
                        {searchQuery && (
                            <Button
                                type="button"
                                variant="ghost"
                                size="icon-xs"
                                aria-label="پاک کردن جستجو"
                                onClick={() => {
                                    setSearchQuery("");
                                    setCurrentPage(1);
                                }}
                                className="absolute left-1.5 top-1.5 text-muted-foreground"
                            >
                                <X />
                            </Button>
                        )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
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
                                    سطح:{" "}
                                    {severityFilter
                                        ? AUDIT_SEVERITY_META[severityFilter]
                                              .label
                                        : "همه"}
                                </span>
                                <ChevronDown size={13} />
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-44">
                                <DropdownMenuItem
                                    onClick={() => {
                                        setSeverityFilter(null);
                                        setCurrentPage(1);
                                    }}
                                >
                                    همه سطوح
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                                {AUDIT_SEVERITIES.map((sev) => (
                                    <DropdownMenuItem
                                        key={sev}
                                        onClick={() => {
                                            setSeverityFilter(sev);
                                            setCurrentPage(1);
                                        }}
                                    >
                                        {AUDIT_SEVERITY_META[sev].label}
                                    </DropdownMenuItem>
                                ))}
                            </DropdownMenuContent>
                        </DropdownMenu>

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
                                <span>
                                    بخش:{" "}
                                    {resourceFilter
                                        ? (AUDIT_RESOURCE_LABELS[
                                              resourceFilter
                                          ] ?? resourceFilter)
                                        : "همه"}
                                </span>
                                <ChevronDown size={13} />
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-52">
                                <DropdownMenuItem
                                    onClick={() => {
                                        setResourceFilter(null);
                                        setCurrentPage(1);
                                    }}
                                >
                                    همه بخش‌ها
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                                {availableResources.map((resKey) => (
                                    <DropdownMenuItem
                                        key={resKey}
                                        onClick={() => {
                                            setResourceFilter(resKey);
                                            setCurrentPage(1);
                                        }}
                                    >
                                        {AUDIT_RESOURCE_LABELS[resKey] ??
                                            resKey}
                                    </DropdownMenuItem>
                                ))}
                            </DropdownMenuContent>
                        </DropdownMenu>

                        {(searchQuery || severityFilter || resourceFilter) && (
                            <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={() => {
                                    setSearchQuery("");
                                    setSeverityFilter(null);
                                    setResourceFilter(null);
                                    setCurrentPage(1);
                                }}
                                className="h-9 gap-1 text-xs text-destructive"
                            >
                                <X size={14} />
                                پاک کردن
                            </Button>
                        )}
                    </div>
                </CardContent>
            </Card>

            {/* Audit Log Table */}
            <Card className="py-3">
                <CardHeader className="px-4 pb-2">
                    <CardTitle className="text-base font-bold">
                        گزارش کامل وقایع سیستم
                    </CardTitle>
                </CardHeader>
                <CardContent className="px-2 sm:px-4">
                    {/* Mobile Card List */}
                    <div className="flex flex-col gap-2.5 md:hidden">
                        {paginatedLogs.length > 0 ? (
                            paginatedLogs.map((row) => {
                                const sevMeta =
                                    AUDIT_SEVERITY_META[row.severity];
                                return (
                                    <div
                                        key={`m-${row.id}`}
                                        className="flex flex-col gap-2 rounded-xl border border-border bg-card p-3"
                                    >
                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                            <Badge
                                                variant="outline"
                                                className={`text-[11px] ${sevMeta.badgeClass}`}
                                            >
                                                {sevMeta.label}
                                            </Badge>
                                            <span className="text-[11px] text-muted-foreground">
                                                {formatPersianDateTime(
                                                    row.created_at,
                                                )}
                                            </span>
                                        </div>

                                        <div>
                                            <p className="text-xs font-bold text-foreground">
                                                {AUDIT_ACTION_LABELS[
                                                    row.action
                                                ] ?? row.action}
                                            </p>
                                            <p className="mt-0.5 text-[11px] leading-5 text-muted-foreground">
                                                {row.summary}
                                            </p>
                                        </div>

                                        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-2 text-[11px]">
                                            <span className="text-foreground">
                                                {row.actor_name ||
                                                    `@${row.actor_username}`}{" "}
                                                <span className="text-muted-foreground">
                                                    ({row.actor_role})
                                                </span>
                                            </span>
                                            <Button
                                                type="button"
                                                variant="outline"
                                                size="xs"
                                                onClick={() =>
                                                    setSelectedLog(row)
                                                }
                                                className="h-8 gap-1 text-[11px]"
                                            >
                                                <Eye size={13} />
                                                جزئیات
                                            </Button>
                                        </div>
                                    </div>
                                );
                            })
                        ) : (
                            <p className="py-8 text-center text-xs text-muted-foreground">
                                رویدادی ثبت نشده است.
                            </p>
                        )}
                    </div>

                    {/* Desktop Table */}
                    <div className="hidden md:block">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>زمان</TableHead>
                                <TableHead>کاربر و نقش</TableHead>
                                <TableHead>عملیات و بخش</TableHead>
                                <TableHead>شرح رویداد</TableHead>
                                <TableHead>IP</TableHead>
                                <TableHead>سطح اهمیت</TableHead>
                                <TableHead className="text-left">
                                    جزئیات
                                </TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {paginatedLogs.length > 0 ? (
                                paginatedLogs.map((row) => {
                                    const sevMeta =
                                        AUDIT_SEVERITY_META[row.severity];
                                    return (
                                        <TableRow key={row.id}>
                                            <TableCell className="whitespace-nowrap text-[11px] text-muted-foreground">
                                                {formatPersianDateTime(
                                                    row.created_at,
                                                )}
                                            </TableCell>

                                            <TableCell>
                                                <div className="flex flex-col gap-0.5">
                                                    {row.actor_name && (
                                                        <span className="text-xs font-bold text-foreground">
                                                            {row.actor_name}
                                                        </span>
                                                    )}
                                                    <div className="flex flex-wrap items-center gap-1.5">
                                                        <span
                                                            dir="ltr"
                                                            className={`font-mono text-foreground ${
                                                                row.actor_name
                                                                    ? "text-[11px] text-muted-foreground"
                                                                    : "text-xs font-bold"
                                                            }`}
                                                        >
                                                            @{row.actor_username}
                                                        </span>
                                                        <Badge
                                                            variant="secondary"
                                                            className="w-fit text-[11px]"
                                                        >
                                                            {row.actor_role}
                                                        </Badge>
                                                    </div>
                                                </div>
                                            </TableCell>

                                            <TableCell>
                                                <div className="flex flex-col">
                                                    <span className="text-xs font-semibold text-foreground">
                                                        {AUDIT_ACTION_LABELS[
                                                            row.action
                                                        ] ?? row.action}
                                                    </span>
                                                    <span className="text-[11px] text-muted-foreground">
                                                        {AUDIT_RESOURCE_LABELS[
                                                            row.resource
                                                        ] ?? row.resource}
                                                    </span>
                                                </div>
                                            </TableCell>

                                            <TableCell className="max-w-72 truncate text-xs text-foreground">
                                                {row.summary}
                                            </TableCell>

                                            <TableCell>
                                                <span
                                                    dir="ltr"
                                                    className="font-mono text-[11px] text-muted-foreground"
                                                >
                                                    {row.ip_address ?? "—"}
                                                </span>
                                            </TableCell>

                                            <TableCell>
                                                <Badge
                                                    variant="outline"
                                                    className={`text-[10px] ${sevMeta.badgeClass}`}
                                                >
                                                    {sevMeta.label}
                                                </Badge>
                                            </TableCell>

                                            <TableCell className="text-left">
                                                <Button
                                                    type="button"
                                                    variant="outline"
                                                    size="xs"
                                                    onClick={() =>
                                                        setSelectedLog(row)
                                                    }
                                                    className="gap-1 text-[11px]"
                                                >
                                                    <Eye size={13} />
                                                    جزئیات
                                                </Button>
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
                                        هیچ رویدادی مطابق با فیلترهای انتخاب‌شده
                                        ثبت نشده است.
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                    </div>

                    {filteredLogs.length > 0 && (
                        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border px-2 pt-3 text-xs">
                            <p className="text-muted-foreground tabular-nums">
                                نمایش {formatPersianNumber(pageStart + 1)} تا{" "}
                                {formatPersianNumber(
                                    Math.min(
                                        pageStart + PAGE_SIZE,
                                        filteredLogs.length,
                                    ),
                                )}{" "}
                                از {formatPersianNumber(filteredLogs.length)}{" "}
                                رویداد
                            </p>

                            <div className="flex items-center gap-1">
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="xs"
                                    disabled={safePage <= 1}
                                    onClick={() =>
                                        setCurrentPage(
                                            Math.max(1, safePage - 1),
                                        )
                                    }
                                    className="gap-1"
                                >
                                    <ChevronRight size={13} />
                                    قبلی
                                </Button>

                                <span className="px-2 text-[11px] font-semibold tabular-nums">
                                    صفحه {formatPersianNumber(safePage)} از{" "}
                                    {formatPersianNumber(totalPages)}
                                </span>

                                <Button
                                    type="button"
                                    variant="outline"
                                    size="xs"
                                    disabled={safePage >= totalPages}
                                    onClick={() =>
                                        setCurrentPage(
                                            Math.min(totalPages, safePage + 1),
                                        )
                                    }
                                    className="gap-1"
                                >
                                    بعدی
                                    <ChevronLeft size={13} />
                                </Button>
                            </div>
                        </div>
                    )}
                </CardContent>
            </Card>

            {/* Full Event Details Dialog */}
            <Dialog
                open={Boolean(selectedLog)}
                onOpenChange={(open) => {
                    if (!open) setSelectedLog(null);
                }}
            >
                <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
                    {selectedLog && (
                        <>
                            <DialogHeader>
                                <div className="flex flex-wrap items-center gap-2">
                                    <DialogTitle className="text-base font-bold">
                                        جزئیات رویداد #
                                        {formatPersianNumber(selectedLog.id)}
                                    </DialogTitle>
                                    <Badge
                                        variant="outline"
                                        className={`text-[10px] ${
                                            AUDIT_SEVERITY_META[
                                                selectedLog.severity
                                            ].badgeClass
                                        }`}
                                    >
                                        {
                                            AUDIT_SEVERITY_META[
                                                selectedLog.severity
                                            ].label
                                        }
                                    </Badge>
                                </div>
                                <DialogDescription className="text-xs">
                                    ثبت‌شده در{" "}
                                    {formatPersianDateTime(
                                        selectedLog.created_at,
                                    )}
                                </DialogDescription>
                            </DialogHeader>

                            <div className="flex flex-col gap-3 text-xs">
                                <div className="rounded-lg border border-border bg-muted/30 p-3">
                                    <p className="font-bold text-foreground">
                                        شرح رویداد
                                    </p>
                                    <p className="mt-1 text-muted-foreground">
                                        {selectedLog.summary}
                                    </p>
                                </div>

                                <div className="grid gap-2 sm:grid-cols-2">
                                    <div className="rounded-lg border border-border p-3">
                                        <p className="text-[11px] text-muted-foreground">
                                            نام و نام خانوادگی
                                        </p>
                                        <p className="mt-1 font-bold text-foreground">
                                            {selectedLog.actor_name ?? "نامشخص"}
                                        </p>
                                    </div>

                                    <div className="rounded-lg border border-border p-3">
                                        <p className="text-[11px] text-muted-foreground">
                                            نام کاربری و نقش
                                        </p>
                                        <p
                                            dir="ltr"
                                            className="mt-1 text-right font-mono font-bold text-foreground"
                                        >
                                            @{selectedLog.actor_username} (
                                            {selectedLog.actor_role})
                                        </p>
                                    </div>

                                    <div className="rounded-lg border border-border p-3">
                                        <p className="text-[11px] text-muted-foreground">
                                            عملیات و بخش
                                        </p>
                                        <p className="mt-1 font-semibold text-foreground">
                                            {AUDIT_ACTION_LABELS[
                                                selectedLog.action
                                            ] ?? selectedLog.action}{" "}
                                            —{" "}
                                            {AUDIT_RESOURCE_LABELS[
                                                selectedLog.resource
                                            ] ?? selectedLog.resource}
                                            {selectedLog.resource_id
                                                ? ` (#${selectedLog.resource_id})`
                                                : ""}
                                        </p>
                                    </div>

                                    <div className="rounded-lg border border-border p-3">
                                        <p className="text-[11px] text-muted-foreground">
                                            آدرس IP
                                        </p>
                                        <p
                                            dir="ltr"
                                            className="mt-1 text-right font-mono text-foreground"
                                        >
                                            {selectedLog.ip_address ??
                                                "نامشخص"}
                                        </p>
                                    </div>

                                    <div className="rounded-lg border border-border p-3">
                                        <p className="text-[11px] text-muted-foreground">
                                            شناسه کد عملیات
                                        </p>
                                        <p
                                            dir="ltr"
                                            className="mt-1 text-right font-mono text-foreground"
                                        >
                                            {selectedLog.action}
                                        </p>
                                    </div>
                                </div>

                                {selectedLog.user_agent && (
                                    <div className="rounded-lg border border-border p-3">
                                        <p className="text-[11px] text-muted-foreground">
                                            مرورگر / کلاینت (User-Agent)
                                        </p>
                                        <p
                                            dir="ltr"
                                            className="mt-1 break-all text-left font-mono text-[10px] text-muted-foreground"
                                        >
                                            {selectedLog.user_agent}
                                        </p>
                                    </div>
                                )}

                                {selectedLog.details && (
                                    <div className="rounded-lg border border-border bg-muted/20 p-3">
                                        <p className="font-bold text-foreground">
                                            داده‌های فنی تکمیلی (JSON)
                                        </p>
                                        <pre
                                            dir="ltr"
                                            className="mt-1.5 max-h-48 overflow-auto rounded-md bg-card p-2.5 text-left font-mono text-[11px] text-foreground"
                                        >
                                            {JSON.stringify(
                                                selectedLog.details,
                                                null,
                                                2,
                                            )}
                                        </pre>
                                    </div>
                                )}
                            </div>

                            <DialogFooter>
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => setSelectedLog(null)}
                                >
                                    بستن
                                </Button>
                            </DialogFooter>
                        </>
                    )}
                </DialogContent>
            </Dialog>
        </div>
    );
}

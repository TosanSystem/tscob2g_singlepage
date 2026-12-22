"use client";

import { ArrowUpLeft, Search, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import type { gift_requests_status } from "@/../generated/prisma/client";
import { RequestDetailsDialog } from "@/components/admin/request-details-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { GIFT_STATUS_META } from "@/features/admin/constants";
import type { AdminGiftRequestRow } from "@/features/admin/request-types";
import type { AuthActor } from "@/features/auth/types";
import type { BoxGradeCode } from "@/features/gift-configurator/pricing";

type SearchResult = {
    id: number;
    tracking_code: string;
    contact_name: string;
    company_name_snapshot: string;
    status: gift_requests_status;
    box_sizes: {
        code: string;
        name: string;
    };
};

type ApiRequestPayload = {
    id: number;
    tracking_code: string;
    company_id: number;
    box_size_id: number;
    box_grade: BoxGradeCode;
    box_price_snapshot: number;
    total_price_snapshot: number;
    company_name_snapshot: string;
    contact_name: string;
    contact_job_title: string | null;
    contact_phone: string;
    contact_email: string | null;
    customer_notes: string | null;
    visitor_requests: unknown;
    status: gift_requests_status;
    submitted_at: string | null;
    updated_at: string | null;
    confirmed_at: string | null;
    delivered_at: string | null;
    box_sizes: { id: number; code: string; name: string };
    gift_request_items: Array<{
        id: number;
        product_id: number;
        product_name_snapshot: string;
        sku_snapshot: string;
        unit_price_snapshot: number;
        quantity: number;
        products?: { image_url: string | null } | null;
    }>;
    request_history: Array<{
        id: number;
        description: string | null;
        created_at: string | null;
    }>;
};

function mapApiRequestToRow(raw: ApiRequestPayload): AdminGiftRequestRow {
    return {
        id: raw.id,
        tracking_code: raw.tracking_code,
        company_id: raw.company_id,
        box_size_id: raw.box_size_id,
        box_grade: raw.box_grade ?? "NORMAL",
        box_price_snapshot: raw.box_price_snapshot ?? 0,
        total_price_snapshot: raw.total_price_snapshot ?? 0,
        company_name_snapshot: raw.company_name_snapshot,
        contact_name: raw.contact_name,
        contact_job_title: raw.contact_job_title,
        contact_phone: raw.contact_phone,
        contact_email: raw.contact_email,
        customer_notes: raw.customer_notes,
        visitor_requests: Array.isArray(raw.visitor_requests)
            ? raw.visitor_requests.filter(
                  (entry): entry is string => typeof entry === "string",
              )
            : [],
        status: raw.status,
        submitted_at: raw.submitted_at,
        updated_at: raw.updated_at,
        confirmed_at: raw.confirmed_at,
        delivered_at: raw.delivered_at,
        box_sizes: raw.box_sizes,
        items: (raw.gift_request_items ?? []).map((item) => ({
            id: item.id,
            product_id: item.product_id,
            product_name_snapshot: item.product_name_snapshot,
            sku_snapshot: item.sku_snapshot,
            unit_price_snapshot: item.unit_price_snapshot ?? 0,
            quantity: item.quantity,
            image_url: item.products?.image_url ?? null,
        })),
        history: (raw.request_history ?? []).map((h) => ({
            id: h.id,
            description: h.description,
            created_at: h.created_at,
        })),
    };
}

export function AdminSearchBox({
    actor,
    initialQuery = "",
    className = "max-w-sm",
    dropdownPlacement = "inline",
    placeholder = "جستجوی کد پیگیری، نام درخواست‌کننده یا شرکت...",
}: {
    actor?: AuthActor;
    initialQuery?: string;
    className?: string;
    dropdownPlacement?: "header" | "inline";
    placeholder?: string;
}) {
    const router = useRouter();
    const containerRef = useRef<HTMLDivElement | null>(null);
    const [query, setQuery] = useState(initialQuery);
    const [results, setResults] = useState<SearchResult[]>([]);
    const [open, setOpen] = useState(false);
    const [loading, setLoading] = useState(false);
    const isInitialMount = useRef(true);

    const [detailOpen, setDetailOpen] = useState(false);
    const [detailLoading, setDetailLoading] = useState(false);
    const [selectedDetail, setSelectedDetail] =
        useState<AdminGiftRequestRow | null>(null);

    useEffect(() => {
        setQuery(initialQuery);
    }, [initialQuery]);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (
                containerRef.current &&
                !containerRef.current.contains(event.target as Node)
            ) {
                setOpen(false);
            }
        };

        document.addEventListener("mousedown", handleClickOutside);
        return () =>
            document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    useEffect(() => {
        if (isInitialMount.current) {
            isInitialMount.current = false;
            return;
        }

        const trimmed = query.trim();
        if (!trimmed) {
            setResults([]);
            setOpen(false);
            return;
        }

        const controller = new AbortController();
        const timer = window.setTimeout(async () => {
            setLoading(true);
            try {
                const response = await fetch(
                    `/api/admin/search?q=${encodeURIComponent(trimmed)}`,
                    { signal: controller.signal },
                );
                if (!response.ok) return;
                const data = (await response.json()) as {
                    results?: SearchResult[];
                };
                setResults(data.results ?? []);
                setOpen(true);
            } catch (error) {
                if ((error as Error).name !== "AbortError") {
                    setResults([]);
                }
            } finally {
                setLoading(false);
            }
        }, 250);

        return () => {
            controller.abort();
            window.clearTimeout(timer);
        };
    }, [query]);

    function navigateToSearch(targetQuery: string) {
        const trimmed = targetQuery.trim();
        setOpen(false);
        if (!trimmed) return;
        router.push(`/admin/requests?q=${encodeURIComponent(trimmed)}`);
    }

    async function handleOpenResultDetails(item: SearchResult) {
        setOpen(false);
        setSelectedDetail(null);
        setDetailOpen(true);
        setDetailLoading(true);

        try {
            const response = await fetch(`/api/admin/requests/${item.id}`);
            if (!response.ok) {
                setDetailOpen(false);
                navigateToSearch(item.tracking_code);
                return;
            }
            const data = (await response.json()) as {
                request?: ApiRequestPayload;
            };
            if (data.request) {
                setSelectedDetail(mapApiRequestToRow(data.request));
            }
        } catch {
            setDetailOpen(false);
            navigateToSearch(item.tracking_code);
        } finally {
            setDetailLoading(false);
        }
    }

    const dropdownClasses =
        dropdownPlacement === "header"
            ? "fixed inset-x-3 top-16 z-50 max-h-[70dvh] overflow-y-auto py-2 shadow-xl sm:absolute sm:inset-x-auto sm:top-11 sm:right-0 sm:w-full sm:min-w-[340px] sm:max-w-[calc(100vw-2rem)]"
            : "absolute top-11 right-0 left-0 z-50 max-h-80 w-full min-w-0 overflow-y-auto py-2 shadow-xl";

    return (
        <>
            <div
                ref={containerRef}
                className={`relative w-full min-w-0 ${className}`}
            >
                <form
                    onSubmit={(event) => {
                        event.preventDefault();
                        navigateToSearch(query);
                    }}
                    className="relative flex items-center"
                >
                    <Search
                        size={15}
                        className="pointer-events-none absolute right-3 text-muted-foreground"
                    />
                    <Input
                        type="search"
                        value={query}
                        onChange={(event) => setQuery(event.target.value)}
                        onFocus={() => {
                            if (query.trim() && results.length > 0)
                                setOpen(true);
                        }}
                        placeholder={placeholder}
                        aria-label="جستجوی درخواست‌ها"
                        className="h-10 bg-muted/50 pr-9 pl-8 text-base shadow-none md:h-9 md:text-xs"
                    />
                    {query && (
                        <Button
                            type="button"
                            variant="ghost"
                            size="icon-xs"
                            aria-label="پاک کردن جستجو"
                            onClick={() => {
                                setQuery("");
                                setResults([]);
                                setOpen(false);
                            }}
                            className="absolute left-1.5 text-muted-foreground"
                        >
                            <X />
                        </Button>
                    )}
                </form>

                {open && (
                    <Card
                        size="sm"
                        data-lenis-prevent=""
                        className={dropdownClasses}
                    >
                        <CardContent className="flex flex-col gap-1 px-2">
                            {loading ? (
                                <div className="flex flex-col gap-1.5 p-1">
                                    <Skeleton className="h-11 w-full rounded-lg" />
                                    <Skeleton className="h-11 w-full rounded-lg" />
                                    <Skeleton className="h-11 w-full rounded-lg" />
                                </div>
                            ) : results.length > 0 ? (
                                results.map((item) => {
                                    const statusMeta =
                                        GIFT_STATUS_META[item.status];
                                    return (
                                        <Button
                                            key={item.id}
                                            type="button"
                                            variant="ghost"
                                            onClick={() =>
                                                handleOpenResultDetails(item)
                                            }
                                            className="h-auto w-full justify-between gap-2 whitespace-normal px-2.5 py-2 text-right"
                                        >
                                            <div className="min-w-0 flex-1">
                                                <div className="flex flex-wrap items-center gap-1.5">
                                                    <span
                                                        dir="ltr"
                                                        className="font-mono text-[11px] font-bold text-primary"
                                                    >
                                                        {item.tracking_code}
                                                    </span>
                                                    <Badge
                                                        variant="outline"
                                                        className={`text-[10px] ${statusMeta.badgeClass}`}
                                                    >
                                                        {statusMeta.label}
                                                    </Badge>
                                                </div>
                                                <p className="mt-1 truncate text-[11px] text-foreground">
                                                    {item.contact_name} —{" "}
                                                    <span className="text-muted-foreground">
                                                        {
                                                            item.company_name_snapshot
                                                        }
                                                    </span>
                                                </p>
                                            </div>

                                            <ArrowUpLeft
                                                size={14}
                                                className="shrink-0 text-muted-foreground"
                                            />
                                        </Button>
                                    );
                                })
                            ) : (
                                <p className="px-2 py-3 text-center text-xs text-muted-foreground">
                                    موردی با این مشخصات پیدا نشد.
                                </p>
                            )}
                        </CardContent>
                    </Card>
                )}
            </div>

            <RequestDetailsDialog
                request={selectedDetail}
                actor={actor}
                open={detailOpen}
                loading={detailLoading}
                onOpenChange={(nextOpen) => {
                    setDetailOpen(nextOpen);
                    if (!nextOpen) setSelectedDetail(null);
                }}
                onStatusChanged={(requestId, nextStatus) => {
                    setSelectedDetail((prev) =>
                        prev && prev.id === requestId
                            ? { ...prev, status: nextStatus }
                            : prev,
                    );
                    setResults((prev) =>
                        prev.map((row) =>
                            row.id === requestId
                                ? { ...row, status: nextStatus }
                                : row,
                        ),
                    );
                }}
            />
        </>
    );
}

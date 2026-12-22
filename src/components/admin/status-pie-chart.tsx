"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";

import type { gift_requests_status } from "@/../generated/prisma/client";
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import {
    ALL_GIFT_STATUSES,
    formatPersianNumber,
    GIFT_STATUS_META,
} from "@/features/admin/constants";

export type StatusCountItem = {
    status: gift_requests_status;
    count: number;
};

const RADIUS = 54;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export function StatusPieChart({ items }: { items: StatusCountItem[] }) {
    const router = useRouter();
    const [hoveredStatus, setHoveredStatus] =
        useState<gift_requests_status | null>(null);

    const countMap = useMemo(
        () => new Map(items.map((item) => [item.status, item.count])),
        [items],
    );

    const total = useMemo(
        () => items.reduce((sum, item) => sum + item.count, 0),
        [items],
    );

    const slices = useMemo(() => {
        if (total === 0) return [];

        return ALL_GIFT_STATUSES.reduce<
            Array<{
                status: gift_requests_status;
                count: number;
                percentage: number;
                length: number;
                offset: number;
                color: string;
                label: string;
            }>
        >((acc, status) => {
            const count = countMap.get(status) ?? 0;
            if (count <= 0) return acc;

            const prevLength = acc.reduce((sum, s) => sum + s.length, 0);
            const ratio = count / total;
            const length = ratio * CIRCUMFERENCE;
            const meta = GIFT_STATUS_META[status];

            acc.push({
                status,
                count,
                percentage: Math.round(ratio * 100),
                length,
                offset: -prevLength,
                color: meta.chartColor,
                label: meta.label,
            });

            return acc;
        }, []);
    }, [countMap, total]);

    const activeSlice = slices.find((s) => s.status === hoveredStatus) ?? null;

    return (
        <Card className="py-5">
            <CardHeader className="px-5 pb-2">
                <CardTitle className="text-base font-bold">
                    وضعیت درخواست‌ها
                </CardTitle>
                <CardDescription className="text-xs">
                    برای فیلتر سریع، روی هر وضعیت کلیک کنید.
                </CardDescription>
            </CardHeader>

            <CardContent className="flex flex-col items-center gap-6 px-5 pt-2 sm:flex-row sm:justify-between">
                <div className="relative flex size-44 shrink-0 items-center justify-center">
                    <svg
                        viewBox="0 0 140 140"
                        className="size-full -rotate-90"
                        role="img"
                        aria-label="نمودار دایره‌ای وضعیت درخواست‌ها"
                    >
                        <circle
                            cx="70"
                            cy="70"
                            r={RADIUS}
                            fill="none"
                            strokeWidth="20"
                            className="stroke-muted"
                        />

                        {slices.map((slice) => {
                            const isHovered = hoveredStatus === slice.status;

                            return (
                                <circle
                                    key={slice.status}
                                    cx="70"
                                    cy="70"
                                    r={RADIUS}
                                    fill="none"
                                    stroke={slice.color}
                                    strokeWidth={isHovered ? 24 : 20}
                                    strokeDasharray={`${slice.length} ${CIRCUMFERENCE}`}
                                    strokeDashoffset={slice.offset}
                                    onMouseEnter={() =>
                                        setHoveredStatus(slice.status)
                                    }
                                    onMouseLeave={() => setHoveredStatus(null)}
                                    onClick={() =>
                                        router.push(
                                            `/admin/requests?status=${slice.status}`,
                                        )
                                    }
                                    className="cursor-pointer transition-all duration-300"
                                />
                            );
                        })}
                    </svg>

                    <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                        <span className="font-mono text-2xl font-black tabular-nums text-foreground">
                            {formatPersianNumber(
                                activeSlice ? activeSlice.count : total,
                            )}
                        </span>
                        <span className="mt-0.5 max-w-24 truncate text-[11px] font-medium text-muted-foreground">
                            {activeSlice ? activeSlice.label : "کل درخواست‌ها"}
                        </span>
                    </div>
                </div>

                <div className="flex w-full flex-1 flex-col gap-1.5">
                    {ALL_GIFT_STATUSES.map((status) => {
                        const count = countMap.get(status) ?? 0;
                        const pct =
                            total > 0 ? Math.round((count / total) * 100) : 0;
                        const meta = GIFT_STATUS_META[status];

                        return (
                            <Link
                                key={status}
                                href={`/admin/requests?status=${status}`}
                                onMouseEnter={() => setHoveredStatus(status)}
                                onMouseLeave={() => setHoveredStatus(null)}
                                className="flex items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-xs transition-colors outline-none hover:bg-muted/70 focus-visible:ring-2 focus-visible:ring-ring"
                            >
                                <div className="flex items-center gap-2">
                                    <span
                                        className="size-2.5 shrink-0 rounded-full"
                                        style={{
                                            backgroundColor: meta.chartColor,
                                        }}
                                    />
                                    <span className="font-medium text-foreground">
                                        {meta.label}
                                    </span>
                                </div>

                                <div className="flex items-center gap-2 font-mono text-[11px] tabular-nums">
                                    <span className="font-bold text-foreground">
                                        {formatPersianNumber(count)}
                                    </span>
                                    <span className="text-muted-foreground">
                                        ({formatPersianNumber(pct)}٪)
                                    </span>
                                </div>
                            </Link>
                        );
                    })}
                </div>
            </CardContent>
        </Card>
    );
}

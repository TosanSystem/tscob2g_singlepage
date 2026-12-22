"use client";

import {
    ArrowUpLeft,
    Bell,
    CheckCheck,
    Gift,
    Info,
    RefreshCw,
    ShieldAlert,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import useSWR from "swr";

import type { notifications_type } from "@/../generated/prisma/client";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
    Popover,
    PopoverContent,
    PopoverDescription,
    PopoverHeader,
    PopoverTitle,
    PopoverTrigger,
} from "@/components/ui/popover";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import {
    formatPersianDateTime,
    formatPersianNumber,
} from "@/features/admin/constants";

type NotificationItem = {
    id: number;
    type: notifications_type;
    title: string;
    description: string;
    link_url: string | null;
    is_read: boolean;
    created_at: string | null;
};

type NotificationsResponse = {
    notifications: NotificationItem[];
    unreadCount: number;
};

const fetcher = async (url: string): Promise<NotificationsResponse> => {
    const response = await fetch(url);
    if (!response.ok) throw new Error("خطا در دریافت اعلان‌ها");
    return response.json();
};

const TYPE_ICONS: Record<notifications_type, typeof Bell> = {
    NEW_REQUEST: Gift,
    STATUS_CHANGE: RefreshCw,
    SYSTEM: ShieldAlert,
    INFO: Info,
};

export function NotificationsDropdown() {
    const router = useRouter();
    const [open, setOpen] = useState(false);

    const { data, isLoading, mutate } = useSWR<NotificationsResponse>(
        "/api/admin/notifications",
        fetcher,
        { refreshInterval: 30_000 },
    );

    const notifications = data?.notifications ?? [];
    const unreadCount = data?.unreadCount ?? 0;

    async function markAsRead(id: number, linkUrl: string | null) {
        try {
            await fetch("/api/admin/notifications", {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ id }),
            });
            void mutate();
        } finally {
            setOpen(false);
            if (linkUrl) {
                router.push(linkUrl);
            }
        }
    }

    async function markAllAsRead() {
        await fetch("/api/admin/notifications", {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ markAllRead: true }),
        });
        void mutate();
    }

    return (
        <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger
                render={
                    <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        aria-label="اعلان‌ها"
                        className="relative"
                    />
                }
            >
                <Bell size={17} />
                {unreadCount > 0 && (
                    <Badge
                        aria-live="polite"
                        className="absolute -top-1.5 -left-1.5 h-4 min-w-4 px-1 text-[11px] font-bold"
                    >
                        {formatPersianNumber(unreadCount)}
                    </Badge>
                )}
            </PopoverTrigger>

            <PopoverContent
                align="end"
                className="w-[calc(100vw-1.5rem)] max-w-96 p-0 sm:w-96"
            >
                <PopoverHeader className="flex flex-row items-center justify-between px-4 py-3">
                    <div>
                        <PopoverTitle>اعلان‌ها</PopoverTitle>
                        <PopoverDescription>
                            {unreadCount > 0
                                ? `${formatPersianNumber(unreadCount)} اعلان خوانده‌نشده`
                                : "همه اعلان‌ها خوانده شده است"}
                        </PopoverDescription>
                    </div>

                    {unreadCount > 0 && (
                        <Button
                            type="button"
                            variant="ghost"
                            size="xs"
                            onClick={markAllAsRead}
                            className="gap-1 text-[11px] text-primary"
                        >
                            <CheckCheck size={13} />
                            خواندن همه
                        </Button>
                    )}
                </PopoverHeader>

                <Separator />

                <div
                    data-lenis-prevent=""
                    className="flex max-h-80 flex-col gap-1 overflow-y-auto p-2"
                >
                    {isLoading ? (
                        <div className="flex flex-col gap-1.5 p-1">
                            <Skeleton className="h-14 w-full rounded-lg" />
                            <Skeleton className="h-14 w-full rounded-lg" />
                            <Skeleton className="h-14 w-full rounded-lg" />
                        </div>
                    ) : notifications.length > 0 ? (
                        notifications.map((item) => {
                            const Icon = TYPE_ICONS[item.type] ?? Info;

                            return (
                                <Button
                                    key={item.id}
                                    type="button"
                                    variant="ghost"
                                    onClick={() =>
                                        markAsRead(item.id, item.link_url)
                                    }
                                    className={`h-auto w-full items-start justify-between gap-2.5 rounded-lg p-2.5 text-right ${
                                        item.is_read
                                            ? "opacity-75"
                                            : "bg-accent/50"
                                    }`}
                                >
                                    <div className="flex min-w-0 flex-1 items-start gap-2.5">
                                        <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                                            <Icon size={15} />
                                        </span>

                                        <div className="min-w-0 flex-1">
                                            <div className="flex items-center gap-1.5">
                                                <p className="truncate text-xs font-semibold text-foreground">
                                                    {item.title}
                                                </p>
                                                {!item.is_read && (
                                                    <span className="size-1.5 shrink-0 rounded-full bg-primary" />
                                                )}
                                            </div>
                                            <p className="mt-0.5 line-clamp-2 text-[11px] font-normal whitespace-normal text-muted-foreground">
                                                {item.description}
                                            </p>
                                            <span className="mt-1 block text-[11px] text-muted-foreground">
                                                {formatPersianDateTime(
                                                    item.created_at,
                                                )}
                                            </span>
                                        </div>
                                    </div>

                                    <ArrowUpLeft
                                        size={15}
                                        className="mt-1 shrink-0 text-muted-foreground"
                                    />
                                </Button>
                            );
                        })
                    ) : (
                        <p className="py-8 text-center text-xs text-muted-foreground">
                            اعلانی برای نمایش وجود ندارد.
                        </p>
                    )}
                </div>
            </PopoverContent>
        </Popover>
    );
}

import Link from "next/link";
import { ArrowUpLeft, Package } from "lucide-react";

import type { gift_requests_status } from "@/../generated/prisma/client";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
    Card,
    CardAction,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import {
    formatPersianDate,
    GIFT_STATUS_META,
} from "@/features/admin/constants";
import { actorCanReadAttribute } from "@/features/admin/request-types";
import type { AuthActor } from "@/features/auth/types";

export type LatestRequestItem = {
    id: number;
    tracking_code: string;
    contact_name: string;
    company_name_snapshot: string;
    status: gift_requests_status;
    submitted_at: Date | null;
    box_sizes: {
        code: string;
        name: string;
    };
};

export function LatestRequestsList({
    requests,
    actor,
}: {
    requests: LatestRequestItem[];
    actor?: AuthActor;
}) {
    const canReadContactName =
        !actor || actorCanReadAttribute(actor, "gift_requests", "contact_name");
    const canReadCompany =
        !actor ||
        actorCanReadAttribute(actor, "gift_requests", "company_name_snapshot");
    const canReadBoxSize =
        !actor || actorCanReadAttribute(actor, "gift_requests", "box_size_id");
    const canReadStatus =
        !actor || actorCanReadAttribute(actor, "gift_requests", "status");

    return (
        <Card className="py-5">
            <CardHeader className="px-5 pb-2">
                <CardTitle className="text-base font-bold">
                    آخرین درخواست‌ها
                </CardTitle>
                <CardDescription className="text-xs">
                    خلاصه جدیدترین درخواست‌های ثبت‌شده
                </CardDescription>
                <CardAction>
                    <Link
                        href="/admin/requests"
                        className={buttonVariants({
                            variant: "outline",
                            size: "xs",
                            className: "gap-1 text-[11px] font-semibold",
                        })}
                    >
                        مشاهده همه
                        <ArrowUpLeft size={13} />
                    </Link>
                </CardAction>
            </CardHeader>

            <CardContent className="flex flex-col gap-2 px-5 pt-2">
                {requests.length > 0 ? (
                    requests.map((item) => {
                        const statusMeta = GIFT_STATUS_META[item.status];

                        return (
                            <Link
                                key={item.id}
                                href={`/admin/requests?q=${encodeURIComponent(item.tracking_code)}`}
                                className="flex items-center justify-between gap-3 rounded-xl border border-border bg-card p-3 transition-colors hover:bg-muted/50"
                            >
                                <div className="flex min-w-0 items-center gap-3">
                                    <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted text-primary">
                                        <Package size={16} />
                                    </span>

                                    <div className="min-w-0">
                                        <div className="flex items-center gap-2">
                                            <span
                                                dir="ltr"
                                                className="font-mono text-xs font-bold text-foreground"
                                            >
                                                {item.tracking_code}
                                            </span>
                                            {canReadBoxSize && (
                                                <span className="text-[11px] text-muted-foreground">
                                                    جعبه {item.box_sizes.code}
                                                </span>
                                            )}
                                        </div>

                                        <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
                                            {canReadContactName
                                                ? item.contact_name
                                                : "محدودشده"}{" "}
                                            —{" "}
                                            {canReadCompany
                                                ? item.company_name_snapshot
                                                : "محدودشده"}
                                        </p>
                                    </div>
                                </div>

                                <div className="flex shrink-0 flex-col items-end gap-1">
                                    {canReadStatus ? (
                                        <Badge
                                            variant="outline"
                                            className={`text-[10px] ${statusMeta.badgeClass}`}
                                        >
                                            {statusMeta.label}
                                        </Badge>
                                    ) : (
                                        <span className="text-[10px] text-muted-foreground">
                                            محدودشده
                                        </span>
                                    )}
                                    <span className="text-[10px] text-muted-foreground">
                                        {formatPersianDate(item.submitted_at)}
                                    </span>
                                </div>
                            </Link>
                        );
                    })
                ) : (
                    <p className="rounded-xl border border-dashed border-border py-10 text-center text-xs text-muted-foreground">
                        هنوز درخواستی ثبت نشده است.
                    </p>
                )}
            </CardContent>
        </Card>
    );
}

"use client";

import { Calendar, Clock } from "lucide-react";
import { useEffect, useState } from "react";

import { Card, CardContent } from "@/components/ui/card";

function formatNow() {
    const now = new Date();
    const date = new Intl.DateTimeFormat("fa-IR", {
        weekday: "short",
        month: "short",
        day: "numeric",
    }).format(now);
    const time = new Intl.DateTimeFormat("fa-IR", {
        hour: "2-digit",
        minute: "2-digit",
    }).format(now);

    return { date, time };
}

export function LiveDateTime() {
    const [clock, setClock] = useState<{ date: string; time: string } | null>(
        null,
    );

    useEffect(() => {
        const update = () => setClock(formatNow());
        const initialTimer = window.setTimeout(update, 0);
        const interval = window.setInterval(update, 15_000);

        return () => {
            window.clearTimeout(initialTimer);
            window.clearInterval(interval);
        };
    }, []);

    return (
        <Card size="sm" className="hidden py-1.5 sm:flex">
            <CardContent className="flex items-center gap-3 px-3 text-[11px] text-muted-foreground">
                <span className="flex items-center gap-1.5 font-medium text-foreground">
                    <Calendar size={13} className="text-primary" />
                    <span>{clock?.date ?? "—"}</span>
                </span>
                <span className="h-3 w-px bg-border" aria-hidden="true" />
                <span className="flex items-center gap-1 font-mono font-semibold tabular-nums text-foreground">
                    <Clock size={13} className="text-primary" />
                    <span>{clock?.time ?? "--:--"}</span>
                </span>
            </CardContent>
        </Card>
    );
}

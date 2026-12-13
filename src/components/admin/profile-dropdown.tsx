"use client";

import { ChevronDown, LogOut, Shield, User } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuGroup,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { isAdminRole, type AuthActor } from "@/features/auth/types";

export function ProfileDropdown({ actor }: { actor: AuthActor }) {
    const router = useRouter();
    const [loggingOut, setLoggingOut] = useState(false);

    const fullName = `${actor.firstName} ${actor.lastName}`.trim();
    const initials = (
        (actor.firstName?.[0] ?? "") + (actor.lastName?.[0] ?? "")
    ).trim();

    async function handleLogout() {
        setLoggingOut(true);
        try {
            await fetch("/api/auth/logout", { method: "POST" });
        } finally {
            router.push("/login");
            router.refresh();
        }
    }

    return (
        <DropdownMenu>
            <DropdownMenuTrigger
                render={
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-9 gap-2 px-2.5"
                    />
                }
            >
                <span className="flex size-6 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground">
                    {initials || <User size={13} />}
                </span>

                <span className="hidden flex-col items-start text-right sm:flex">
                    <span className="text-xs font-semibold leading-none text-foreground">
                        {fullName || actor.username}
                    </span>
                    <span className="mt-0.5 text-[10px] leading-none text-muted-foreground">
                        {actor.role === "owner"
                            ? "مالک سیستم"
                            : isAdminRole(actor.role)
                              ? "مدیر سیستم"
                              : actor.companyName || "همکار B2B"}
                    </span>
                </span>

                <ChevronDown size={14} className="text-muted-foreground" />
            </DropdownMenuTrigger>

            <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuGroup>
                    <DropdownMenuLabel className="flex flex-col gap-1">
                        <span>{fullName || actor.username}</span>
                        <span
                            dir="ltr"
                            className="text-left font-mono text-[10px] font-normal text-muted-foreground"
                        >
                            @{actor.username}
                        </span>
                    </DropdownMenuLabel>
                </DropdownMenuGroup>

                <DropdownMenuSeparator />

                <div className="flex items-center justify-between px-2.5 py-1.5 text-[11px] text-muted-foreground">
                    <span className="flex items-center gap-1.5">
                        <Shield size={13} className="text-primary" />
                        نقش
                    </span>
                    <Badge variant="secondary" className="text-[10px]">
                        {actor.role === "owner"
                            ? "Owner"
                            : actor.role === "admin"
                              ? "Admin"
                              : actor.role.toUpperCase()}
                    </Badge>
                </div>

                <DropdownMenuSeparator />

                <DropdownMenuItem
                    variant="destructive"
                    disabled={loggingOut}
                    onClick={handleLogout}
                >
                    <LogOut />
                    <span>{loggingOut ? "در حال خروج..." : "خروج از حساب"}</span>
                </DropdownMenuItem>
            </DropdownMenuContent>
        </DropdownMenu>
    );
}

"use client";

import { Menu } from "lucide-react";

import { AdminSearchBox } from "@/components/admin/admin-search-box";
import { LiveDateTime } from "@/components/admin/live-date-time";
import { NotificationsDropdown } from "@/components/admin/notifications-dropdown";
import { ProfileDropdown } from "@/components/admin/profile-dropdown";
import { Button } from "@/components/ui/button";
import {
    actorCanReadGiftRequests,
    actorHasPermission,
} from "@/features/admin/request-types";
import type { AuthActor } from "@/features/auth/types";

export function AdminHeader({
    actor,
    onOpenMobileMenu,
}: {
    actor: AuthActor;
    onOpenMobileMenu: () => void;
}) {
    const canSearch =
        actorHasPermission(actor, "search:use") &&
        actorCanReadGiftRequests(actor);
    const canViewNotifications = actorHasPermission(
        actor,
        "notifications:read",
    );

    return (
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-border bg-card px-4 sm:px-6">
            <div className="flex min-w-0 flex-1 items-center gap-2.5">
                <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    onClick={onOpenMobileMenu}
                    aria-label="باز کردن منو"
                    className="lg:hidden"
                >
                    <Menu size={18} />
                </Button>

                {canSearch && <AdminSearchBox actor={actor} />}
            </div>

            <div className="flex shrink-0 items-center gap-2">
                {canViewNotifications && <NotificationsDropdown />}
                <ProfileDropdown actor={actor} />
                <LiveDateTime />
            </div>
        </header>
    );
}

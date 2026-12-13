"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
    Gift,
    KeyRound,
    LayoutDashboard,
    Package,
    Settings,
    ShieldAlert,
    ShieldCheck,
    Users,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
    actorCanAccessCatalog,
    actorCanReadGiftRequests,
    actorHasAllGiftRequestsAccess,
    actorHasPermission,
} from "@/features/admin/request-types";
import type { AuthActor, PermissionCode } from "@/features/auth/types";

type SidebarNavItem = {
    href: string;
    label: string;
    icon: typeof LayoutDashboard;
    exact: boolean;
    requiredPermission: PermissionCode;
};

const BASE_NAV_ITEMS: SidebarNavItem[] = [
    {
        href: "/admin",
        label: "داشبورد",
        icon: LayoutDashboard,
        exact: true,
        requiredPermission: "dashboard:view",
    },
    {
        href: "/admin/requests",
        label: "درخواست‌های هدیه",
        icon: Gift,
        exact: false,
        requiredPermission: "gift_requests:read",
    },
    {
        href: "/admin/catalog",
        label: "محصولات و جعبه‌ها",
        icon: Package,
        exact: false,
        requiredPermission: "catalog:manage",
    },
    {
        href: "/admin/security",
        label: "امنیت و گزارش فعالیت",
        icon: ShieldAlert,
        exact: false,
        requiredPermission: "security:view",
    },
    {
        href: "/admin/users",
        label: "کاربران",
        icon: Users,
        exact: false,
        requiredPermission: "users:manage",
    },
    {
        href: "/admin/roles",
        label: "نقش‌ها و دسترسی‌ها",
        icon: KeyRound,
        exact: false,
        requiredPermission: "roles:manage",
    },
    {
        href: "/admin/settings",
        label: "تنظیمات",
        icon: Settings,
        exact: false,
        requiredPermission: "settings:manage",
    },
];

export function AdminSidebar({
    actor,
    onNavigate,
}: {
    actor: AuthActor;
    onNavigate?: () => void;
}) {
    const pathname = usePathname();
    const hasFullAccess = actorHasAllGiftRequestsAccess(actor);
    const visibleItems = BASE_NAV_ITEMS.filter((item) => {
        if (item.requiredPermission === "gift_requests:read") {
            return actorCanReadGiftRequests(actor);
        }
        if (item.requiredPermission === "catalog:manage") {
            return actorCanAccessCatalog(actor);
        }
        return actorHasPermission(actor, item.requiredPermission);
    });

    const roleBadgeLabel =
        actor.role === "owner"
            ? "Owner"
            : actor.role === "admin"
              ? "Admin"
              : actor.role.toUpperCase();

    const scopeSummaryText = hasFullAccess
        ? "دسترسی کامل به تمام درخواست‌ها"
        : actor.accessScope === "COMPANY" && actor.companyName
          ? `دسترسی سازمانی: ${actor.companyName}`
          : "دسترسی محدود به درخواست‌های اختصاص‌یافته";

    return (
        <div className="flex h-full flex-col bg-sidebar text-sidebar-foreground">
            <div className="flex h-16 items-center justify-between px-5">
                <Link
                    href="/admin"
                    onClick={onNavigate}
                    className="flex flex-col text-primary"
                >
                    <span className="font-sans text-2xl font-black leading-6 tracking-tight">
                        TSCO
                    </span>
                    <span className="mt-0.5 text-[9px] font-semibold text-muted-foreground">
                        {actor.role === "owner" || actor.role === "admin"
                            ? "پنل مدیریت هدایا"
                            : "پنل همکار سازمانی"}
                    </span>
                </Link>

                <Badge variant="outline" className="text-[10px]">
                    {roleBadgeLabel}
                </Badge>
            </div>

            <Separator className="bg-sidebar-border" />

            <nav
                aria-label="منوی پنل مدیریت"
                className="flex flex-1 flex-col gap-1.5 p-3"
            >
                {visibleItems.map((item) => {
                    const isActive = item.exact
                        ? pathname === item.href
                        : pathname.startsWith(item.href);
                    const Icon = item.icon;
                    const displayLabel =
                        item.href === "/admin/catalog" &&
                        !actorHasPermission(actor, "catalog:manage")
                            ? "قیمت محصولات و جعبه‌ها"
                            : item.label;

                    return (
                        <Link
                            key={item.href}
                            href={item.href}
                            onClick={onNavigate}
                            className={buttonVariants({
                                variant: isActive ? "default" : "ghost",
                                className: `h-10 w-full justify-start gap-2.5 px-3 text-xs font-semibold ${
                                    isActive
                                        ? "bg-sidebar-primary text-sidebar-primary-foreground hover:bg-sidebar-primary/90"
                                        : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                                }`,
                            })}
                        >
                            <Icon size={17} />
                            <span>{displayLabel}</span>
                        </Link>
                    );
                })}
            </nav>

            <div className="p-3">
                <div className="rounded-xl border border-sidebar-border bg-card p-3 text-[11px] text-muted-foreground">
                    <div className="flex items-center gap-1.5 font-semibold text-foreground">
                        <ShieldCheck size={14} className="text-primary" />
                        <span>سطح دسترسی فعال</span>
                    </div>
                    <p className="mt-1 text-[10px] leading-4">
                        {scopeSummaryText}
                    </p>
                </div>
            </div>
        </div>
    );
}

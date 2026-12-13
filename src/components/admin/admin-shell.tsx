"use client";

import { X } from "lucide-react";
import { useState, type ReactNode } from "react";

import { AdminHeader } from "@/components/admin/admin-header";
import { AdminSidebar } from "@/components/admin/admin-sidebar";
import { Button } from "@/components/ui/button";
import type { AuthActor } from "@/features/auth/types";

export function AdminShell({
    actor,
    children,
}: {
    actor: AuthActor;
    children: ReactNode;
}) {
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

    return (
        <div className="flex min-h-screen bg-background">
            {/* Desktop Sidebar */}
            <aside className="hidden w-64 shrink-0 border-l border-sidebar-border lg:block">
                <div className="sticky top-0 h-screen">
                    <AdminSidebar actor={actor} />
                </div>
            </aside>

            {/* Mobile Drawer Sidebar */}
            {mobileMenuOpen && (
                <div className="fixed inset-0 z-50 flex lg:hidden">
                    <div
                        className="fixed inset-0 bg-foreground/30 backdrop-blur-xs"
                        onClick={() => setMobileMenuOpen(false)}
                        aria-hidden="true"
                    />
                    <div className="relative z-10 flex h-full w-64 flex-col border-l border-sidebar-border bg-sidebar shadow-lg">
                        <Button
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            aria-label="بستن منو"
                            onClick={() => setMobileMenuOpen(false)}
                            className="absolute top-3.5 left-3 z-20"
                        >
                            <X size={16} />
                        </Button>
                        <AdminSidebar
                            actor={actor}
                            onNavigate={() => setMobileMenuOpen(false)}
                        />
                    </div>
                </div>
            )}

            {/* Main Content Area */}
            <div className="flex min-w-0 flex-1 flex-col">
                <AdminHeader
                    actor={actor}
                    onOpenMobileMenu={() => setMobileMenuOpen(true)}
                />

                <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6">
                    {children}
                </main>
            </div>
        </div>
    );
}

"use client";

import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";

import { AdminHeader } from "@/components/admin/admin-header";
import { AdminSidebar } from "@/components/admin/admin-sidebar";
import { Button } from "@/components/ui/button";
import { EASE_OUT_EXPO } from "@/components/ui/motion";
import type { AuthActor } from "@/features/auth/types";

export function AdminShell({
    actor,
    children,
}: {
    actor: AuthActor;
    children: ReactNode;
}) {
    const pathname = usePathname();
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

    return (
        <div className="flex min-h-screen overflow-x-clip bg-background">
            {/* Desktop Sidebar */}
            <aside className="hidden w-64 shrink-0 border-l border-sidebar-border lg:block">
                <div className="sticky top-0 h-screen" data-lenis-prevent="">
                    <AdminSidebar actor={actor} />
                </div>
            </aside>

            {/* Mobile Drawer Sidebar */}
            <AnimatePresence>
                {mobileMenuOpen && (
                    <div className="fixed inset-0 z-50 flex lg:hidden">
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            transition={{ duration: 0.22 }}
                            className="fixed inset-0 bg-foreground/30 backdrop-blur-xs"
                            onClick={() => setMobileMenuOpen(false)}
                            aria-hidden="true"
                        />
                        <motion.div
                            data-lenis-prevent=""
                            initial={{ x: 280 }}
                            animate={{ x: 0 }}
                            exit={{ x: 280 }}
                            transition={{
                                type: "spring",
                                stiffness: 360,
                                damping: 34,
                            }}
                            className="relative z-10 flex h-full w-64 flex-col border-l border-sidebar-border bg-sidebar shadow-lg"
                        >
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
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>

            {/* Main Content Area */}
            <div className="flex min-w-0 flex-1 flex-col">
                <AdminHeader
                    actor={actor}
                    onOpenMobileMenu={() => setMobileMenuOpen(true)}
                />

                <main
                    id="main-content"
                    className="mx-auto w-full max-w-7xl flex-1 p-3 sm:p-6"
                >
                    <motion.div
                        key={pathname}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.3, ease: EASE_OUT_EXPO }}
                    >
                        {children}
                    </motion.div>
                </main>
            </div>
        </div>
    );
}

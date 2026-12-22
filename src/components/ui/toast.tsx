"use client";

import { AnimatePresence, motion } from "framer-motion";
import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";
import { create } from "zustand";

import { EASE_OUT_EXPO } from "@/components/ui/motion";

export type ToastVariant = "success" | "error" | "info";

export type ToastItem = {
    id: string;
    message: string;
    variant: ToastVariant;
};

type ToastState = {
    items: ToastItem[];
    push: (message: string, variant: ToastVariant) => void;
    dismiss: (id: string) => void;
};

const AUTO_DISMISS_MS = 3500;

export const useToastStore = create<ToastState>((set, get) => ({
    items: [],
    push: (message, variant) => {
        const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
        set((state) => ({
            items: [...state.items.slice(-3), { id, message, variant }],
        }));

        window.setTimeout(() => {
            get().dismiss(id);
        }, AUTO_DISMISS_MS);
    },
    dismiss: (id) =>
        set((state) => ({
            items: state.items.filter((item) => item.id !== id),
        })),
}));

export const toast = {
    success: (message: string) =>
        useToastStore.getState().push(message, "success"),
    error: (message: string) => useToastStore.getState().push(message, "error"),
    info: (message: string) => useToastStore.getState().push(message, "info"),
};

const VARIANT_STYLES: Record<
    ToastVariant,
    { container: string; icon: typeof CheckCircle2; iconClass: string }
> = {
    success: {
        container: "border-success/35 bg-card text-foreground",
        icon: CheckCircle2,
        iconClass: "text-success",
    },
    error: {
        container: "border-destructive/35 bg-card text-foreground",
        icon: AlertCircle,
        iconClass: "text-destructive",
    },
    info: {
        container: "border-primary/30 bg-card text-foreground",
        icon: Info,
        iconClass: "text-primary",
    },
};

export function Toaster() {
    const items = useToastStore((state) => state.items);
    const dismiss = useToastStore((state) => state.dismiss);

    return (
        <div
            role="status"
            aria-live="polite"
            aria-atomic="true"
            className="pointer-events-none fixed inset-x-3 bottom-[max(1rem,env(safe-area-inset-bottom))] z-[90] flex flex-col gap-2 sm:inset-x-auto sm:left-4 sm:w-full sm:max-w-sm"
        >
            <AnimatePresence initial={false}>
                {items.map((item) => {
                    const meta = VARIANT_STYLES[item.variant];
                    const Icon = meta.icon;

                    return (
                        <motion.div
                            key={item.id}
                            layout
                            initial={{ opacity: 0, y: 16, scale: 0.96 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, y: 10, scale: 0.96 }}
                            transition={{
                                duration: 0.22,
                                ease: EASE_OUT_EXPO,
                            }}
                            className={`pointer-events-auto flex items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-xs font-medium shadow-lg ring-1 ring-foreground/5 ${meta.container}`}
                        >
                            <Icon
                                size={16}
                                className={`shrink-0 ${meta.iconClass}`}
                            />
                            <span className="min-w-0 flex-1 leading-5">
                                {item.message}
                            </span>
                            <button
                                type="button"
                                onClick={() => dismiss(item.id)}
                                aria-label="بستن پیام"
                                className="relative flex size-6 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors after:absolute after:-inset-2 hover:bg-muted hover:text-foreground"
                            >
                                <X size={14} />
                            </button>
                        </motion.div>
                    );
                })}
            </AnimatePresence>
        </div>
    );
}

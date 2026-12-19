"use client";

import Lenis from "lenis";
import { MotionConfig } from "framer-motion";
import { usePathname } from "next/navigation";
import { useEffect, useRef, type ReactNode } from "react";

import { setLenisInstance, smoothScrollTo } from "@/lib/smooth-scroll";

export function SmoothScrollProvider({ children }: { children: ReactNode }) {
    const pathname = usePathname();
    const lenisRef = useRef<Lenis | null>(null);

    useEffect(() => {
        const prefersReducedMotion = window.matchMedia(
            "(prefers-reduced-motion: reduce)",
        ).matches;

        if (prefersReducedMotion) {
            return;
        }

        const lenis = new Lenis({
            autoRaf: true,
            duration: 1.15,
            easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
            smoothWheel: true,
            wheelMultiplier: 0.95,
            touchMultiplier: 1.4,
        });

        lenisRef.current = lenis;
        setLenisInstance(lenis);

        const handleAnchorClick = (event: MouseEvent) => {
            if (
                event.defaultPrevented ||
                event.button !== 0 ||
                event.metaKey ||
                event.ctrlKey ||
                event.shiftKey ||
                event.altKey
            ) {
                return;
            }

            const target = event.target as Element | null;
            const anchor = target?.closest('a[href^="#"]') as
                | HTMLAnchorElement
                | null;
            if (!anchor) return;

            const href = anchor.getAttribute("href");
            if (!href || href === "#") return;

            const destination = document.querySelector(href);
            if (!destination) return;

            event.preventDefault();
            smoothScrollTo(href, { offset: -20 });
            window.history.pushState(null, "", href);
        };

        document.addEventListener("click", handleAnchorClick);

        return () => {
            document.removeEventListener("click", handleAnchorClick);
            lenis.destroy();
            lenisRef.current = null;
            setLenisInstance(null);
        };
    }, []);

    useEffect(() => {
        if (lenisRef.current) {
            lenisRef.current.scrollTo(0, { immediate: true });
        }
    }, [pathname]);

    return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}

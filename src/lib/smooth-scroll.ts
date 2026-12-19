import type Lenis from "lenis";

type SmoothScrollOptions = {
    offset?: number;
    duration?: number;
    immediate?: boolean;
};

let activeLenis: Lenis | null = null;

export function setLenisInstance(instance: Lenis | null) {
    activeLenis = instance;
}

export function getLenisInstance(): Lenis | null {
    return activeLenis;
}

export function smoothScrollTo(
    target: string | number | HTMLElement,
    options?: SmoothScrollOptions,
) {
    if (typeof window === "undefined") return;

    if (activeLenis) {
        activeLenis.scrollTo(target, {
            offset: options?.offset ?? 0,
            duration: options?.duration,
            immediate: options?.immediate ?? false,
        });
        return;
    }

    if (typeof target === "number") {
        window.scrollTo({
            top: target,
            behavior: options?.immediate ? "auto" : "smooth",
        });
        return;
    }

    const element =
        typeof target === "string"
            ? (document.querySelector(target) as HTMLElement | null)
            : target;

    if (element) {
        element.scrollIntoView({
            behavior: options?.immediate ? "auto" : "smooth",
            block: "start",
        });
    }
}

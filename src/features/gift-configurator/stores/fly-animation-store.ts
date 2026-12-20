"use client";

import { create } from "zustand";

export type FlyingItem = {
    id: string;
    productId: number;
    imageUrl: string | null;
    alt: string;
    from: {
        x: number;
        y: number;
        width: number;
        height: number;
    };
    dx: number;
    dy: number;
    endScale: number;
    targetIsMobile: boolean;
};

type LaunchParams = {
    productId: number;
    sourceEl: HTMLElement | null;
    imageUrl: string | null;
    alt: string;
};

type FlyAnimationState = {
    boxTarget: HTMLElement | null;
    mobileBoxTarget: HTMLElement | null;
    mobileLandPulse: number;
    flyingItems: FlyingItem[];
    registerBoxTarget: (el: HTMLElement | null) => void;
    registerMobileBoxTarget: (el: HTMLElement | null) => void;
    triggerMobileLandPulse: () => void;
    launchToBox: (params: LaunchParams) => void;
    removeFlyingItem: (id: string) => void;
};

const FLIGHT_CLEANUP_MS = 950;
const MOBILE_PULSE_DELAY_MS = 620;

export const useFlyAnimationStore = create<FlyAnimationState>((set, get) => ({
    boxTarget: null,
    mobileBoxTarget: null,
    mobileLandPulse: 0,
    flyingItems: [],
    registerBoxTarget: (boxTarget) => set({ boxTarget }),
    registerMobileBoxTarget: (mobileBoxTarget) => set({ mobileBoxTarget }),
    triggerMobileLandPulse: () =>
        set((state) => ({ mobileLandPulse: state.mobileLandPulse + 1 })),
    launchToBox: ({ productId, sourceEl, imageUrl, alt }) => {
        const { boxTarget, mobileBoxTarget } = get();
        if (!sourceEl) return;

        const sourceRect = sourceEl.getBoundingClientRect();
        if (sourceRect.width === 0 || sourceRect.height === 0) return;

        const mobileRect = mobileBoxTarget?.getBoundingClientRect();
        const useMobileTarget = Boolean(
            mobileBoxTarget &&
                mobileRect &&
                mobileRect.width > 0 &&
                mobileRect.height > 0,
        );

        const activeTarget = useMobileTarget ? mobileBoxTarget : boxTarget;
        if (!activeTarget) return;

        const targetSlot = useMobileTarget
            ? activeTarget
            : (activeTarget.querySelector<HTMLElement>(
                  '[data-box-slot="empty"]',
              ) ?? activeTarget);
        const targetRect = targetSlot.getBoundingClientRect();
        if (targetRect.width === 0 || targetRect.height === 0) return;

        const sourceCenterX = sourceRect.left + sourceRect.width / 2;
        const sourceCenterY = sourceRect.top + sourceRect.height / 2;
        const targetCenterX = targetRect.left + targetRect.width / 2;
        const targetCenterY = targetRect.top + targetRect.height / 2;
        const endScale = useMobileTarget
            ? Math.min(0.65, Math.max(0.36, targetRect.width / sourceRect.width * 0.72))
            : Math.min(1.04, Math.max(0.65, targetRect.width / sourceRect.width));

        const id = `${productId}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

        set((state) => ({
            flyingItems: [
                ...state.flyingItems,
                {
                    id,
                    productId,
                    imageUrl,
                    alt,
                    from: {
                        x: sourceRect.left,
                        y: sourceRect.top,
                        width: sourceRect.width,
                        height: sourceRect.height,
                    },
                    dx: targetCenterX - sourceCenterX,
                    dy: targetCenterY - sourceCenterY,
                    endScale,
                    targetIsMobile: useMobileTarget,
                },
            ],
        }));

        if (useMobileTarget) {
            window.setTimeout(() => {
                get().triggerMobileLandPulse();
            }, MOBILE_PULSE_DELAY_MS);
        }

        window.setTimeout(() => {
            get().removeFlyingItem(id);
        }, FLIGHT_CLEANUP_MS);
    },
    removeFlyingItem: (id) =>
        set((state) => ({
            flyingItems: state.flyingItems.filter((item) => item.id !== id),
        })),
}));

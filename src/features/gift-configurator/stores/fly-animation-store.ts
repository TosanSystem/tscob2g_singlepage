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
};

type LaunchParams = {
    productId: number;
    sourceEl: HTMLElement | null;
    imageUrl: string | null;
    alt: string;
};

type FlyAnimationState = {
    boxTarget: HTMLElement | null;
    flyingItems: FlyingItem[];
    registerBoxTarget: (el: HTMLElement | null) => void;
    launchToBox: (params: LaunchParams) => void;
    removeFlyingItem: (id: string) => void;
};

const FLIGHT_CLEANUP_MS = 950;

export const useFlyAnimationStore = create<FlyAnimationState>((set, get) => ({
    boxTarget: null,
    flyingItems: [],
    registerBoxTarget: (boxTarget) => set({ boxTarget }),
    launchToBox: ({ productId, sourceEl, imageUrl, alt }) => {
        const { boxTarget } = get();
        if (!sourceEl || !boxTarget) return;

        const sourceRect = sourceEl.getBoundingClientRect();
        if (sourceRect.width === 0 || sourceRect.height === 0) return;

        const targetSlot =
            boxTarget.querySelector<HTMLElement>('[data-box-slot="empty"]') ??
            boxTarget;
        const targetRect = targetSlot.getBoundingClientRect();
        if (targetRect.width === 0 || targetRect.height === 0) return;

        const sourceCenterX = sourceRect.left + sourceRect.width / 2;
        const sourceCenterY = sourceRect.top + sourceRect.height / 2;
        const targetCenterX = targetRect.left + targetRect.width / 2;
        const targetCenterY = targetRect.top + targetRect.height / 2;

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
                },
            ],
        }));

        window.setTimeout(() => {
            get().removeFlyingItem(id);
        }, FLIGHT_CLEANUP_MS);
    },
    removeFlyingItem: (id) =>
        set((state) => ({
            flyingItems: state.flyingItems.filter((item) => item.id !== id),
        })),
}));

"use client";

import { create } from "zustand";
import {
    getBoxProductLimit,
    type ConfigurationDetails,
    type GiftBox,
    type Product,
    type SelectedProduct,
} from "@/features/gift-configurator/types";

type ConfigurationState = {
    box: GiftBox | null;
    selected: Record<string, SelectedProduct>;
    details: Partial<ConfigurationDetails>;
    savedTrackingCode: string | null;
    selectBox: (box: GiftBox) => void;
    toggleProduct: (product: Product) => void;
    removeProduct: (productId: string) => void;
    setQuantity: (productId: string, quantity: number) => void;
    setDetails: (details: Partial<ConfigurationDetails>) => void;
    setTrackingCode: (code: string) => void;
    reset: () => void;
};

const initialState = {
    box: null,
    selected: {},
    details: {},
    savedTrackingCode: null,
};

export const useConfigurationStore = create<ConfigurationState>((set) => ({
    ...initialState,
    selectBox: (box) => set({ box }),
    toggleProduct: (product) =>
        set((state) => {
            if (state.selected[product.id]) {
                const selected = { ...state.selected };
                delete selected[product.id];
                return { selected };
            }
            const currentCount = Object.values(state.selected).reduce(
                (sum, item) => sum + item.quantity,
                0,
            );
            if (currentCount >= getBoxProductLimit(state.box?.code ?? "M"))
                return {};
            return {
                selected: {
                    ...state.selected,
                    [product.id]: { productId: product.id, quantity: 1 },
                },
            };
        }),
    removeProduct: (productId) =>
        set((state) => {
            const selected = { ...state.selected };
            delete selected[productId];
            return { selected };
        }),
    setQuantity: (productId, quantity) =>
        set((state) => {
            const current = state.selected[productId];
            if (!current) return {};
            const otherProductsCount =
                Object.values(state.selected).reduce(
                    (sum, item) => sum + item.quantity,
                    0,
                ) - current.quantity;
            const nextQuantity = Math.max(
                1,
                Math.min(
                    quantity,
                    getBoxProductLimit(state.box?.code ?? "M") -
                        otherProductsCount,
                ),
            );
            return {
                selected: {
                    ...state.selected,
                    [productId]: { ...current, quantity: nextQuantity },
                },
            };
        }),
    setDetails: (details) =>
        set((state) => ({ details: { ...state.details, ...details } })),
    setTrackingCode: (savedTrackingCode) => set({ savedTrackingCode }),
    reset: () => set(initialState),
}));

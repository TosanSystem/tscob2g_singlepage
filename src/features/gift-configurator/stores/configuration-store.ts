"use client";

import { create } from "zustand";
import type {
    BoxGradeCode,
    SelectableBoxGradeCode,
} from "@/features/gift-configurator/pricing";
import {
    getBoxProductLimit,
    type ConfigurationDetails,
    type GiftBox,
    type Product,
    type SelectedProduct,
} from "@/features/gift-configurator/types";

type ConfigurationState = {
    box: GiftBox | null;
    grade: BoxGradeCode;
    selected: Record<number, SelectedProduct>;
    details: Partial<ConfigurationDetails>;
    savedTrackingCode: string | null;
    selectBox: (box: GiftBox) => void;
    toggleGrade: (grade: SelectableBoxGradeCode) => void;
    toggleProduct: (product: Product) => void;
    removeProduct: (productId: number) => void;
    setDetails: (details: Partial<ConfigurationDetails>) => void;
    setTrackingCode: (code: string) => void;
    reset: () => void;
};

const initialState = {
    box: null,
    grade: "NORMAL" as BoxGradeCode,
    selected: {} as Record<number, SelectedProduct>,
    details: {},
    savedTrackingCode: null,
};

export const useConfigurationStore = create<ConfigurationState>((set) => ({
    ...initialState,
    selectBox: (box) => set({ box }),
    toggleGrade: (grade) =>
        set((state) => ({
            grade: state.grade === grade ? "NORMAL" : grade,
        })),
    toggleProduct: (product) =>
        set((state) => {
            if (state.selected[product.id]) {
                const selected = { ...state.selected };
                delete selected[product.id];
                return { selected };
            }
            const currentCount = Object.keys(state.selected).length;
            if (currentCount >= getBoxProductLimit(state.box?.code ?? "M")) {
                return {};
            }
            return {
                selected: {
                    ...state.selected,
                    [product.id]: { productId: product.id },
                },
            };
        }),
    removeProduct: (productId) =>
        set((state) => {
            const selected = { ...state.selected };
            delete selected[productId];
            return { selected };
        }),
    setDetails: (details) =>
        set((state) => ({ details: { ...state.details, ...details } })),
    setTrackingCode: (savedTrackingCode) => set({ savedTrackingCode }),
    reset: () => set(initialState),
}));

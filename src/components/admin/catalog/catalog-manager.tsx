"use client";

import { Boxes, FolderKanban, Package } from "lucide-react";
import { useState } from "react";

import { BoxesTab } from "@/components/admin/catalog/boxes-tab";
import { CategoriesTab } from "@/components/admin/catalog/categories-tab";
import { ProductsTab } from "@/components/admin/catalog/products-tab";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type {
    AdminBoxRow,
    AdminCategoryRow,
    AdminProductRow,
} from "@/features/admin/catalog-types";
import { formatPersianNumber } from "@/features/admin/constants";

type CatalogTabKey = "products" | "categories" | "boxes";

export function CatalogManager({
    initialProducts,
    initialCategories,
    initialBoxes,
    canManageCatalog,
    canManagePrices,
}: {
    initialProducts: AdminProductRow[];
    initialCategories: AdminCategoryRow[];
    initialBoxes: AdminBoxRow[];
    canManageCatalog: boolean;
    canManagePrices: boolean;
}) {
    const [activeTab, setActiveTab] = useState<CatalogTabKey>("products");
    const [products, setProducts] = useState<AdminProductRow[]>(initialProducts);
    const [categories, setCategories] =
        useState<AdminCategoryRow[]>(initialCategories);
    const [boxes, setBoxes] = useState<AdminBoxRow[]>(initialBoxes);

    return (
        <div className="flex flex-col gap-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h1 className="text-xl font-bold text-foreground">
                        {canManageCatalog
                            ? "مدیریت محصولات، قیمت‌ها و جعبه‌ها"
                            : "مدیریت مشخصات و قیمت محصولات و جعبه‌ها"}
                    </h1>
                    <p className="mt-1 text-xs text-muted-foreground">
                        {canManageCatalog
                            ? "افزودن و ویرایش محصولات (از طریق لینک تصویر URL)، دسته‌بندی‌ها، قیمت‌ها و گریدهای بسته‌بندی جعبه‌ها"
                            : "مشاهده و ویرایش مشخصات و قیمت محصولات و قیمت گریدهای بسته‌بندی جعبه‌ها (بر حسب تومان)"}
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="outline" className="text-xs">
                        {formatPersianNumber(products.length)} محصول
                    </Badge>
                    {canManageCatalog && (
                        <Badge variant="outline" className="text-xs">
                            {formatPersianNumber(categories.length)} دسته‌بندی
                        </Badge>
                    )}
                    <Badge variant="outline" className="text-xs">
                        {formatPersianNumber(boxes.length)} جعبه
                    </Badge>
                </div>
            </div>

            {/* Section switcher */}
            <div
                role="tablist"
                aria-label="بخش‌های مدیریت کاتالوگ"
                className="flex flex-wrap items-center gap-2"
            >
                <Button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === "products"}
                    variant={activeTab === "products" ? "default" : "outline"}
                    size="sm"
                    onClick={() => setActiveTab("products")}
                    className="gap-1.5 text-xs font-semibold"
                >
                    <Package size={15} />
                    {canManageCatalog
                        ? "محصولات و قیمت‌ها"
                        : "مشخصات و قیمت محصولات"}
                </Button>

                {canManageCatalog && (
                    <Button
                        type="button"
                        role="tab"
                        aria-selected={activeTab === "categories"}
                        variant={
                            activeTab === "categories" ? "default" : "outline"
                        }
                        size="sm"
                        onClick={() => setActiveTab("categories")}
                        className="gap-1.5 text-xs font-semibold"
                    >
                        <FolderKanban size={15} />
                        دسته‌بندی‌ها
                    </Button>
                )}

                <Button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === "boxes"}
                    variant={activeTab === "boxes" ? "default" : "outline"}
                    size="sm"
                    onClick={() => setActiveTab("boxes")}
                    className="gap-1.5 text-xs font-semibold"
                >
                    <Boxes size={15} />
                    {canManageCatalog ? "جعبه‌ها و گریدها" : "قیمت جعبه‌ها و گریدها"}
                </Button>
            </div>

            {activeTab === "products" && (
                <ProductsTab
                    products={products}
                    categories={categories}
                    canManageCatalog={canManageCatalog}
                    canManagePrices={canManagePrices}
                    onProductsChange={setProducts}
                    onCategoriesSync={setCategories}
                />
            )}

            {canManageCatalog && activeTab === "categories" && (
                <CategoriesTab
                    categories={categories}
                    onCategoriesChange={setCategories}
                    onProductsChange={setProducts}
                />
            )}

            {activeTab === "boxes" && (
                <BoxesTab
                    boxes={boxes}
                    canManageCatalog={canManageCatalog}
                    canManagePrices={canManagePrices}
                    onBoxesChange={setBoxes}
                />
            )}
        </div>
    );
}

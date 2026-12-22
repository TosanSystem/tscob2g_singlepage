"use client";

import Image from "next/image";
import {
    ArrowLeft,
    ArrowRight,
    Check,
    ImageIcon,
    Package,
    Search,
    X,
} from "lucide-react";
import { useMemo, useRef, useState } from "react";

import { GiftBoxPreview } from "@/components/configurator/gift-box-preview";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { formatPersianNumber } from "@/features/admin/constants";
import { expandSelectedItems } from "@/features/gift-configurator/box-visuals";
import {
    calculateBoxPricing,
    formatToman,
} from "@/features/gift-configurator/pricing";
import { useConfigurationStore } from "@/features/gift-configurator/stores/configuration-store";
import { useFlyAnimationStore } from "@/features/gift-configurator/stores/fly-animation-store";
import {
    getBoxProductLimit,
    type Product,
    type ProductCategory,
} from "@/features/gift-configurator/types";

export function ProductSelection({
    products,
    categories,
    onBack,
    onNext,
}: {
    products: Product[];
    categories: ProductCategory[];
    onBack: () => void;
    onNext: () => void;
}) {
    const [activeCategory, setActiveCategory] = useState<number | null>(null);
    const [searchQuery, setSearchQuery] = useState("");
    const productImageRefs = useRef<Record<number, HTMLDivElement | null>>({});
    const launchToBox = useFlyAnimationStore((state) => state.launchToBox);

    const box = useConfigurationStore((state) => state.box);
    const grade = useConfigurationStore((state) => state.grade);
    const selected = useConfigurationStore((state) => state.selected);
    const toggleProduct = useConfigurationStore((state) => state.toggleProduct);
    const removeProduct = useConfigurationStore((state) => state.removeProduct);

    const boxCode = box?.code ?? "M";
    const productLimit = getBoxProductLimit(boxCode);

    const selectedProducts = useMemo(
        () => products.filter((product) => selected[product.id]),
        [products, selected],
    );

    const slotItems = useMemo(
        () => expandSelectedItems(products, selected),
        [products, selected],
    );

    const productCount = selectedProducts.length;

    const { totalPrice } = useMemo(
        () => calculateBoxPricing(box, grade, selectedProducts),
        [box, grade, selectedProducts],
    );

    const visibleProducts = useMemo(() => {
        const normalizedQuery = searchQuery.trim().toLowerCase();
        return products.filter((product) => {
            const matchesCategory =
                activeCategory === null ||
                product.category_id === activeCategory;
            if (!matchesCategory) return false;
            if (!normalizedQuery) return true;
            return (
                product.name.toLowerCase().includes(normalizedQuery) ||
                product.sku.toLowerCase().includes(normalizedQuery)
            );
        });
    }, [products, activeCategory, searchQuery]);

    const progress =
        productLimit > 0
            ? Math.min(100, (productCount / productLimit) * 100)
            : 0;

    const activeCat =
        activeCategory === null
            ? null
            : (categories.find((c) => c.id === activeCategory) ?? null);
    const categoryItems = [
        { value: "ALL", label: `همه محصولات (${products.length})` },
        ...categories.map((category) => ({
            value: String(category.id),
            label: `${category.name} (${category._count.products})`,
        })),
    ];

    return (
        <section
            id="products"
            className="mx-auto flex w-full max-w-6xl flex-col gap-5 sm:gap-6"
        >
            {/* Step heading */}
            <div className="flex flex-col items-center gap-1.5 text-center">
                <h2 className="text-xl font-black tracking-tight text-foreground sm:text-2xl">
                    محصولات داخل جعبه را انتخاب کنید
                </h2>
                <p className="text-xs text-muted-foreground sm:text-sm">
                    برای {box?.name ?? "جعبه متوسط"} ({boxCode}) حداکثر{" "}
                    {formatPersianNumber(productLimit)} محصول می‌توانید انتخاب
                    کنید.
                </p>

                <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={onBack}
                    className="mt-1 gap-1.5 text-xs text-muted-foreground hover:text-primary lg:hidden"
                >
                    <ArrowRight size={14} />
                    <span>تغییر اندازه جعبه</span>
                </Button>
            </div>

            {/* Section 1 + 2: Category Aside + Products Main */}
            <div className="grid gap-5 lg:grid-cols-[220px_minmax(0,1fr)] lg:items-start">
                {/* Aside: Categories */}
                <aside className="hidden flex-col gap-1.5 rounded-2xl bg-card p-2.5 ring-1 ring-border/80 lg:sticky lg:top-20 lg:flex">
                    <span className="px-2.5 pt-1 pb-1.5 text-[11px] font-bold text-muted-foreground">
                        دسته‌بندی محصولات
                    </span>
                    <nav
                        aria-label="دسته‌بندی محصولات"
                        className="flex flex-col gap-1"
                    >
                        <button
                            type="button"
                            aria-pressed={activeCategory === null}
                            onClick={() => setActiveCategory(null)}
                            className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-right text-xs font-semibold transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                                activeCategory === null
                                    ? "bg-primary text-primary-foreground shadow-xs"
                                    : "text-foreground hover:bg-muted/75"
                            }`}
                        >
                            <span className="flex min-w-0 items-center gap-2">
                                <Package
                                    size={14}
                                    className={`shrink-0 ${
                                        activeCategory === null
                                            ? "text-primary-foreground"
                                            : "text-primary"
                                    }`}
                                />
                                <span className="truncate">همه محصولات</span>
                            </span>
                            <span
                                className={`shrink-0 text-[11px] tabular-nums ${
                                    activeCategory === null
                                        ? "text-primary-foreground/85"
                                        : "text-muted-foreground"
                                }`}
                            >
                                ({formatPersianNumber(products.length)})
                            </span>
                        </button>
                        {categories.map((category) => {
                            const isActive = activeCategory === category.id;
                            return (
                                <button
                                    key={category.id}
                                    type="button"
                                    aria-pressed={isActive}
                                    onClick={() =>
                                        setActiveCategory(category.id)
                                    }
                                    className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-right text-xs font-semibold transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                                        isActive
                                            ? "bg-primary text-primary-foreground shadow-xs"
                                            : "text-foreground hover:bg-muted/75"
                                    }`}
                                >
                                    <span className="flex min-w-0 items-center gap-2">
                                        <Package
                                            size={14}
                                            className={`shrink-0 ${
                                                isActive
                                                    ? "text-primary-foreground"
                                                    : "text-primary"
                                            }`}
                                        />
                                        <span className="truncate">
                                            {category.name}
                                        </span>
                                    </span>
                                    <span
                                        className={`shrink-0 text-[11px] tabular-nums ${
                                            isActive
                                                ? "text-primary-foreground/85"
                                                : "text-muted-foreground"
                                        }`}
                                    >
                                        (
                                        {formatPersianNumber(
                                            category._count.products,
                                        )}
                                        )
                                    </span>
                                </button>
                            );
                        })}
                    </nav>
                </aside>

                {/* Main: Mobile Category Select + Spacious Product Grid */}
                <div className="flex min-w-0 flex-col gap-3.5">
                    {/* Mobile / Tablet Category Select + Search */}
                    <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
                        <div className="sm:w-56 sm:shrink-0 lg:hidden">
                            <Select
                                value={
                                    activeCategory === null
                                        ? "ALL"
                                        : String(activeCategory)
                                }
                                items={categoryItems}
                                onValueChange={(val) => {
                                    if (!val) return;
                                    setActiveCategory(
                                        val === "ALL" ? null : Number(val),
                                    );
                                }}
                            >
                                <SelectTrigger
                                    aria-label="دسته‌بندی محصولات"
                                    className="h-11 w-full rounded-xl text-xs font-semibold md:h-10"
                                >
                                    <span className="flex min-w-0 items-center gap-2">
                                        <Package
                                            size={15}
                                            className="shrink-0 text-primary"
                                        />
                                        <SelectValue placeholder="انتخاب دسته‌بندی">
                                            {activeCat
                                                ? `${activeCat.name} (${formatPersianNumber(activeCat._count.products)})`
                                                : `همه محصولات (${formatPersianNumber(products.length)})`}
                                        </SelectValue>
                                    </span>
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="ALL">
                                        <span className="flex w-full items-center justify-between gap-3">
                                            <span>همه محصولات</span>
                                            <span className="text-[11px] tabular-nums text-muted-foreground">
                                                ({formatPersianNumber(products.length)})
                                            </span>
                                        </span>
                                    </SelectItem>
                                {categories.map((category) => (
                                    <SelectItem
                                        key={category.id}
                                        value={String(category.id)}
                                    >
                                        <span className="flex w-full items-center justify-between gap-3">
                                            <span>{category.name}</span>
                                            <span className="text-[11px] tabular-nums text-muted-foreground">
                                                (
                                                {formatPersianNumber(
                                                    category._count.products,
                                                )}
                                                )
                                            </span>
                                        </span>
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        </div>

                        <div className="relative min-w-0 flex-1">
                            <Search
                                size={15}
                                className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-muted-foreground"
                            />
                            <Input
                                type="search"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder="جستجو نام محصول یا کد کالا (SKU)..."
                                aria-label="جستجوی محصولات"
                                className="h-11 rounded-xl bg-card pr-9 pl-9 text-base shadow-none md:h-10 md:text-xs"
                            />
                            {searchQuery && (
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon-xs"
                                    aria-label="پاک کردن جستجو"
                                    onClick={() => setSearchQuery("")}
                                    className="absolute top-1/2 left-1.5 -translate-y-1/2 text-muted-foreground"
                                >
                                    <X />
                                </Button>
                            )}
                        </div>
                    </div>

                    {/* Active category header on desktop */}
                    <div className="hidden items-center justify-between border-b border-border/70 pb-2.5 lg:flex">
                        <span className="text-sm font-bold text-foreground">
                            {activeCat ? activeCat.name : "همه محصولات"}
                        </span>
                        <span className="text-xs text-muted-foreground tabular-nums">
                            {formatPersianNumber(visibleProducts.length)} محصول
                        </span>
                    </div>

                    {/* Spacious Product Grid */}
                    <div className="grid auto-rows-max grid-cols-2 content-start items-stretch gap-3 sm:grid-cols-3 sm:gap-4">
                        {visibleProducts.map((product) => {
                            const active = Boolean(selected[product.id]);
                            const wouldExceedLimit =
                                !active && productCount >= productLimit;

                            return (
                                <div
                                    key={product.id}
                                    className={`group relative flex flex-col justify-between rounded-2xl p-2.5 transition-all sm:p-3.5 ${
                                        active
                                            ? "bg-primary/[0.03] ring-2 ring-primary"
                                            : "bg-card ring-1 ring-border/80 hover:ring-primary/45"
                                    }`}
                                >
                                    {active && (
                                        <span
                                            aria-hidden="true"
                                            className="absolute top-2.5 left-2.5 z-10 flex size-5 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-xs"
                                        >
                                            <Check size={12} strokeWidth={3} />
                                        </span>
                                    )}

                                    <div className="flex flex-col items-center text-center">
                                        <div
                                            ref={(el) => {
                                                productImageRefs.current[
                                                    product.id
                                                ] = el;
                                            }}
                                            className="relative flex h-24 w-full items-center justify-center overflow-hidden rounded-xl bg-muted/40 sm:h-28"
                                        >
                                            {product.image_url ? (
                                                <Image
                                                    src={product.image_url}
                                                    alt={product.name}
                                                    fill
                                                    sizes="(max-width: 640px) 44vw, 240px"
                                                    className="object-contain p-2 transition-transform duration-200 group-hover:scale-105"
                                                />
                                            ) : (
                                                <ImageIcon
                                                    size={32}
                                                    strokeWidth={1.35}
                                                    className="text-muted-foreground"
                                                />
                                            )}
                                        </div>

                                        <div className="mt-2.5 w-full px-0.5">
                                            <p className="line-clamp-2 min-h-[2.2rem] text-[11px] font-semibold leading-snug text-foreground sm:text-xs">
                                                {product.name}
                                            </p>
                                            <p className="mt-0.5 truncate font-mono text-[10px] text-muted-foreground">
                                                {product.sku}
                                            </p>
                                        </div>
                                    </div>

                                    <Button
                                        type="button"
                                        size="sm"
                                        variant={active ? "default" : "outline"}
                                        disabled={wouldExceedLimit}
                                        className="mt-3 h-8 w-full px-2 text-[11px] font-semibold sm:h-9 sm:text-xs"
                                        onClick={() => {
                                            if (
                                                !active &&
                                                !wouldExceedLimit
                                            ) {
                                                launchToBox({
                                                    productId: product.id,
                                                    sourceEl:
                                                        productImageRefs
                                                            .current[
                                                            product.id
                                                        ] ?? null,
                                                    imageUrl: product.image_url,
                                                    alt: product.name,
                                                });
                                            }
                                            toggleProduct(product);
                                        }}
                                    >
                                        {active ? (
                                            <>
                                                <Check data-icon="inline-start" />
                                                انتخاب شده
                                            </>
                                        ) : wouldExceedLimit ? (
                                            <>
                                                <span className="sm:hidden">
                                                    ظرفیت تکمیل
                                                </span>
                                                <span className="hidden sm:inline">
                                                    ظرفیت تکمیل است
                                                </span>
                                            </>
                                        ) : (
                                            "افزودن به جعبه"
                                        )}
                                    </Button>
                                </div>
                            );
                        })}

                        {visibleProducts.length === 0 && (
                            <div className="col-span-full rounded-2xl border border-dashed border-border py-12 text-center text-sm text-muted-foreground">
                                محصولی در این دسته موجود نیست.
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Section 3 (Below both sections on desktop): Live Box & Step Confirmation */}
            <div className="hidden rounded-2xl bg-card p-5 ring-1 ring-border/80 lg:block">
                <div className="grid items-center gap-6 lg:grid-cols-[220px_minmax(0,1fr)_auto]">
                    {/* Live open-box drop target */}
                    <div className="rounded-xl bg-muted/35 p-3 ring-1 ring-border/60">
                        <GiftBoxPreview
                            boxCode={boxCode}
                            boxName={box?.name}
                            items={slotItems}
                            interactive
                            compact
                            onRemoveItem={removeProduct}
                        />
                    </div>

                    {/* Selection summary, capacity & chips */}
                    <div className="flex min-w-0 flex-col gap-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                                <span className="text-sm font-bold text-foreground">
                                    {box?.name ?? "جعبه متوسط"} ({boxCode})
                                </span>
                                <span
                                    dir="ltr"
                                    className="rounded-md bg-primary/10 px-2 py-0.5 text-xs font-bold text-primary tabular-nums"
                                >
                                    {productCount} / {productLimit}
                                </span>
                            </div>

                            {productCount > 0 ? (
                                <div className="flex items-baseline gap-2">
                                    <span className="text-xs text-muted-foreground">
                                        جمع کل باکس:
                                    </span>
                                    <span className="text-lg font-black text-primary tabular-nums">
                                        {formatToman(totalPrice)}
                                    </span>
                                </div>
                            ) : (
                                <span className="text-xs text-muted-foreground">
                                    حداقل یک محصول انتخاب کنید
                                </span>
                            )}
                        </div>

                        <Progress
                            value={progress}
                            aria-label="ظرفیت پرشده جعبه"
                            className="h-2"
                        />

                        {selectedProducts.length > 0 ? (
                            <div className="flex flex-wrap gap-2">
                                {selectedProducts.map((product) => (
                                    <div
                                        key={product.id}
                                        className="flex max-w-56 items-center gap-2 rounded-xl bg-muted/45 py-1.5 ps-1.5 pe-2.5 ring-1 ring-border/70"
                                    >
                                        <div className="relative size-8 shrink-0 overflow-hidden rounded-lg bg-card ring-1 ring-border/60">
                                            {product.image_url ? (
                                                <Image
                                                    src={product.image_url}
                                                    alt={product.name}
                                                    fill
                                                    sizes="32px"
                                                    className="object-contain p-0.5"
                                                />
                                            ) : (
                                                <ImageIcon
                                                    size={14}
                                                    className="m-auto mt-2 text-muted-foreground"
                                                />
                                            )}
                                        </div>
                                        <span className="truncate text-xs font-medium text-foreground">
                                            {product.name}
                                        </span>
                                        <button
                                            type="button"
                                            aria-label={`حذف ${product.name}`}
                                            onClick={() =>
                                                removeProduct(product.id)
                                            }
                                            className="flex size-5 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-primary/10 hover:text-primary"
                                        >
                                            <X size={13} />
                                        </button>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <p className="text-xs text-muted-foreground">
                                محصولات انتخاب‌شده این‌جا نمایش داده می‌شوند و با
                                انیمیشن داخل جعبه قرار می‌گیرند.
                            </p>
                        )}

                        {productCount > productLimit && (
                            <p className="text-xs font-medium text-primary">
                                تعداد محصولات بیشتر از ظرفیت جعبه است؛ یک یا چند
                                محصول را حذف کنید.
                            </p>
                        )}
                    </div>

                    {/* Ordered step actions */}
                    <div className="flex min-w-48 flex-col gap-2">
                        <Button
                            type="button"
                            size="lg"
                            disabled={
                                productCount === 0 ||
                                productCount > productLimit
                            }
                            onClick={onNext}
                            className="h-11 w-full gap-2 text-xs font-bold"
                        >
                            <span>بررسی و انتخاب گرید</span>
                            <ArrowLeft size={15} />
                        </Button>
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={onBack}
                            className="h-9 w-full gap-1.5 text-xs font-semibold"
                        >
                            <ArrowRight size={14} />
                            <span>بازگشت به اندازه جعبه</span>
                        </Button>
                    </div>
                </div>
            </div>
        </section>
    );
}

"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Image from "next/image";
import {
    Check,
    ChevronDown,
    ChevronLeft,
    ChevronRight,
    Filter,
    ImageIcon,
    Link2,
    MoreHorizontal,
    Pencil,
    Plus,
    Power,
    Search,
    Trash2,
    X,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState, type Dispatch, type SetStateAction } from "react";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import {
    imageUrlSchema,
    isValidProductImageUrl,
    type AdminCategoryRow,
    type AdminProductRow,
} from "@/features/admin/catalog-types";
import { formatPersianNumber } from "@/features/admin/constants";
import { formatProductPrice, formatToman } from "@/features/gift-configurator/pricing";

const PAGE_SIZE_OPTIONS = [10, 20, 50] as const;

const productFormSchema = z.object({
    name: z
        .string()
        .trim()
        .min(2, "نام محصول حداقل ۲ کاراکتر باشد")
        .max(255),
    sku: z
        .string()
        .trim()
        .min(2, "کد کالا (SKU) حداقل ۲ کاراکتر باشد")
        .max(100),
    categoryId: z.string().min(1, "دسته‌بندی را انتخاب کنید"),
    price: z
        .string()
        .trim()
        .refine(
            (val) => val !== "" && /^\d+$/.test(val) && Number(val) <= 2000000000,
            "قیمت باید عدد صحیح غیرمنفی (به تومان) باشد",
        ),
    imageUrl: imageUrlSchema,
    description: z.string().trim().max(5000),
    isActive: z.boolean(),
});

type ProductFormValues = z.infer<typeof productFormSchema>;

export function ProductsTab({
    products,
    categories,
    canManageCatalog,
    canManagePrices,
    onProductsChange,
    onCategoriesSync,
}: {
    products: AdminProductRow[];
    categories: AdminCategoryRow[];
    canManageCatalog: boolean;
    canManagePrices: boolean;
    onProductsChange: Dispatch<SetStateAction<AdminProductRow[]>>;
    onCategoriesSync: Dispatch<SetStateAction<AdminCategoryRow[]>>;
}) {
    const router = useRouter();
    const canEditProductDetails = canManageCatalog || canManagePrices;
    const [searchQuery, setSearchQuery] = useState("");
    const [categoryFilterId, setCategoryFilterId] = useState<number | null>(
        null,
    );
    const [currentPage, setCurrentPage] = useState(1);
    const [pageSize, setPageSize] = useState<number>(10);
    const [actionError, setActionError] = useState<string | null>(null);
    const [actionSuccess, setActionSuccess] = useState<string | null>(null);

    const [formOpen, setFormOpen] = useState(false);
    const [editingProduct, setEditingProduct] =
        useState<AdminProductRow | null>(null);
    const [previewErrorUrl, setPreviewErrorUrl] = useState<string | null>(null);

    const [editingPriceId, setEditingPriceId] = useState<number | null>(null);
    const [priceDraft, setPriceDraft] = useState("");
    const [savingPriceId, setSavingPriceId] = useState<number | null>(null);

    const [deleteTarget, setDeleteTarget] = useState<AdminProductRow | null>(
        null,
    );
    const [deleting, setDeleting] = useState(false);

    const form = useForm<ProductFormValues>({
        resolver: zodResolver(productFormSchema),
        defaultValues: {
            name: "",
            sku: "",
            categoryId: String(categories[0]?.id ?? ""),
            price: "0",
            imageUrl: "",
            description: "",
            isActive: true,
        },
    });

    const watchedImageUrl = form.watch("imageUrl");
    const watchedPrice = form.watch("price");
    const hasValidPreviewUrl =
        isValidProductImageUrl(watchedImageUrl) &&
        previewErrorUrl !== watchedImageUrl.trim();

    const filteredProducts = useMemo(() => {
        const needle = searchQuery.trim().toLowerCase();
        return products.filter((item) => {
            if (categoryFilterId && item.category_id !== categoryFilterId) {
                return false;
            }
            if (!needle) return true;
            return (
                item.name.toLowerCase().includes(needle) ||
                item.sku.toLowerCase().includes(needle) ||
                item.category_name.toLowerCase().includes(needle)
            );
        });
    }, [products, searchQuery, categoryFilterId]);

    const totalPages = Math.max(
        1,
        Math.ceil(filteredProducts.length / pageSize),
    );
    const safePage = Math.min(currentPage, totalPages);
    const pageStartIndex = (safePage - 1) * pageSize;
    const paginatedProducts = filteredProducts.slice(
        pageStartIndex,
        pageStartIndex + pageSize,
    );

    const activeFilterCategoryName =
        categories.find((c) => c.id === categoryFilterId)?.name ?? null;

    function openCreateDialog() {
        setActionError(null);
        setActionSuccess(null);
        setEditingProduct(null);
        setPreviewErrorUrl(null);
        form.reset({
            name: "",
            sku: "",
            categoryId: String(categories[0]?.id ?? ""),
            price: "0",
            imageUrl: "",
            description: "",
            isActive: true,
        });
        setFormOpen(true);
    }

    function openEditDialog(product: AdminProductRow) {
        setActionError(null);
        setActionSuccess(null);
        setEditingProduct(product);
        setPreviewErrorUrl(null);
        form.reset({
            name: product.name,
            sku: product.sku,
            categoryId: String(product.category_id),
            price: String(product.price),
            imageUrl: product.image_url ?? "",
            description: product.description ?? "",
            isActive: product.is_active,
        });
        setFormOpen(true);
    }

    async function handleFormSubmit(values: ProductFormValues) {
        setActionError(null);
        setActionSuccess(null);

        const payload = {
            name: values.name,
            sku: values.sku,
            category_id: Number(values.categoryId),
            price: Number(values.price),
            image_url: values.imageUrl.trim() || null,
            description: values.description.trim() || null,
            is_active: values.isActive,
        };

        try {
            const url = editingProduct
                ? `/api/admin/products/${editingProduct.id}`
                : "/api/admin/products";
            const method = editingProduct ? "PATCH" : "POST";

            const response = await fetch(url, {
                method,
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
            });

            const result = (await response.json().catch(() => null)) as {
                product?: AdminProductRow;
                error?: string;
            } | null;

            if (!response.ok || !result?.product) {
                form.setError("root", {
                    message: result?.error ?? "ذخیره اطلاعات محصول انجام نشد.",
                });
                return;
            }

            const savedProduct = result.product;

            if (editingProduct) {
                const oldCategoryId = editingProduct.category_id;
                const newCategoryId = savedProduct.category_id;

                onProductsChange((prev) =>
                    prev.map((item) =>
                        item.id === savedProduct.id ? savedProduct : item,
                    ),
                );

                if (oldCategoryId !== newCategoryId) {
                    onCategoriesSync((prev) =>
                        prev.map((cat) => {
                            if (cat.id === oldCategoryId) {
                                return {
                                    ...cat,
                                    productCount: Math.max(
                                        0,
                                        cat.productCount - 1,
                                    ),
                                };
                            }
                            if (cat.id === newCategoryId) {
                                return {
                                    ...cat,
                                    productCount: cat.productCount + 1,
                                };
                            }
                            return cat;
                        }),
                    );
                }
                setActionSuccess(`محصول «${savedProduct.name}» به‌روزرسانی شد.`);
            } else {
                onProductsChange((prev) => [...prev, savedProduct]);
                onCategoriesSync((prev) =>
                    prev.map((cat) =>
                        cat.id === savedProduct.category_id
                            ? { ...cat, productCount: cat.productCount + 1 }
                            : cat,
                    ),
                );
                setActionSuccess(`محصول «${savedProduct.name}» با موفقیت اضافه شد.`);
            }

            setFormOpen(false);
            setEditingProduct(null);
            router.refresh();
        } catch {
            form.setError("root", { message: "خطا در ارتباط با سرور." });
        }
    }

    async function handleSaveInlinePrice(product: AdminProductRow) {
        const trimmed = priceDraft.trim();
        if (!/^\d+$/.test(trimmed)) {
            setActionError("قیمت باید فقط شامل عدد صحیح (تومان) باشد.");
            return;
        }

        const nextPrice = Number(trimmed);
        if (nextPrice > 2000000000) {
            setActionError("مبلغ واردشده بیش از حد مجاز است.");
            return;
        }

        setActionError(null);
        setActionSuccess(null);
        setSavingPriceId(product.id);

        try {
            const response = await fetch(`/api/admin/products/${product.id}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ price: nextPrice }),
            });

            const result = (await response.json().catch(() => null)) as {
                product?: AdminProductRow;
                error?: string;
            } | null;

            if (!response.ok || !result?.product) {
                setActionError(result?.error ?? "به‌روزرسانی قیمت انجام نشد.");
                return;
            }

            onProductsChange((prev) =>
                prev.map((item) =>
                    item.id === product.id ? result.product! : item,
                ),
            );
            setEditingPriceId(null);
            setActionSuccess(`قیمت «${product.name}» ذخیره شد.`);
            router.refresh();
        } catch {
            setActionError("خطا در ارتباط با سرور.");
        } finally {
            setSavingPriceId(null);
        }
    }

    async function handleToggleActive(product: AdminProductRow) {
        setActionError(null);
        setActionSuccess(null);

        try {
            const response = await fetch(`/api/admin/products/${product.id}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ is_active: !product.is_active }),
            });

            const result = (await response.json().catch(() => null)) as {
                product?: AdminProductRow;
                error?: string;
            } | null;

            if (!response.ok || !result?.product) {
                setActionError(result?.error ?? "تغییر وضعیت محصول انجام نشد.");
                return;
            }

            onProductsChange((prev) =>
                prev.map((item) =>
                    item.id === product.id ? result.product! : item,
                ),
            );
            router.refresh();
        } catch {
            setActionError("خطا در ارتباط با سرور.");
        }
    }

    async function handleConfirmDelete() {
        if (!deleteTarget) return;
        setDeleting(true);
        setActionError(null);
        setActionSuccess(null);

        try {
            const response = await fetch(
                `/api/admin/products/${deleteTarget.id}`,
                { method: "DELETE" },
            );

            const result = (await response.json().catch(() => null)) as {
                error?: string;
            } | null;

            if (!response.ok) {
                setActionError(result?.error ?? "حذف محصول انجام نشد.");
                setDeleteTarget(null);
                return;
            }

            onProductsChange((prev) =>
                prev.filter((item) => item.id !== deleteTarget.id),
            );
            onCategoriesSync((prev) =>
                prev.map((cat) =>
                    cat.id === deleteTarget.category_id
                        ? {
                              ...cat,
                              productCount: Math.max(0, cat.productCount - 1),
                          }
                        : cat,
                ),
            );
            setActionSuccess(`محصول «${deleteTarget.name}» حذف شد.`);
            setDeleteTarget(null);
            router.refresh();
        } catch {
            setActionError("خطا در ارتباط با سرور.");
        } finally {
            setDeleting(false);
        }
    }

    return (
        <div className="flex flex-col gap-4">
            {/* Search & Filters */}
            <Card size="sm" className="py-4">
                <CardContent className="flex flex-col gap-3 px-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex flex-1 flex-wrap items-center gap-2">
                        <div className="relative w-full min-w-0 sm:max-w-xs">
                            <Search
                                size={15}
                                className="pointer-events-none absolute right-3 top-2.5 text-muted-foreground"
                            />
                            <Input
                                value={searchQuery}
                                onChange={(e) => {
                                    setSearchQuery(e.target.value);
                                    setCurrentPage(1);
                                }}
                                placeholder="جستجو نام محصول یا کد کالا (SKU)..."
                                className="h-9 bg-muted/50 pr-9 pl-8 text-xs shadow-none"
                            />
                            {searchQuery && (
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon-xs"
                                    aria-label="پاک کردن جستجو"
                                    onClick={() => {
                                        setSearchQuery("");
                                        setCurrentPage(1);
                                    }}
                                    className="absolute left-1.5 top-1.5 text-muted-foreground"
                                >
                                    <X />
                                </Button>
                            )}
                        </div>

                        <DropdownMenu>
                            <DropdownMenuTrigger
                                render={
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        className="h-9 gap-1.5 text-xs"
                                    />
                                }
                            >
                                <Filter size={13} />
                                <span>
                                    دسته‌بندی:{" "}
                                    {activeFilterCategoryName ?? "همه"}
                                </span>
                                <ChevronDown size={13} />
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="start" className="w-52">
                                <DropdownMenuItem
                                    onClick={() => {
                                        setCategoryFilterId(null);
                                        setCurrentPage(1);
                                    }}
                                >
                                    همه دسته‌بندی‌ها
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                                {categories.map((cat) => (
                                    <DropdownMenuItem
                                        key={cat.id}
                                        onClick={() => {
                                            setCategoryFilterId(cat.id);
                                            setCurrentPage(1);
                                        }}
                                    >
                                        {cat.name}
                                    </DropdownMenuItem>
                                ))}
                            </DropdownMenuContent>
                        </DropdownMenu>

                        {(searchQuery || categoryFilterId) && (
                            <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={() => {
                                    setSearchQuery("");
                                    setCategoryFilterId(null);
                                    setCurrentPage(1);
                                }}
                                className="h-9 gap-1 text-xs text-destructive"
                            >
                                <X size={14} />
                                پاک کردن
                            </Button>
                        )}
                    </div>

                    {canManageCatalog && (
                        <Button
                            type="button"
                            size="sm"
                            disabled={categories.length === 0}
                            onClick={openCreateDialog}
                            className="gap-1.5 text-xs font-bold"
                        >
                            <Plus size={15} />
                            افزودن محصول جدید
                        </Button>
                    )}
                </CardContent>
            </Card>

            {actionError && (
                <p
                    role="alert"
                    className="rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-2.5 text-xs text-destructive"
                >
                    {actionError}
                </p>
            )}

            {actionSuccess && (
                <p
                    role="status"
                    className="rounded-lg border border-success/30 bg-success/10 px-4 py-2.5 text-xs font-semibold text-success"
                >
                    {actionSuccess}
                </p>
            )}

            <Card className="py-3">
                <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 px-4 pb-2">
                    <CardTitle className="text-base font-bold">
                        فهرست محصولات و قیمت‌ها
                    </CardTitle>

                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <span>تعداد در صفحه:</span>
                        <DropdownMenu>
                            <DropdownMenuTrigger
                                render={
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="xs"
                                        className="gap-1 text-xs"
                                    />
                                }
                            >
                                <span>{formatPersianNumber(pageSize)}</span>
                                <ChevronDown size={12} />
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-28">
                                {PAGE_SIZE_OPTIONS.map((sizeOpt) => (
                                    <DropdownMenuItem
                                        key={sizeOpt}
                                        onClick={() => {
                                            setPageSize(sizeOpt);
                                            setCurrentPage(1);
                                        }}
                                    >
                                        {formatPersianNumber(sizeOpt)} محصول
                                    </DropdownMenuItem>
                                ))}
                            </DropdownMenuContent>
                        </DropdownMenu>
                    </div>
                </CardHeader>
                <CardContent className="px-2 sm:px-4">
                    {/* Mobile Card List */}
                    <div className="flex flex-col gap-2.5 md:hidden">
                        {paginatedProducts.length > 0 ? (
                            paginatedProducts.map((product) => (
                                <div
                                    key={`m-${product.id}`}
                                    className="flex flex-col gap-2.5 rounded-xl border border-border bg-card p-3"
                                >
                                    <div className="flex items-start gap-3">
                                        <div className="relative flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border bg-muted/40">
                                            {product.image_url &&
                                            isValidProductImageUrl(
                                                product.image_url,
                                            ) ? (
                                                <Image
                                                    src={product.image_url}
                                                    alt={product.name}
                                                    fill
                                                    sizes="48px"
                                                    className="object-contain p-1"
                                                />
                                            ) : (
                                                <ImageIcon
                                                    size={18}
                                                    className="text-muted-foreground"
                                                />
                                            )}
                                        </div>
                                        <div className="min-w-0 flex-1">
                                            <p className="line-clamp-2 text-xs font-bold text-foreground">
                                                {product.name}
                                            </p>
                                            <p
                                                dir="ltr"
                                                className="mt-0.5 text-right font-mono text-[11px] text-muted-foreground"
                                            >
                                                {product.sku}
                                            </p>
                                        </div>
                                    </div>

                                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-2">
                                        <div className="flex items-center gap-1.5">
                                            <Badge
                                                variant="secondary"
                                                className="text-[11px]"
                                            >
                                                {product.category_name}
                                            </Badge>
                                            <Badge
                                                variant="outline"
                                                className={`text-[11px] ${
                                                    product.is_active
                                                        ? "border-success/30 bg-success/15 text-success"
                                                        : "border-destructive/30 bg-destructive/10 text-destructive"
                                                }`}
                                            >
                                                {product.is_active
                                                    ? "فعال"
                                                    : "غیرفعال"}
                                            </Badge>
                                        </div>
                                        <span className="text-xs font-bold text-primary tabular-nums">
                                            {formatProductPrice(product.price)}
                                        </span>
                                    </div>

                                    {canEditProductDetails && (
                                        <div className="flex items-center gap-2">
                                            <Button
                                                type="button"
                                                variant="outline"
                                                size="sm"
                                                onClick={() =>
                                                    openEditDialog(product)
                                                }
                                                className="h-9 flex-1 gap-1.5 text-xs"
                                            >
                                                <Pencil size={13} />
                                                ویرایش
                                            </Button>
                                            {canManageCatalog && (
                                                <Button
                                                    type="button"
                                                    variant="ghost"
                                                    size="sm"
                                                    onClick={() =>
                                                        setDeleteTarget(product)
                                                    }
                                                    className="h-9 gap-1 text-xs text-destructive"
                                                >
                                                    <Trash2 size={14} />
                                                    حذف
                                                </Button>
                                            )}
                                        </div>
                                    )}
                                </div>
                            ))
                        ) : (
                            <p className="py-8 text-center text-xs text-muted-foreground">
                                محصولی مطابق فیلترها پیدا نشد.
                            </p>
                        )}
                    </div>

                    {/* Desktop Table */}
                    <div className="hidden md:block">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>تصویر</TableHead>
                                <TableHead>نام محصول و کد کالا</TableHead>
                                <TableHead>دسته‌بندی</TableHead>
                                <TableHead>قیمت (تومان)</TableHead>
                                <TableHead>وضعیت</TableHead>
                                {canEditProductDetails && (
                                    <TableHead className="text-left">
                                        عملیات
                                    </TableHead>
                                )}
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {paginatedProducts.length > 0 ? (
                                paginatedProducts.map((product) => {
                                    const isEditingPrice =
                                        canManagePrices &&
                                        editingPriceId === product.id;

                                    return (
                                        <TableRow key={product.id}>
                                            <TableCell>
                                                <div className="relative flex size-10 items-center justify-center overflow-hidden rounded-lg border border-border bg-muted/40">
                                                    {product.image_url &&
                                                    isValidProductImageUrl(
                                                        product.image_url,
                                                    ) ? (
                                                        <Image
                                                            src={
                                                                product.image_url
                                                            }
                                                            alt={product.name}
                                                            fill
                                                            sizes="40px"
                                                            className="object-contain p-0.5"
                                                        />
                                                    ) : (
                                                        <ImageIcon
                                                            size={18}
                                                            className="text-muted-foreground"
                                                        />
                                                    )}
                                                </div>
                                            </TableCell>

                                            <TableCell className="max-w-64">
                                                <p className="truncate font-semibold text-foreground">
                                                    {product.name}
                                                </p>
                                                <p
                                                    dir="ltr"
                                                    className="text-right font-mono text-[10px] text-muted-foreground"
                                                >
                                                    {product.sku}
                                                </p>
                                                {product.description && (
                                                    <p className="mt-0.5 line-clamp-1 text-[10px] text-muted-foreground">
                                                        {product.description}
                                                    </p>
                                                )}
                                            </TableCell>

                                            <TableCell>
                                                <Badge
                                                    variant="secondary"
                                                    className="text-[10px]"
                                                >
                                                    {product.category_name}
                                                </Badge>
                                            </TableCell>

                                            <TableCell>
                                                {isEditingPrice ? (
                                                    <div className="flex items-center gap-1">
                                                        <Input
                                                            dir="ltr"
                                                            inputMode="numeric"
                                                            value={priceDraft}
                                                            onChange={(e) =>
                                                                setPriceDraft(
                                                                    e.target
                                                                        .value,
                                                                )
                                                            }
                                                            onKeyDown={(e) => {
                                                                if (
                                                                    e.key ===
                                                                    "Enter"
                                                                ) {
                                                                    e.preventDefault();
                                                                    void handleSaveInlinePrice(
                                                                        product,
                                                                    );
                                                                }
                                                                if (
                                                                    e.key ===
                                                                    "Escape"
                                                                ) {
                                                                    setEditingPriceId(
                                                                        null,
                                                                    );
                                                                }
                                                            }}
                                                            className="h-7 w-28 text-left font-mono text-xs"
                                                        />
                                                        <Button
                                                            type="button"
                                                            size="icon-xs"
                                                            disabled={
                                                                savingPriceId ===
                                                                product.id
                                                            }
                                                            onClick={() =>
                                                                handleSaveInlinePrice(
                                                                    product,
                                                                )
                                                            }
                                                            aria-label="ذخیره قیمت"
                                                        >
                                                            <Check />
                                                        </Button>
                                                        <Button
                                                            type="button"
                                                            variant="ghost"
                                                            size="icon-xs"
                                                            onClick={() =>
                                                                setEditingPriceId(
                                                                    null,
                                                                )
                                                            }
                                                            aria-label="انصراف"
                                                        >
                                                            <X />
                                                        </Button>
                                                    </div>
                                                ) : canManagePrices ? (
                                                    <Button
                                                        type="button"
                                                        variant="ghost"
                                                        size="xs"
                                                        onClick={() => {
                                                            setEditingPriceId(
                                                                product.id,
                                                            );
                                                            setPriceDraft(
                                                                String(
                                                                    product.price,
                                                                ),
                                                            );
                                                        }}
                                                        className="gap-1.5 px-2 text-xs font-bold text-primary tabular-nums"
                                                    >
                                                        <span>
                                                            {formatProductPrice(
                                                                product.price,
                                                            )}
                                                        </span>
                                                        <Pencil size={11} />
                                                    </Button>
                                                ) : (
                                                    <span className="text-xs font-bold text-primary tabular-nums">
                                                        {formatProductPrice(
                                                            product.price,
                                                        )}
                                                    </span>
                                                )}
                                            </TableCell>

                                            <TableCell>
                                                <Badge
                                                    variant="outline"
                                                    className={`text-[10px] ${
                                                        product.is_active
                                                            ? "border-success/30 bg-success/15 text-success"
                                                            : "border-destructive/30 bg-destructive/10 text-destructive"
                                                    }`}
                                                >
                                                    {product.is_active
                                                        ? "فعال"
                                                        : "غیرفعال"}
                                                </Badge>
                                            </TableCell>

                                            {canEditProductDetails && (
                                                <TableCell className="text-left">
                                                    <div className="flex items-center justify-end gap-1">
                                                        <Button
                                                            type="button"
                                                            variant="outline"
                                                            size="xs"
                                                            onClick={() =>
                                                                openEditDialog(
                                                                    product,
                                                                )
                                                            }
                                                            className="gap-1 text-[11px]"
                                                        >
                                                            <Pencil size={12} />
                                                            ویرایش
                                                        </Button>

                                                        <DropdownMenu>
                                                            <DropdownMenuTrigger
                                                                render={
                                                                    <Button
                                                                        type="button"
                                                                        variant="ghost"
                                                                        size="icon-xs"
                                                                        aria-label="عملیات بیشتر"
                                                                    />
                                                                }
                                                            >
                                                                <MoreHorizontal
                                                                    size={15}
                                                                />
                                                            </DropdownMenuTrigger>
                                                            <DropdownMenuContent align="end">
                                                                <DropdownMenuItem
                                                                    onClick={() =>
                                                                        openEditDialog(
                                                                            product,
                                                                        )
                                                                    }
                                                                >
                                                                    <Pencil />
                                                                    <span>
                                                                        ویرایش
                                                                        کامل
                                                                    </span>
                                                                </DropdownMenuItem>
                                                                <DropdownMenuItem
                                                                    onClick={() =>
                                                                        handleToggleActive(
                                                                            product,
                                                                        )
                                                                    }
                                                                >
                                                                    <Power />
                                                                    <span>
                                                                        {product.is_active
                                                                            ? "غیرفعال‌سازی"
                                                                            : "فعال‌سازی"}
                                                                    </span>
                                                                </DropdownMenuItem>
                                                                {canManageCatalog && (
                                                                    <>
                                                                        <DropdownMenuSeparator />
                                                                        <DropdownMenuItem
                                                                            variant="destructive"
                                                                            onClick={() =>
                                                                                setDeleteTarget(
                                                                                    product,
                                                                                )
                                                                            }
                                                                        >
                                                                            <Trash2 />
                                                                            <span>
                                                                                حذف
                                                                                محصول
                                                                            </span>
                                                                        </DropdownMenuItem>
                                                                    </>
                                                                )}
                                                            </DropdownMenuContent>
                                                        </DropdownMenu>
                                                    </div>
                                                </TableCell>
                                            )}
                                        </TableRow>
                                    );
                                })
                            ) : (
                                <TableRow>
                                    <TableCell
                                        colSpan={canEditProductDetails ? 6 : 5}
                                        className="py-12 text-center text-xs text-muted-foreground"
                                    >
                                        محصولی مطابق با جستجوی شما پیدا نشد.
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                    </div>

                    {/* Pagination Bar */}
                    {filteredProducts.length > 0 && (
                        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border px-2 pt-3 text-xs">
                            <p className="text-muted-foreground tabular-nums">
                                نمایش{" "}
                                {formatPersianNumber(pageStartIndex + 1)} تا{" "}
                                {formatPersianNumber(
                                    Math.min(
                                        pageStartIndex + pageSize,
                                        filteredProducts.length,
                                    ),
                                )}{" "}
                                از{" "}
                                {formatPersianNumber(filteredProducts.length)}{" "}
                                محصول
                            </p>

                            <div className="flex items-center gap-1">
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="xs"
                                    disabled={safePage <= 1}
                                    onClick={() =>
                                        setCurrentPage(
                                            Math.max(1, safePage - 1),
                                        )
                                    }
                                    className="gap-1"
                                >
                                    <ChevronRight size={13} />
                                    قبلی
                                </Button>

                                {Array.from(
                                    { length: totalPages },
                                    (_, i) => i + 1,
                                ).map((pageNum) => (
                                    <Button
                                        key={pageNum}
                                        type="button"
                                        variant={
                                            pageNum === safePage
                                                ? "default"
                                                : "outline"
                                        }
                                        size="xs"
                                        onClick={() => setCurrentPage(pageNum)}
                                        className="min-w-7 tabular-nums"
                                    >
                                        {formatPersianNumber(pageNum)}
                                    </Button>
                                ))}

                                <Button
                                    type="button"
                                    variant="outline"
                                    size="xs"
                                    disabled={safePage >= totalPages}
                                    onClick={() =>
                                        setCurrentPage(
                                            Math.min(totalPages, safePage + 1),
                                        )
                                    }
                                    className="gap-1"
                                >
                                    بعدی
                                    <ChevronLeft size={13} />
                                </Button>
                            </div>
                        </div>
                    )}
                </CardContent>
            </Card>

            {/* Add / Edit Product Dialog (URL-only image input) */}
            <Dialog
                open={formOpen}
                onOpenChange={(open) => {
                    setFormOpen(open);
                    if (!open) setEditingProduct(null);
                }}
            >
                <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-xl">
                    <DialogHeader>
                        <DialogTitle className="text-base font-bold">
                            {editingProduct
                                ? `ویرایش محصول «${editingProduct.name}»`
                                : "افزودن محصول جدید"}
                        </DialogTitle>
                        <DialogDescription className="text-xs">
                            اطلاعات محصول، قیمت (به تومان) و لینک مستقیم تصویر
                            (URL) را وارد کنید.
                        </DialogDescription>
                    </DialogHeader>

                    <form
                        onSubmit={form.handleSubmit(handleFormSubmit)}
                        className="flex flex-col gap-4"
                    >
                        <div className="grid gap-3 sm:grid-cols-2">
                            <label className="flex flex-col gap-1 text-xs font-semibold">
                                <span>
                                    نام محصول{" "}
                                    <span className="text-primary">*</span>
                                </span>
                                <Input
                                    className="h-9 text-xs"
                                    placeholder="مثال: پاور بانک تسکو TP1002"
                                    {...form.register("name")}
                                />
                                {form.formState.errors.name && (
                                    <span className="font-normal text-destructive">
                                        {form.formState.errors.name.message}
                                    </span>
                                )}
                            </label>

                            <label className="flex flex-col gap-1 text-xs font-semibold">
                                <span>
                                    کد کالا (SKU){" "}
                                    <span className="text-primary">*</span>
                                </span>
                                <Input
                                    dir="ltr"
                                    className="h-9 text-left font-mono text-xs"
                                    placeholder="32010010167"
                                    {...form.register("sku")}
                                />
                                {form.formState.errors.sku && (
                                    <span className="font-normal text-destructive">
                                        {form.formState.errors.sku.message}
                                    </span>
                                )}
                            </label>

                            <label className="flex flex-col gap-1 text-xs font-semibold">
                                <span>
                                    دسته‌بندی{" "}
                                    <span className="text-primary">*</span>
                                </span>
                                <Controller
                                    control={form.control}
                                    name="categoryId"
                                    render={({ field }) => {
                                        const selectedCat = categories.find(
                                            (cat) =>
                                                String(cat.id) ===
                                                String(field.value),
                                        );
                                        const categoryItems = categories.map(
                                            (cat) => ({
                                                value: String(cat.id),
                                                label: cat.name,
                                            }),
                                        );
                                        return (
                                            <Select
                                                value={
                                                    field.value
                                                        ? String(field.value)
                                                        : ""
                                                }
                                                items={categoryItems}
                                                onValueChange={(val) => {
                                                    if (val)
                                                        field.onChange(val);
                                                }}
                                            >
                                                <SelectTrigger className="h-9 w-full text-xs">
                                                    <SelectValue placeholder="انتخاب دسته‌بندی">
                                                        {selectedCat?.name}
                                                    </SelectValue>
                                                </SelectTrigger>
                                                <SelectContent>
                                                    {categoryItems.map(
                                                        (item) => (
                                                            <SelectItem
                                                                key={item.value}
                                                                value={
                                                                    item.value
                                                                }
                                                            >
                                                                {item.label}
                                                            </SelectItem>
                                                        ),
                                                    )}
                                                </SelectContent>
                                            </Select>
                                        );
                                    }}
                                />
                                {form.formState.errors.categoryId && (
                                    <span className="font-normal text-destructive">
                                        {
                                            form.formState.errors.categoryId
                                                .message
                                        }
                                    </span>
                                )}
                            </label>

                            <label className="flex flex-col gap-1 text-xs font-semibold">
                                <span>
                                    قیمت (تومان){" "}
                                    <span className="text-primary">*</span>
                                </span>
                                <Input
                                    dir="ltr"
                                    inputMode="numeric"
                                    className="h-9 text-left font-mono text-xs"
                                    placeholder="0"
                                    {...form.register("price")}
                                />
                                <span className="text-[10px] font-normal text-muted-foreground tabular-nums">
                                    {/^\d+$/.test(watchedPrice.trim())
                                        ? Number(watchedPrice.trim()) === 0
                                            ? "توافقی (۰ تومان)"
                                            : formatToman(
                                                  Number(watchedPrice.trim()),
                                              )
                                        : "عدد صحیح وارد کنید"}
                                </span>
                                {form.formState.errors.price && (
                                    <span className="font-normal text-destructive">
                                        {form.formState.errors.price.message}
                                    </span>
                                )}
                            </label>
                        </div>

                        {/* Image URL input (no file upload) + safe preview */}
                        <div className="flex flex-col gap-2 rounded-lg border border-border bg-muted/20 p-3">
                            <label className="flex flex-col gap-1 text-xs font-semibold">
                                <span className="flex items-center gap-1.5">
                                    <Link2
                                        size={14}
                                        className="text-primary"
                                    />
                                    آدرس اینترنتی تصویر محصول (Image URL)
                                </span>
                                <Input
                                    dir="ltr"
                                    type="url"
                                    placeholder="https://example.com/product.png"
                                    className="h-9 bg-card text-left font-mono text-xs"
                                    {...form.register("imageUrl", {
                                        onChange: () =>
                                            setPreviewErrorUrl(null),
                                    })}
                                />
                                {form.formState.errors.imageUrl && (
                                    <span className="font-normal text-destructive">
                                        {form.formState.errors.imageUrl.message}
                                    </span>
                                )}
                            </label>

                            <div className="flex items-center gap-3">
                                <div className="relative flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border bg-card">
                                    {hasValidPreviewUrl ? (
                                        <Image
                                            src={watchedImageUrl.trim()}
                                            alt="پیش‌نمایش تصویر محصول"
                                            fill
                                            sizes="56px"
                                            className="object-contain p-1"
                                            onError={() =>
                                                setPreviewErrorUrl(
                                                    watchedImageUrl.trim(),
                                                )
                                            }
                                        />
                                    ) : (
                                        <ImageIcon
                                            size={22}
                                            className="text-muted-foreground"
                                        />
                                    )}
                                </div>
                                <p className="text-[11px] text-muted-foreground">
                                    فقط لینک مستقیم تصویر (URL) ذخیره می‌شود؛
                                    امکان آپلود فایل تصویر وجود ندارد.
                                </p>
                            </div>
                        </div>

                        <label className="flex flex-col gap-1 text-xs font-semibold">
                            توضیحات محصول
                            <Textarea
                                placeholder="مشخصات کوتاه محصول..."
                                className="min-h-20 text-xs"
                                {...form.register("description")}
                            />
                        </label>

                        <Controller
                            control={form.control}
                            name="isActive"
                            render={({ field }) => (
                                <label className="flex cursor-pointer items-center gap-2 text-xs font-medium">
                                    <Checkbox
                                        checked={field.value}
                                        onCheckedChange={(checked) =>
                                            field.onChange(checked === true)
                                        }
                                    />
                                    <span>
                                        محصول فعال و قابل انتخاب در صفحه مشتریان
                                        باشد
                                    </span>
                                </label>
                            )}
                        />

                        {form.formState.errors.root && (
                            <p
                                role="alert"
                                className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive"
                            >
                                {form.formState.errors.root.message}
                            </p>
                        )}

                        <DialogFooter>
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setFormOpen(false)}
                            >
                                انصراف
                            </Button>
                            <Button
                                type="submit"
                                disabled={form.formState.isSubmitting}
                            >
                                {form.formState.isSubmitting
                                    ? "در حال ذخیره..."
                                    : editingProduct
                                      ? "ذخیره تغییرات"
                                      : "ثبت محصول"}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* Delete Confirmation Dialog */}
            <Dialog
                open={Boolean(deleteTarget)}
                onOpenChange={(open) => {
                    if (!open) setDeleteTarget(null);
                }}
            >
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle className="text-base font-bold text-destructive">
                            تایید حذف محصول
                        </DialogTitle>
                        <DialogDescription className="text-xs">
                            آیا از حذف محصول «{deleteTarget?.name}» اطمینان
                            دارید؟ در صورت استفاده شدن این محصول در درخواست‌های
                            قبلی، امکان حذف وجود نخواهد داشت.
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => setDeleteTarget(null)}
                        >
                            انصراف
                        </Button>
                        <Button
                            type="button"
                            variant="destructive"
                            disabled={deleting}
                            onClick={handleConfirmDelete}
                        >
                            {deleting ? "در حال حذف..." : "بله، حذف شود"}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}

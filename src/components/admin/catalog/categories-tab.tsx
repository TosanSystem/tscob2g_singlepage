"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { MoreHorizontal, Pencil, Plus, Power, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type Dispatch, type SetStateAction } from "react";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import type {
    AdminCategoryRow,
    AdminProductRow,
} from "@/features/admin/catalog-types";
import { formatPersianNumber } from "@/features/admin/constants";

const categoryFormSchema = z.object({
    name: z
        .string()
        .trim()
        .min(2, "نام دسته‌بندی حداقل ۲ کاراکتر باشد")
        .max(150),
    slug: z
        .string()
        .trim()
        .min(2, "اسلاگ حداقل ۲ کاراکتر باشد")
        .max(160)
        .regex(
            /^[a-z0-9-]+$/,
            "اسلاگ فقط می‌تواند شامل حروف کوچک انگلیسی، عدد و خط تیره (-) باشد",
        ),
    description: z.string().trim().max(2000),
    isActive: z.boolean(),
});

type CategoryFormValues = z.infer<typeof categoryFormSchema>;

export function CategoriesTab({
    categories,
    onCategoriesChange,
    onProductsChange,
}: {
    categories: AdminCategoryRow[];
    onCategoriesChange: Dispatch<SetStateAction<AdminCategoryRow[]>>;
    onProductsChange: Dispatch<SetStateAction<AdminProductRow[]>>;
}) {
    const router = useRouter();
    const [formOpen, setFormOpen] = useState(false);
    const [editingCategory, setEditingCategory] =
        useState<AdminCategoryRow | null>(null);
    const [deleteTarget, setDeleteTarget] = useState<AdminCategoryRow | null>(
        null,
    );
    const [deleting, setDeleting] = useState(false);
    const [actionError, setActionError] = useState<string | null>(null);
    const [actionSuccess, setActionSuccess] = useState<string | null>(null);

    const form = useForm<CategoryFormValues>({
        resolver: zodResolver(categoryFormSchema),
        defaultValues: {
            name: "",
            slug: "",
            description: "",
            isActive: true,
        },
    });

    function openCreateDialog() {
        setActionError(null);
        setActionSuccess(null);
        setEditingCategory(null);
        form.reset({
            name: "",
            slug: "",
            description: "",
            isActive: true,
        });
        setFormOpen(true);
    }

    function openEditDialog(category: AdminCategoryRow) {
        setActionError(null);
        setActionSuccess(null);
        setEditingCategory(category);
        form.reset({
            name: category.name,
            slug: category.slug,
            description: category.description ?? "",
            isActive: category.is_active,
        });
        setFormOpen(true);
    }

    async function handleFormSubmit(values: CategoryFormValues) {
        setActionError(null);
        setActionSuccess(null);

        const payload = {
            name: values.name,
            slug: values.slug.toLowerCase(),
            description: values.description.trim() || null,
            is_active: values.isActive,
        };

        try {
            const url = editingCategory
                ? `/api/admin/categories/${editingCategory.id}`
                : "/api/admin/categories";
            const method = editingCategory ? "PATCH" : "POST";

            const response = await fetch(url, {
                method,
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
            });

            const result = (await response.json().catch(() => null)) as {
                category?: AdminCategoryRow;
                error?: string;
            } | null;

            if (!response.ok || !result?.category) {
                form.setError("root", {
                    message:
                        result?.error ?? "ذخیره اطلاعات دسته‌بندی انجام نشد.",
                });
                return;
            }

            const savedCategory = result.category;

            if (editingCategory) {
                onCategoriesChange((prev) =>
                    prev.map((c) =>
                        c.id === savedCategory.id ? savedCategory : c,
                    ),
                );
                onProductsChange((prev) =>
                    prev.map((p) =>
                        p.category_id === savedCategory.id
                            ? { ...p, category_name: savedCategory.name }
                            : p,
                    ),
                );
                setActionSuccess(
                    `دسته‌بندی «${savedCategory.name}» به‌روزرسانی شد.`,
                );
            } else {
                onCategoriesChange((prev) => [...prev, savedCategory]);
                setActionSuccess(
                    `دسته‌بندی «${savedCategory.name}» با موفقیت ایجاد شد.`,
                );
            }

            setFormOpen(false);
            setEditingCategory(null);
            router.refresh();
        } catch {
            form.setError("root", { message: "خطا در ارتباط با سرور." });
        }
    }

    async function handleToggleActive(category: AdminCategoryRow) {
        setActionError(null);
        setActionSuccess(null);

        try {
            const response = await fetch(
                `/api/admin/categories/${category.id}`,
                {
                    method: "PATCH",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ is_active: !category.is_active }),
                },
            );

            const result = (await response.json().catch(() => null)) as {
                category?: AdminCategoryRow;
                error?: string;
            } | null;

            if (!response.ok || !result?.category) {
                setActionError(
                    result?.error ?? "تغییر وضعیت دسته‌بندی انجام نشد.",
                );
                return;
            }

            onCategoriesChange((prev) =>
                prev.map((c) =>
                    c.id === category.id ? result.category! : c,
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
                `/api/admin/categories/${deleteTarget.id}`,
                { method: "DELETE" },
            );

            const result = (await response.json().catch(() => null)) as {
                error?: string;
            } | null;

            if (!response.ok) {
                setActionError(result?.error ?? "حذف دسته‌بندی انجام نشد.");
                setDeleteTarget(null);
                return;
            }

            onCategoriesChange((prev) =>
                prev.filter((c) => c.id !== deleteTarget.id),
            );
            setActionSuccess(`دسته‌بندی «${deleteTarget.name}» حذف شد.`);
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
            <div className="flex items-center justify-between gap-3">
                <p className="text-xs text-muted-foreground">
                    مدیریت دسته‌بندی‌های محصولات قابل انتخاب در صفحه پیکربندی
                    هدیه
                </p>

                <Button
                    type="button"
                    size="sm"
                    onClick={openCreateDialog}
                    className="gap-1.5 text-xs font-bold"
                >
                    <Plus size={15} />
                    افزودن دسته‌بندی جدید
                </Button>
            </div>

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
                <CardHeader className="px-4 pb-2">
                    <CardTitle className="text-base font-bold">
                        فهرست دسته‌بندی‌ها
                    </CardTitle>
                </CardHeader>
                <CardContent className="px-2 sm:px-4">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>نام دسته‌بندی</TableHead>
                                <TableHead>اسلاگ (Slug)</TableHead>
                                <TableHead>توضیحات</TableHead>
                                <TableHead>تعداد محصول</TableHead>
                                <TableHead>وضعیت</TableHead>
                                <TableHead className="text-left">
                                    عملیات
                                </TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {categories.length > 0 ? (
                                categories.map((category) => (
                                    <TableRow key={category.id}>
                                        <TableCell className="font-semibold text-foreground">
                                            {category.name}
                                        </TableCell>
                                        <TableCell>
                                            <span
                                                dir="ltr"
                                                className="font-mono text-xs text-muted-foreground"
                                            >
                                                {category.slug}
                                            </span>
                                        </TableCell>
                                        <TableCell className="max-w-56 truncate text-xs text-muted-foreground">
                                            {category.description ?? "—"}
                                        </TableCell>
                                        <TableCell>
                                            <Badge
                                                variant="ghost"
                                                className="text-xs font-bold text-primary tabular-nums"
                                            >
                                                {formatPersianNumber(
                                                    category.productCount,
                                                )}
                                            </Badge>
                                        </TableCell>
                                        <TableCell>
                                            <Badge
                                                variant="outline"
                                                className={`text-[10px] ${
                                                    category.is_active
                                                        ? "border-success/30 bg-success/15 text-success"
                                                        : "border-destructive/30 bg-destructive/10 text-destructive"
                                                }`}
                                            >
                                                {category.is_active
                                                    ? "فعال"
                                                    : "غیرفعال"}
                                            </Badge>
                                        </TableCell>
                                        <TableCell className="text-left">
                                            <div className="flex items-center justify-end gap-1">
                                                <Button
                                                    type="button"
                                                    variant="outline"
                                                    size="xs"
                                                    onClick={() =>
                                                        openEditDialog(category)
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
                                                                    category,
                                                                )
                                                            }
                                                        >
                                                            <Pencil />
                                                            <span>ویرایش</span>
                                                        </DropdownMenuItem>
                                                        <DropdownMenuItem
                                                            onClick={() =>
                                                                handleToggleActive(
                                                                    category,
                                                                )
                                                            }
                                                        >
                                                            <Power />
                                                            <span>
                                                                {category.is_active
                                                                    ? "غیرفعال‌سازی"
                                                                    : "فعال‌سازی"}
                                                            </span>
                                                        </DropdownMenuItem>
                                                        <DropdownMenuSeparator />
                                                        <DropdownMenuItem
                                                            variant="destructive"
                                                            onClick={() =>
                                                                setDeleteTarget(
                                                                    category,
                                                                )
                                                            }
                                                        >
                                                            <Trash2 />
                                                            <span>
                                                                حذف دسته‌بندی
                                                            </span>
                                                        </DropdownMenuItem>
                                                    </DropdownMenuContent>
                                                </DropdownMenu>
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                ))
                            ) : (
                                <TableRow>
                                    <TableCell
                                        colSpan={6}
                                        className="py-12 text-center text-xs text-muted-foreground"
                                    >
                                        هنوز دسته‌بندی ثبت نشده است.
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>

            {/* Add / Edit Category Dialog */}
            <Dialog
                open={formOpen}
                onOpenChange={(open) => {
                    setFormOpen(open);
                    if (!open) setEditingCategory(null);
                }}
            >
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle className="text-base font-bold">
                            {editingCategory
                                ? `ویرایش دسته‌بندی «${editingCategory.name}»`
                                : "ایجاد دسته‌بندی جدید"}
                        </DialogTitle>
                        <DialogDescription className="text-xs">
                            نام فارسی، اسلاگ انگلیسی و وضعیت نمایش دسته‌بندی
                            را تنظیم کنید.
                        </DialogDescription>
                    </DialogHeader>

                    <form
                        onSubmit={form.handleSubmit(handleFormSubmit)}
                        className="flex flex-col gap-4"
                    >
                        <label className="flex flex-col gap-1 text-xs font-semibold">
                            <span>
                                نام دسته‌بندی{" "}
                                <span className="text-primary">*</span>
                            </span>
                            <Input
                                className="h-9 text-xs"
                                placeholder="مثال: لوازم اداری هوشمند"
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
                                اسلاگ (Slug انگلیسی){" "}
                                <span className="text-primary">*</span>
                            </span>
                            <Input
                                dir="ltr"
                                className="h-9 text-left font-mono text-xs"
                                placeholder="smart-office"
                                {...form.register("slug")}
                            />
                            {form.formState.errors.slug && (
                                <span className="font-normal text-destructive">
                                    {form.formState.errors.slug.message}
                                </span>
                            )}
                        </label>

                        <label className="flex flex-col gap-1 text-xs font-semibold">
                            توضیحات کوتاه
                            <Textarea
                                placeholder="توضیحات اختیاری دسته‌بندی..."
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
                                    <span>دسته‌بندی فعال باشد</span>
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
                                    : editingCategory
                                      ? "ذخیره تغییرات"
                                      : "ایجاد دسته‌بندی"}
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
                            تایید حذف دسته‌بندی
                        </DialogTitle>
                        <DialogDescription className="text-xs">
                            آیا از حذف دسته‌بندی «{deleteTarget?.name}» اطمینان
                            دارید؟ دسته‌بندی‌های دارای محصول قابل حذف نیستند.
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

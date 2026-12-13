"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Check, KeyRound, Plus, Save, ShieldCheck, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
    Card,
    CardAction,
    CardContent,
    CardDescription,
    CardFooter,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { formatPersianNumber } from "@/features/admin/constants";
import { SYSTEM_ROLES } from "@/features/auth/types";

export type PermissionItem = {
    id: number;
    code: string;
    description: string | null;
};

export type RoleWithPermissions = {
    id: number;
    name: string;
    description: string | null;
    permissionIds: number[];
    userCount: number;
};

const createRoleSchema = z.object({
    name: z
        .string()
        .trim()
        .min(2, "نام نقش حداقل ۲ کاراکتر باشد")
        .max(60)
        .regex(
            /^[a-zA-Z0-9_-]+$/,
            "نام نقش فقط می‌تواند شامل حروف انگلیسی، عدد، خط زیر و خط تیره باشد",
        ),
    description: z.string().trim().max(255).optional(),
});

type CreateRoleFormValues = z.infer<typeof createRoleSchema>;

export function RolesManager({
    initialRoles,
    permissions,
}: {
    initialRoles: RoleWithPermissions[];
    permissions: PermissionItem[];
}) {
    const router = useRouter();
    const [roles, setRoles] = useState<RoleWithPermissions[]>(initialRoles);
    const [savingRoleId, setSavingRoleId] = useState<number | null>(null);
    const [deletingRoleId, setDeletingRoleId] = useState<number | null>(null);
    const [createOpen, setCreateOpen] = useState(false);
    const [createPermIds, setCreatePermIds] = useState<number[]>([]);
    const [feedback, setFeedback] = useState<string | null>(null);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);

    const form = useForm<CreateRoleFormValues>({
        resolver: zodResolver(createRoleSchema),
        defaultValues: { name: "", description: "" },
    });

    function toggleRolePermission(roleId: number, permissionId: number) {
        setRoles((prev) =>
            prev.map((role) => {
                if (role.id !== roleId) return role;
                const exists = role.permissionIds.includes(permissionId);
                return {
                    ...role,
                    permissionIds: exists
                        ? role.permissionIds.filter((id) => id !== permissionId)
                        : [...role.permissionIds, permissionId],
                };
            }),
        );
    }

    async function handleSaveRole(role: RoleWithPermissions) {
        setSavingRoleId(role.id);
        setFeedback(null);
        setErrorMsg(null);

        try {
            const response = await fetch(`/api/admin/roles/${role.id}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    description: role.description,
                    permissionIds: role.permissionIds,
                }),
            });

            const result = (await response.json().catch(() => null)) as {
                error?: string;
            } | null;

            if (!response.ok) {
                setErrorMsg(result?.error ?? "ذخیره دسترسی‌های نقش انجام نشد.");
                return;
            }

            setFeedback(`دسترسی‌های نقش «${role.name}» با موفقیت ذخیره شد.`);
            router.refresh();
        } catch {
            setErrorMsg("خطا در ارتباط با سرور.");
        } finally {
            setSavingRoleId(null);
        }
    }

    async function handleDeleteRole(role: RoleWithPermissions) {
        setDeletingRoleId(role.id);
        setFeedback(null);
        setErrorMsg(null);

        try {
            const response = await fetch(`/api/admin/roles/${role.id}`, {
                method: "DELETE",
            });

            const result = (await response.json().catch(() => null)) as {
                error?: string;
            } | null;

            if (!response.ok) {
                setErrorMsg(result?.error ?? "حذف نقش انجام نشد.");
                return;
            }

            setRoles((prev) => prev.filter((r) => r.id !== role.id));
            setFeedback(`نقش «${role.name}» حذف شد.`);
            router.refresh();
        } catch {
            setErrorMsg("خطا در ارتباط با سرور.");
        } finally {
            setDeletingRoleId(null);
        }
    }

    async function handleCreateRole(values: CreateRoleFormValues) {
        setFeedback(null);
        setErrorMsg(null);

        try {
            const response = await fetch("/api/admin/roles", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    name: values.name,
                    description: values.description,
                    permissionIds: createPermIds,
                }),
            });

            const result = (await response.json().catch(() => null)) as {
                role?: {
                    id: number;
                    name: string;
                    description: string | null;
                    role_permissions: Array<{ permission_id: number }>;
                    _count: { users: number };
                };
                error?: string;
            } | null;

            if (!response.ok || !result?.role) {
                form.setError("root", {
                    message: result?.error ?? "ساخت نقش جدید انجام نشد.",
                });
                return;
            }

            setRoles((prev) => [
                ...prev,
                {
                    id: result.role!.id,
                    name: result.role!.name,
                    description: result.role!.description,
                    permissionIds: result.role!.role_permissions.map(
                        (rp) => rp.permission_id,
                    ),
                    userCount: result.role!._count.users,
                },
            ]);
            setCreateOpen(false);
            form.reset({ name: "", description: "" });
            setCreatePermIds([]);
            setFeedback(`نقش جدید «${result.role.name}» ساخته شد.`);
            router.refresh();
        } catch {
            form.setError("root", { message: "خطا در ارتباط با سرور." });
        }
    }

    return (
        <div className="flex flex-col gap-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h1 className="text-xl font-bold text-foreground">
                        مدیریت نقش‌ها و بسته‌های دسترسی
                    </h1>
                    <p className="mt-1 text-xs text-muted-foreground">
                        تعریف نقش‌های جدید و مدیریت دقیق دسترسی‌ها (Permissions)
                        برای هر نقش در پایگاه داده
                    </p>
                </div>

                <Button
                    type="button"
                    size="sm"
                    onClick={() => setCreateOpen(true)}
                    className="gap-2 text-xs font-bold"
                >
                    <Plus size={15} />
                    ساخت نقش جدید
                </Button>
            </div>

            {feedback && (
                <div className="flex items-center gap-2 rounded-lg border border-success/30 bg-success/15 px-4 py-2.5 text-xs font-medium text-success">
                    <Check size={15} />
                    <span>{feedback}</span>
                </div>
            )}

            {errorMsg && (
                <p
                    role="alert"
                    className="rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-2.5 text-xs text-destructive"
                >
                    {errorMsg}
                </p>
            )}

            <div className="grid gap-5 lg:grid-cols-2">
                {roles.map((role) => {
                    const isOwnerRole = role.name.toLowerCase() === "owner";
                    const isSystemRole = SYSTEM_ROLES.includes(
                        role.name.toLowerCase() as (typeof SYSTEM_ROLES)[number],
                    );

                    return (
                        <Card key={role.id} className="justify-between py-5">
                            <CardHeader className="px-5 pb-2">
                                <div className="flex items-center gap-2">
                                    <ShieldCheck
                                        size={18}
                                        className="text-primary"
                                    />
                                    <CardTitle className="font-mono text-base font-bold">
                                        {role.name}
                                    </CardTitle>
                                    {isOwnerRole && (
                                        <Badge className="text-[10px]">
                                            دسترسی کامل غیرقابل محدودسازی
                                        </Badge>
                                    )}
                                </div>
                                <CardDescription className="text-xs">
                                    {role.description ?? "بدون توضیح"}
                                </CardDescription>
                                <CardAction>
                                    <Badge
                                        variant="outline"
                                        className="text-[10px]"
                                    >
                                        {formatPersianNumber(role.userCount)}{" "}
                                        کاربر
                                    </Badge>
                                </CardAction>
                            </CardHeader>

                            <CardContent className="grid gap-2 px-5 pt-2 sm:grid-cols-2">
                                {permissions.map((perm) => {
                                    const checked =
                                        isOwnerRole ||
                                        role.permissionIds.includes(perm.id);

                                    return (
                                        <label
                                            key={perm.id}
                                            className={`flex cursor-pointer items-start gap-2 rounded-lg border border-border p-2.5 text-xs transition-colors ${
                                                checked
                                                    ? "bg-accent/35"
                                                    : "bg-card"
                                            }`}
                                        >
                                            <Checkbox
                                                disabled={isOwnerRole}
                                                checked={checked}
                                                onCheckedChange={() =>
                                                    toggleRolePermission(
                                                        role.id,
                                                        perm.id,
                                                    )
                                                }
                                                className="mt-0.5"
                                            />
                                            <div className="min-w-0">
                                                <p
                                                    dir="ltr"
                                                    className="truncate text-right font-mono text-[11px] font-bold text-foreground"
                                                >
                                                    {perm.code}
                                                </p>
                                                {perm.description && (
                                                    <p className="mt-0.5 text-[10px] text-muted-foreground">
                                                        {perm.description}
                                                    </p>
                                                )}
                                            </div>
                                        </label>
                                    );
                                })}
                            </CardContent>

                            <CardFooter className="justify-between gap-2 px-5 py-3">
                                {!isSystemRole ? (
                                    <Button
                                        type="button"
                                        variant="destructive"
                                        size="xs"
                                        disabled={deletingRoleId === role.id}
                                        onClick={() => handleDeleteRole(role)}
                                        className="gap-1 text-xs"
                                    >
                                        <Trash2 size={13} />
                                        حذف نقش
                                    </Button>
                                ) : (
                                    <span className="text-[11px] text-muted-foreground">
                                        نقش سیستمی
                                    </span>
                                )}

                                {!isOwnerRole && (
                                    <Button
                                        type="button"
                                        size="xs"
                                        disabled={savingRoleId === role.id}
                                        onClick={() => handleSaveRole(role)}
                                        className="gap-1.5 text-xs font-bold"
                                    >
                                        <Save size={13} />
                                        {savingRoleId === role.id
                                            ? "در حال ذخیره..."
                                            : "ذخیره دسترسی‌ها"}
                                    </Button>
                                )}
                            </CardFooter>
                        </Card>
                    );
                })}
            </div>

            <Dialog open={createOpen} onOpenChange={setCreateOpen}>
                <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2 text-base font-bold">
                            <KeyRound size={16} className="text-primary" />
                            ایجاد نقش جدید
                        </DialogTitle>
                        <DialogDescription className="text-xs">
                            نام نقش و مجموعه دسترسی‌های مجاز آن را انتخاب کنید.
                        </DialogDescription>
                    </DialogHeader>

                    <form
                        onSubmit={form.handleSubmit(handleCreateRole)}
                        className="flex flex-col gap-4"
                    >
                        <label className="flex flex-col gap-1 text-xs font-semibold">
                            نام نقش (انگلیسی) <span className="text-primary">*</span>
                            <Input
                                dir="ltr"
                                placeholder="support_manager"
                                className="h-9 text-left font-mono text-xs"
                                {...form.register("name")}
                            />
                            {form.formState.errors.name && (
                                <span className="font-normal text-destructive">
                                    {form.formState.errors.name.message}
                                </span>
                            )}
                        </label>

                        <label className="flex flex-col gap-1 text-xs font-semibold">
                            توضیحات نقش
                            <Input
                                placeholder="مثال: کارشناس پیگیری سفارش‌های سازمانی"
                                className="h-9 text-xs"
                                {...form.register("description")}
                            />
                        </label>

                        <div className="flex flex-col gap-2">
                            <span className="text-xs font-semibold">
                                دسترسی‌های نقش
                            </span>
                            <div className="grid gap-2 sm:grid-cols-2">
                                {permissions.map((perm) => {
                                    const checked = createPermIds.includes(
                                        perm.id,
                                    );
                                    return (
                                        <label
                                            key={perm.id}
                                            className="flex cursor-pointer items-start gap-2 rounded-lg border border-border p-2 text-xs"
                                        >
                                            <Checkbox
                                                checked={checked}
                                                onCheckedChange={(next) =>
                                                    setCreatePermIds((prev) =>
                                                        next === true
                                                            ? [...prev, perm.id]
                                                            : prev.filter(
                                                                  (id) =>
                                                                      id !==
                                                                      perm.id,
                                                              ),
                                                    )
                                                }
                                                className="mt-0.5"
                                            />
                                            <div className="min-w-0">
                                                <p
                                                    dir="ltr"
                                                    className="truncate text-right font-mono text-[11px] font-semibold"
                                                >
                                                    {perm.code}
                                                </p>
                                                {perm.description && (
                                                    <p className="text-[10px] text-muted-foreground">
                                                        {perm.description}
                                                    </p>
                                                )}
                                            </div>
                                        </label>
                                    );
                                })}
                            </div>
                        </div>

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
                                onClick={() => setCreateOpen(false)}
                            >
                                انصراف
                            </Button>
                            <Button
                                type="submit"
                                disabled={form.formState.isSubmitting}
                            >
                                {form.formState.isSubmitting
                                    ? "در حال ساخت..."
                                    : "ساخت نقش"}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </div>
    );
}

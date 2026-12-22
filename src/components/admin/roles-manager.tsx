"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
    Check,
    ChevronDown,
    KeyRound,
    Plus,
    Save,
    ShieldCheck,
    Trash2,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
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
import { toast } from "@/components/ui/toast";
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

type RoleSnapshot = {
    description: string;
    permissionSignature: string;
};

type PermissionGroup = {
    key: string;
    label: string;
    items: PermissionItem[];
};

const GROUP_META: Record<string, { label: string; order: number }> = {
    gift_requests: { label: "درخواست‌های هدیه", order: 1 },
    catalog: { label: "کاتالوگ و قیمت‌گذاری", order: 2 },
    users: { label: "کاربران و شرکت‌ها", order: 3 },
    roles: { label: "نقش‌ها و مجوزها", order: 4 },
    settings: { label: "تنظیمات سامانه", order: 5 },
    security: { label: "امنیت و گزارش‌ها", order: 6 },
    dashboard: { label: "داشبورد و ابزارها", order: 7 },
    other: { label: "سایر دسترسی‌ها", order: 99 },
};

function resolveGroupKey(code: string): string {
    const prefix = code.split(":")[0]?.toLowerCase() ?? "";
    if (prefix === "gift_requests" || prefix === "requests") {
        return "gift_requests";
    }
    if (
        prefix === "catalog" ||
        prefix === "products" ||
        prefix === "boxes" ||
        prefix === "categories" ||
        prefix === "prices"
    ) {
        return "catalog";
    }
    if (prefix === "users" || prefix === "companies") return "users";
    if (prefix === "roles" || prefix === "permissions") return "roles";
    if (prefix === "settings") return "settings";
    if (prefix === "security" || prefix === "audit") return "security";
    if (
        prefix === "notifications" ||
        prefix === "search" ||
        prefix === "dashboard"
    ) {
        return "dashboard";
    }
    return "other";
}

function groupPermissions(permissions: PermissionItem[]): PermissionGroup[] {
    const buckets = new Map<string, PermissionItem[]>();

    for (const perm of permissions) {
        const key = resolveGroupKey(perm.code);
        const list = buckets.get(key) ?? [];
        list.push(perm);
        buckets.set(key, list);
    }

    return Array.from(buckets.entries())
        .sort(
            ([a], [b]) =>
                (GROUP_META[a]?.order ?? 99) - (GROUP_META[b]?.order ?? 99),
        )
        .map(([key, items]) => ({
            key,
            label: GROUP_META[key]?.label ?? GROUP_META.other.label,
            items,
        }));
}

function buildSnapshot(role: RoleWithPermissions): RoleSnapshot {
    return {
        description: (role.description ?? "").trim(),
        permissionSignature: [...role.permissionIds]
            .sort((a, b) => a - b)
            .join(","),
    };
}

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
    const [savedSnapshots, setSavedSnapshots] = useState<
        Record<number, RoleSnapshot>
    >(() =>
        Object.fromEntries(
            initialRoles.map((role) => [role.id, buildSnapshot(role)]),
        ),
    );
    const [expandedRoleIds, setExpandedRoleIds] = useState<
        Record<number, boolean>
    >({});
    const [savingRoleId, setSavingRoleId] = useState<number | null>(null);
    const [deletingRoleId, setDeletingRoleId] = useState<number | null>(null);
    const [deleteTarget, setDeleteTarget] =
        useState<RoleWithPermissions | null>(null);
    const [createOpen, setCreateOpen] = useState(false);
    const [createPermIds, setCreatePermIds] = useState<number[]>([]);
    const [feedback, setFeedback] = useState<string | null>(null);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);

    const permissionGroups = useMemo(
        () => groupPermissions(permissions),
        [permissions],
    );

    const form = useForm<CreateRoleFormValues>({
        resolver: zodResolver(createRoleSchema),
        defaultValues: { name: "", description: "" },
    });

    function toggleRoleExpanded(roleId: number) {
        setExpandedRoleIds((prev) => ({
            ...prev,
            [roleId]: !prev[roleId],
        }));
    }

    function updateRoleDescription(roleId: number, description: string) {
        setRoles((prev) =>
            prev.map((role) =>
                role.id === roleId ? { ...role, description } : role,
            ),
        );
    }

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

    function toggleGroupPermissions(roleId: number, groupIds: number[]) {
        setRoles((prev) =>
            prev.map((role) => {
                if (role.id !== roleId) return role;
                const allSelected = groupIds.every((id) =>
                    role.permissionIds.includes(id),
                );
                if (allSelected) {
                    return {
                        ...role,
                        permissionIds: role.permissionIds.filter(
                            (id) => !groupIds.includes(id),
                        ),
                    };
                }
                const merged = new Set([...role.permissionIds, ...groupIds]);
                return {
                    ...role,
                    permissionIds: Array.from(merged),
                };
            }),
        );
    }

    async function handleSaveRole(role: RoleWithPermissions) {
        setSavingRoleId(role.id);
        setFeedback(null);
        setErrorMsg(null);

        const cleanedDescription = role.description?.trim() || null;

        try {
            const response = await fetch(`/api/admin/roles/${role.id}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    description: cleanedDescription,
                    permissionIds: role.permissionIds,
                }),
            });

            const result = (await response.json().catch(() => null)) as {
                error?: string;
            } | null;

            if (!response.ok) {
                const msg = result?.error ?? "ذخیره دسترسی‌های نقش انجام نشد.";
                setErrorMsg(msg);
                toast.error(msg);
                return;
            }

            const nextRole: RoleWithPermissions = {
                ...role,
                description: cleanedDescription,
            };

            setRoles((prev) =>
                prev.map((item) => (item.id === role.id ? nextRole : item)),
            );
            setSavedSnapshots((prev) => ({
                ...prev,
                [role.id]: buildSnapshot(nextRole),
            }));
            const successMsg = `دسترسی‌های نقش «${role.name}» با موفقیت ذخیره شد.`;
            setFeedback(successMsg);
            toast.success(successMsg);
            router.refresh();
        } catch {
            setErrorMsg("خطا در ارتباط با سرور.");
            toast.error("خطا در ارتباط با سرور.");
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
                const msg = result?.error ?? "حذف نقش انجام نشد.";
                setErrorMsg(msg);
                toast.error(msg);
                return;
            }

            setRoles((prev) => prev.filter((r) => r.id !== role.id));
            setSavedSnapshots((prev) => {
                const next = { ...prev };
                delete next[role.id];
                return next;
            });
            const successMsg = `نقش «${role.name}» حذف شد.`;
            setFeedback(successMsg);
            toast.success(successMsg);
            setDeleteTarget(null);
            router.refresh();
        } catch {
            setErrorMsg("خطا در ارتباط با سرور.");
            toast.error("خطا در ارتباط با سرور.");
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

            const createdRole: RoleWithPermissions = {
                id: result.role.id,
                name: result.role.name,
                description: result.role.description,
                permissionIds: result.role.role_permissions.map(
                    (rp) => rp.permission_id,
                ),
                userCount: result.role._count.users,
            };

            setRoles((prev) => [...prev, createdRole]);
            setSavedSnapshots((prev) => ({
                ...prev,
                [createdRole.id]: buildSnapshot(createdRole),
            }));
            setCreateOpen(false);
            form.reset({ name: "", description: "" });
            setCreatePermIds([]);
            const successMsg = `نقش جدید «${result.role.name}» ساخته شد.`;
            setFeedback(successMsg);
            toast.success(successMsg);
            router.refresh();
        } catch {
            form.setError("root", { message: "خطا در ارتباط با سرور." });
        }
    }

    return (
        <div className="flex flex-col gap-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h1 className="text-lg font-bold text-foreground sm:text-xl">
                        مدیریت نقش‌ها و بسته‌های دسترسی
                    </h1>
                    <p className="mt-1 text-xs text-muted-foreground">
                        تعریف نقش‌های جدید و تنظیم دسته‌بندی‌شده دسترسی‌ها برای
                        هر نقش در پایگاه داده
                    </p>
                </div>

                <Button
                    type="button"
                    size="sm"
                    onClick={() => setCreateOpen(true)}
                    className="w-full gap-2 text-xs font-bold sm:w-auto"
                >
                    <Plus size={15} />
                    ساخت نقش جدید
                </Button>
            </div>

            {feedback && (
                <div className="flex items-center gap-2 rounded-lg border border-success/30 bg-success/15 px-4 py-2.5 text-xs font-medium text-success">
                    <Check size={15} className="shrink-0" />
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

            <div className="grid gap-4 md:gap-5 xl:grid-cols-2">
                {roles.map((role) => {
                    const isOwnerRole = role.name.toLowerCase() === "owner";
                    const isSystemRole = SYSTEM_ROLES.includes(
                        role.name.toLowerCase() as (typeof SYSTEM_ROLES)[number],
                    );
                    const isExpanded = Boolean(expandedRoleIds[role.id]);

                    const currentSnapshot = buildSnapshot(role);
                    const saved = savedSnapshots[role.id];
                    const isDirty =
                        !isOwnerRole &&
                        saved !== undefined &&
                        (currentSnapshot.description !== saved.description ||
                            currentSnapshot.permissionSignature !==
                                saved.permissionSignature);

                    const enabledCount = isOwnerRole
                        ? permissions.length
                        : role.permissionIds.length;

                    return (
                        <Card
                            key={role.id}
                            className={`justify-between py-4 md:py-5 ${
                                isDirty ? "ring-2 ring-primary/40" : ""
                            }`}
                        >
                            <CardHeader
                                onClick={() => toggleRoleExpanded(role.id)}
                                className="cursor-pointer px-4 pb-2 md:cursor-default md:px-5"
                            >
                                <div className="flex flex-wrap items-center gap-2">
                                    <ShieldCheck
                                        size={18}
                                        className="shrink-0 text-primary"
                                    />
                                    <CardTitle className="font-mono text-base font-bold">
                                        {role.name}
                                    </CardTitle>
                                    {isOwnerRole && (
                                        <Badge className="text-[10px]">
                                            دسترسی کامل
                                        </Badge>
                                    )}
                                    {isDirty && (
                                        <Badge
                                            variant="secondary"
                                            className="bg-amber-500/15 text-[10px] font-semibold text-amber-700"
                                        >
                                            تغییرات ذخیره نشده
                                        </Badge>
                                    )}
                                </div>

                                <CardDescription className="text-xs">
                                    {role.description?.trim() || "بدون توضیح"}
                                </CardDescription>

                                <CardAction className="flex items-center gap-1.5">
                                    <div className="flex flex-wrap items-center justify-end gap-1.5">
                                        <Badge
                                            variant="outline"
                                            className="text-[10px] tabular-nums"
                                        >
                                            {formatPersianNumber(enabledCount)}/
                                            {formatPersianNumber(
                                                permissions.length,
                                            )}{" "}
                                            دسترسی
                                        </Badge>
                                        <Badge
                                            variant="outline"
                                            className="hidden text-[10px] sm:inline-flex"
                                        >
                                            {formatPersianNumber(
                                                role.userCount,
                                            )}{" "}
                                            کاربر
                                        </Badge>
                                    </div>
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="icon-xs"
                                        aria-expanded={isExpanded}
                                        aria-label={
                                            isExpanded
                                                ? `بستن دسترسی‌های ${role.name}`
                                                : `باز کردن دسترسی‌های ${role.name}`
                                        }
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            toggleRoleExpanded(role.id);
                                        }}
                                        className="text-muted-foreground md:hidden"
                                    >
                                        <ChevronDown
                                            size={16}
                                            className={`transition-transform duration-200 ${
                                                isExpanded ? "rotate-180" : ""
                                            }`}
                                        />
                                    </Button>
                                </CardAction>
                            </CardHeader>

                            <div
                                className={`${
                                    isExpanded ? "flex" : "hidden"
                                } flex-col md:flex`}
                            >
                                <CardContent className="flex flex-col gap-4 px-4 pt-2 pb-4 md:px-5">
                                    {/* Inline description edit */}
                                    <label className="flex flex-col gap-1 text-xs font-semibold">
                                        توضیحات نقش
                                        <Input
                                            disabled={isOwnerRole}
                                            value={role.description ?? ""}
                                            onChange={(e) =>
                                                updateRoleDescription(
                                                    role.id,
                                                    e.target.value,
                                                )
                                            }
                                            placeholder="توضیح کوتاه درباره مسئولیت این نقش..."
                                            className="h-9 bg-background text-xs"
                                        />
                                    </label>

                                    {/* Grouped permissions */}
                                    <div className="flex flex-col gap-3">
                                        {permissionGroups.map((group) => {
                                            const groupIds = group.items.map(
                                                (p) => p.id,
                                            );
                                            const groupEnabledCount =
                                                isOwnerRole
                                                    ? group.items.length
                                                    : group.items.filter((p) =>
                                                          role.permissionIds.includes(
                                                              p.id,
                                                          ),
                                                      ).length;
                                            const allGroupSelected =
                                                groupEnabledCount ===
                                                group.items.length;

                                            return (
                                                <div
                                                    key={group.key}
                                                    className="flex flex-col gap-2 rounded-xl border border-border bg-muted/20 p-3"
                                                >
                                                    <div className="flex items-center justify-between gap-2">
                                                        <div className="flex items-center gap-2">
                                                            <span className="text-xs font-bold text-foreground">
                                                                {group.label}
                                                            </span>
                                                            <span className="text-[10px] text-muted-foreground tabular-nums">
                                                                (
                                                                {formatPersianNumber(
                                                                    groupEnabledCount,
                                                                )}
                                                                /
                                                                {formatPersianNumber(
                                                                    group.items
                                                                        .length,
                                                                )}
                                                                )
                                                            </span>
                                                        </div>

                                                        {!isOwnerRole && (
                                                            <Button
                                                                type="button"
                                                                variant="ghost"
                                                                size="xs"
                                                                onClick={() =>
                                                                    toggleGroupPermissions(
                                                                        role.id,
                                                                        groupIds,
                                                                    )
                                                                }
                                                                className="h-6 px-2 text-[10px] font-semibold text-primary hover:bg-primary/10"
                                                            >
                                                                {allGroupSelected
                                                                    ? "لغو همه"
                                                                    : "انتخاب همه"}
                                                            </Button>
                                                        )}
                                                    </div>

                                                    <div className="grid gap-2 sm:grid-cols-2">
                                                        {group.items.map(
                                                            (perm) => {
                                                                const checked =
                                                                    isOwnerRole ||
                                                                    role.permissionIds.includes(
                                                                        perm.id,
                                                                    );

                                                                return (
                                                                    <label
                                                                        key={
                                                                            perm.id
                                                                        }
                                                                        className={`flex cursor-pointer items-start gap-2.5 rounded-lg border p-2.5 text-xs transition-colors ${
                                                                            checked
                                                                                ? "border-primary/40 bg-primary/[0.04]"
                                                                                : "border-border bg-card hover:border-border/80 hover:bg-muted/30"
                                                                        }`}
                                                                    >
                                                                        <Checkbox
                                                                            disabled={
                                                                                isOwnerRole
                                                                            }
                                                                            checked={
                                                                                checked
                                                                            }
                                                                            onCheckedChange={() =>
                                                                                toggleRolePermission(
                                                                                    role.id,
                                                                                    perm.id,
                                                                                )
                                                                            }
                                                                            className="mt-0.5 shrink-0"
                                                                        />
                                                                        <div className="min-w-0 flex-1">
                                                                            <p className="text-xs font-semibold leading-snug text-foreground">
                                                                                {perm.description ||
                                                                                    perm.code}
                                                                            </p>
                                                                            <p
                                                                                dir="ltr"
                                                                                className="mt-1 inline-block max-w-full truncate rounded bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground"
                                                                            >
                                                                                {
                                                                                    perm.code
                                                                                }
                                                                            </p>
                                                                        </div>
                                                                    </label>
                                                                );
                                                            },
                                                        )}
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </CardContent>

                                <CardFooter className="flex-wrap justify-between gap-2 px-4 py-3 md:px-5">
                                    <div className="flex items-center gap-2">
                                        {!isSystemRole ? (
                                            <Button
                                                type="button"
                                                variant="destructive"
                                                size="xs"
                                                disabled={
                                                    deletingRoleId === role.id
                                                }
                                                onClick={() =>
                                                    setDeleteTarget(role)
                                                }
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
                                        <span className="text-[10px] text-muted-foreground sm:hidden">
                                            ({formatPersianNumber(role.userCount)}{" "}
                                            کاربر)
                                        </span>
                                    </div>

                                    {!isOwnerRole && (
                                        <Button
                                            type="button"
                                            size="sm"
                                            disabled={
                                                savingRoleId === role.id ||
                                                !isDirty
                                            }
                                            onClick={() => handleSaveRole(role)}
                                            className="h-8 gap-1.5 text-xs font-bold"
                                        >
                                            <Save size={13} />
                                            {savingRoleId === role.id
                                                ? "در حال ذخیره..."
                                                : isDirty
                                                  ? "ذخیره تغییرات"
                                                  : "ذخیره شده"}
                                        </Button>
                                    )}
                                </CardFooter>
                            </div>
                        </Card>
                    );
                })}
            </div>

            <Dialog open={createOpen} onOpenChange={setCreateOpen}>
                <DialogContent className="sm:max-w-xl">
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
                        <div className="grid gap-3 sm:grid-cols-2">
                            <label className="flex flex-col gap-1 text-xs font-semibold">
                                <span>
                                    نام نقش (انگلیسی){" "}
                                    <span className="text-primary">*</span>
                                </span>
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
                        </div>

                        <div className="flex flex-col gap-2.5">
                            <div className="flex items-center justify-between">
                                <span className="text-xs font-semibold">
                                    دسترسی‌های نقش
                                </span>
                                <span className="text-[11px] text-muted-foreground tabular-nums">
                                    {formatPersianNumber(createPermIds.length)}{" "}
                                    مورد انتخاب شده
                                </span>
                            </div>

                            <div className="flex flex-col gap-2.5">
                                {permissionGroups.map((group) => (
                                    <div
                                        key={group.key}
                                        className="flex flex-col gap-2 rounded-xl border border-border bg-muted/20 p-2.5"
                                    >
                                        <span className="text-[11px] font-bold text-foreground">
                                            {group.label}
                                        </span>
                                        <div className="grid gap-2 sm:grid-cols-2">
                                            {group.items.map((perm) => {
                                                const checked =
                                                    createPermIds.includes(
                                                        perm.id,
                                                    );
                                                return (
                                                    <label
                                                        key={perm.id}
                                                        className={`flex cursor-pointer items-start gap-2 rounded-lg border p-2 text-xs transition-colors ${
                                                            checked
                                                                ? "border-primary/40 bg-primary/[0.04]"
                                                                : "border-border bg-card"
                                                        }`}
                                                    >
                                                        <Checkbox
                                                            checked={checked}
                                                            onCheckedChange={(
                                                                next,
                                                            ) =>
                                                                setCreatePermIds(
                                                                    (prev) =>
                                                                        next ===
                                                                        true
                                                                            ? [
                                                                                  ...prev,
                                                                                  perm.id,
                                                                              ]
                                                                            : prev.filter(
                                                                                  (
                                                                                      id,
                                                                                  ) =>
                                                                                      id !==
                                                                                      perm.id,
                                                                              ),
                                                                )
                                                            }
                                                            className="mt-0.5 shrink-0"
                                                        />
                                                        <div className="min-w-0 flex-1">
                                                            <p className="text-[11px] font-semibold leading-snug text-foreground">
                                                                {perm.description ||
                                                                    perm.code}
                                                            </p>
                                                            <p
                                                                dir="ltr"
                                                                className="mt-0.5 truncate text-right font-mono text-[10px] text-muted-foreground"
                                                            >
                                                                {perm.code}
                                                            </p>
                                                        </div>
                                                    </label>
                                                );
                                            })}
                                        </div>
                                    </div>
                                ))}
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

            {/* Delete Role Confirmation Dialog */}
            <Dialog
                open={Boolean(deleteTarget)}
                onOpenChange={(open) => {
                    if (!open) setDeleteTarget(null);
                }}
            >
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle className="text-base font-bold text-destructive">
                            تایید حذف نقش
                        </DialogTitle>
                        <DialogDescription className="text-xs leading-6">
                            آیا از حذف نقش{" "}
                            <strong className="font-mono text-foreground">
                                {deleteTarget?.name}
                            </strong>{" "}
                            مطمئن هستید؟ این عملیات قابل بازگشت نیست.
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
                            disabled={
                                !deleteTarget ||
                                deletingRoleId === deleteTarget.id
                            }
                            onClick={() => {
                                if (deleteTarget) {
                                    void handleDeleteRole(deleteTarget);
                                }
                            }}
                        >
                            {deletingRoleId === deleteTarget?.id
                                ? "در حال حذف..."
                                : "حذف قطعی نقش"}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}

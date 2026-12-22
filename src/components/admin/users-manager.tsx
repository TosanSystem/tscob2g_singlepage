"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
    Check,
    Clipboard,
    KeyRound,
    MoreHorizontal,
    Pencil,
    Power,
    Trash2,
    UserPlus,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";

import {
    AttributePermissionsEditor,
    type UserAttrPermDraft,
} from "@/components/admin/attribute-permissions-editor";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
import {
    ACCESS_SCOPE_LABELS,
    formatPersianDate,
    GIFT_REQUEST_ATTRIBUTE_LABELS,
} from "@/features/admin/constants";
import { B2B_DEFAULT_EDITABLE_GIFT_ATTRIBUTES } from "@/features/admin/request-types";
import { ACCESS_SCOPES, type AccessScope } from "@/features/auth/types";

export type AdminUserRow = {
    id: number;
    first_name: string;
    last_name: string;
    username: string;
    role_id: number;
    company_id: number | null;
    department: string | null;
    access_scope: AccessScope;
    is_active: boolean;
    created_at: string | null;
    roles: {
        id: number;
        name: string;
        description: string | null;
    };
    companies: {
        id: number;
        company_name: string;
    } | null;
    user_attribute_permissions: UserAttrPermDraft[];
};

export type RoleOption = {
    id: number;
    name: string;
    description: string | null;
    hasReadAll?: boolean;
    role_attribute_permissions: UserAttrPermDraft[];
};

export type CompanyOption = {
    id: number;
    company_name: string;
};

const NO_COMPANY_VALUE = "__none__";

const createUserFormSchema = z.object({
    firstName: z.string().trim().min(2, "نام حداقل ۲ کاراکتر باشد").max(120),
    lastName: z
        .string()
        .trim()
        .min(2, "نام خانوادگی حداقل ۲ کاراکتر باشد")
        .max(120),
    username: z
        .string()
        .trim()
        .min(3, "نام کاربری حداقل ۳ کاراکتر باشد")
        .max(60)
        .regex(
            /^[a-zA-Z0-9_.-]+$/,
            "نام کاربری فقط می‌تواند شامل حروف انگلیسی، عدد، نقطه و خط تیره باشد",
        ),
    password: z
        .string()
        .min(8, "رمز عبور حداقل باید ۸ کاراکتر باشد")
        .max(128),
    roleId: z.string().min(1),
    companyId: z.string().optional(),
    newCompanyName: z.string().trim().max(255).optional(),
    department: z.string().trim().max(100).optional(),
    accessScope: z.enum(ACCESS_SCOPES),
});

const editUserFormSchema = z.object({
    firstName: z.string().trim().min(2, "نام حداقل ۲ کاراکتر باشد").max(120),
    lastName: z
        .string()
        .trim()
        .min(2, "نام خانوادگی حداقل ۲ کاراکتر باشد")
        .max(120),
    password: z.string().max(128).optional(),
    roleId: z.string().min(1),
    companyId: z.string().optional(),
    department: z.string().trim().max(100).optional(),
    accessScope: z.enum(ACCESS_SCOPES),
});

type CreateUserFormValues = z.infer<typeof createUserFormSchema>;
type EditUserFormValues = z.infer<typeof editUserFormSchema>;

const ALL_GIFT_ATTR_KEYS = Object.keys(GIFT_REQUEST_ATTRIBUTE_LABELS);

function getDefaultAccessScopeForRole(role?: RoleOption): AccessScope {
    const normalizedName = role?.name.toLowerCase();
    if (normalizedName === "owner" || normalizedName === "admin" || role?.hasReadAll) {
        return "ALL";
    }
    return "COMPANY";
}

function buildDraftPermissionsForRole(role?: RoleOption): UserAttrPermDraft[] {
    const roleMap = new Map(
        (role?.role_attribute_permissions ?? []).map((p) => [p.attribute, p]),
    );
    const defaultScope = getDefaultAccessScopeForRole(role);

    const roleName = role?.name.toLowerCase();
    return ALL_GIFT_ATTR_KEYS.map((attribute) => {
        const existing = roleMap.get(attribute);
        if (existing) return { ...existing };
        return {
            resource: "gift_requests",
            attribute,
            can_read: attribute !== "assigned_to_user_id",
            can_edit:
                roleName === "owner" ||
                roleName === "admin" ||
                (roleName === "b2b" &&
                    B2B_DEFAULT_EDITABLE_GIFT_ATTRIBUTES.has(attribute)),
            scope_rule: defaultScope,
        };
    });
}

function mergeUserWithRolePermissions(
    user: AdminUserRow,
    roles: RoleOption[],
): AdminUserRow["user_attribute_permissions"] {
    const role = roles.find((r) => r.id === user.role_id);
    const base = buildDraftPermissionsForRole(role);
    const userMap = new Map(
        (user.user_attribute_permissions ?? []).map((p) => [p.attribute, p]),
    );

    return base.map((item) => userMap.get(item.attribute) ?? item);
}

function generateRandomPassword() {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789!@#$";
    let result = "";
    for (let i = 0; i < 12; i += 1) {
        result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
}

export function UsersManager({
    initialUsers,
    roles,
    companies,
    currentActorId,
    currentActorRole,
}: {
    initialUsers: AdminUserRow[];
    roles: RoleOption[];
    companies: CompanyOption[];
    currentActorId: number;
    currentActorRole: string;
}) {
    const router = useRouter();
    const [users, setUsers] = useState<AdminUserRow[]>(initialUsers);
    const [createOpen, setCreateOpen] = useState(false);
    const [editingUser, setEditingUser] = useState<AdminUserRow | null>(null);
    const [createdCredentials, setCreatedCredentials] = useState<{
        username: string;
        password: string;
        role: string;
    } | null>(null);
    const [copiedCreds, setCopiedCreds] = useState(false);
    const [actionError, setActionError] = useState<string | null>(null);

    const assignableRoles = roles.filter(
        (r) => r.name.toLowerCase() !== "owner" || currentActorRole === "owner",
    );
    const defaultB2bRole =
        assignableRoles.find((r) => r.name.toLowerCase() === "b2b") ??
        assignableRoles[0];

    const [createAttrPerms, setCreateAttrPerms] = useState<UserAttrPermDraft[]>(
        () => buildDraftPermissionsForRole(defaultB2bRole),
    );
    const [editAttrPerms, setEditAttrPerms] = useState<UserAttrPermDraft[]>([]);

    const createForm = useForm<CreateUserFormValues>({
        resolver: zodResolver(createUserFormSchema),
        defaultValues: {
            firstName: "",
            lastName: "",
            username: "",
            password: "",
            roleId: String(defaultB2bRole?.id ?? 1),
            companyId: "",
            newCompanyName: "",
            department: "",
            accessScope: getDefaultAccessScopeForRole(defaultB2bRole),
        },
    });

    const editForm = useForm<EditUserFormValues>({
        resolver: zodResolver(editUserFormSchema),
        defaultValues: {
            firstName: "",
            lastName: "",
            password: "",
            roleId: String(defaultB2bRole?.id ?? 1),
            companyId: "",
            department: "",
            accessScope: "COMPANY",
        },
    });

    function openCreateModal() {
        createForm.reset({
            firstName: "",
            lastName: "",
            username: "",
            password: "",
            roleId: String(defaultB2bRole?.id ?? 1),
            companyId: "",
            newCompanyName: "",
            department: "",
            accessScope: getDefaultAccessScopeForRole(defaultB2bRole),
        });
        setCreateAttrPerms(buildDraftPermissionsForRole(defaultB2bRole));
        setCreateOpen(true);
    }

    function openEditModal(user: AdminUserRow) {
        setEditingUser(user);
        editForm.reset({
            firstName: user.first_name,
            lastName: user.last_name,
            password: "",
            roleId: String(user.role_id),
            companyId: user.company_id ? String(user.company_id) : "",
            department: user.department ?? "",
            accessScope: user.access_scope,
        });
        setEditAttrPerms(mergeUserWithRolePermissions(user, roles));
    }

    async function handleCreateSubmit(values: CreateUserFormValues) {
        setActionError(null);
        try {
            const response = await fetch("/api/admin/users", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    firstName: values.firstName,
                    lastName: values.lastName,
                    username: values.username,
                    password: values.password,
                    roleId: Number(values.roleId),
                    companyId: values.companyId
                        ? Number(values.companyId)
                        : null,
                    newCompanyName: values.newCompanyName || undefined,
                    department: values.department || undefined,
                    accessScope: values.accessScope,
                    attributePermissions: createAttrPerms,
                }),
            });

            const result = (await response.json().catch(() => null)) as {
                user?: AdminUserRow;
                error?: string;
            } | null;

            if (!response.ok || !result?.user) {
                createForm.setError("root", {
                    message: result?.error ?? "ایجاد کاربر انجام نشد.",
                });
                return;
            }

            setUsers((prev) => [...prev, result.user!]);
            setCreatedCredentials({
                username: values.username,
                password: values.password,
                role: result.user.roles.name,
            });
            setCopiedCreds(false);
            setCreateOpen(false);
            router.refresh();
        } catch {
            createForm.setError("root", { message: "خطا در ارتباط با سرور." });
        }
    }

    async function handleEditSubmit(values: EditUserFormValues) {
        if (!editingUser) return;

        if (values.password && values.password.length < 8) {
            editForm.setError("password", {
                message: "رمز عبور جدید حداقل باید ۸ کاراکتر باشد",
            });
            return;
        }

        try {
            const response = await fetch(`/api/admin/users/${editingUser.id}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    first_name: values.firstName,
                    last_name: values.lastName,
                    role_id: Number(values.roleId),
                    company_id: values.companyId
                        ? Number(values.companyId)
                        : null,
                    department: values.department || null,
                    access_scope: values.accessScope,
                    password: values.password || undefined,
                    attributePermissions: editAttrPerms,
                }),
            });

            const result = (await response.json().catch(() => null)) as {
                user?: AdminUserRow;
                error?: string;
            } | null;

            if (!response.ok || !result?.user) {
                editForm.setError("root", {
                    message: result?.error ?? "ذخیره تغییرات انجام نشد.",
                });
                return;
            }

            setUsers((prev) =>
                prev.map((u) => (u.id === editingUser.id ? result.user! : u)),
            );
            setEditingUser(null);
            router.refresh();
        } catch {
            editForm.setError("root", { message: "خطا در ارتباط با سرور." });
        }
    }

    async function handleToggleActive(user: AdminUserRow) {
        setActionError(null);
        const response = await fetch(`/api/admin/users/${user.id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ is_active: !user.is_active }),
        });

        const result = (await response.json().catch(() => null)) as {
            user?: AdminUserRow;
            error?: string;
        } | null;

        if (!response.ok || !result?.user) {
            setActionError(result?.error ?? "تغییر وضعیت کاربر انجام نشد.");
            return;
        }

        setUsers((prev) =>
            prev.map((u) => (u.id === user.id ? result.user! : u)),
        );
        router.refresh();
    }

    async function handleDeleteUser(user: AdminUserRow) {
        setActionError(null);
        const response = await fetch(`/api/admin/users/${user.id}`, {
            method: "DELETE",
        });

        const result = (await response.json().catch(() => null)) as {
            error?: string;
        } | null;

        if (!response.ok) {
            setActionError(result?.error ?? "حذف کاربر انجام نشد.");
            return;
        }

        setUsers((prev) => prev.filter((u) => u.id !== user.id));
        router.refresh();
    }

    async function copyCredentials() {
        if (!createdCredentials) return;
        const text = `نام کاربری: ${createdCredentials.username}\nرمز عبور: ${createdCredentials.password}`;
        try {
            await navigator.clipboard.writeText(text);
            setCopiedCreds(true);
            window.setTimeout(() => setCopiedCreds(false), 2000);
        } catch {
            setCopiedCreds(false);
        }
    }

    return (
        <div className="flex flex-col gap-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h1 className="text-xl font-bold text-foreground">
                        مدیریت کاربران و سطح دسترسی صفات
                    </h1>
                    <p className="mt-1 text-xs text-muted-foreground">
                        ایجاد حساب B2B، ویرایش مشخصات و تنظیم مجوز دسترسی صفات
                        (RBAC + ABAC) برای هر کاربر
                    </p>
                </div>

                <Button
                    type="button"
                    size="sm"
                    onClick={openCreateModal}
                    className="gap-2 text-xs font-bold"
                >
                    <UserPlus size={15} />
                    افزودن کاربر جدید
                </Button>
            </div>

            {createdCredentials && (
                <Card className="border-success/30 bg-success/10 py-4">
                    <CardContent className="flex flex-col gap-3 px-4 sm:flex-row sm:items-center sm:justify-between">
                        <div className="text-xs">
                            <p className="font-bold text-foreground">
                                حساب کاربری جدید با موفقیت ایجاد شد (نقش:{" "}
                                {createdCredentials.role})
                            </p>
                            <p className="mt-1 text-muted-foreground">
                                نام کاربری:{" "}
                                <span
                                    dir="ltr"
                                    className="font-mono font-bold text-foreground"
                                >
                                    {createdCredentials.username}
                                </span>{" "}
                                | رمز عبور:{" "}
                                <span
                                    dir="ltr"
                                    className="font-mono font-bold text-foreground"
                                >
                                    {createdCredentials.password}
                                </span>
                            </p>
                        </div>

                        <Button
                            type="button"
                            variant="outline"
                            size="xs"
                            onClick={copyCredentials}
                            className="gap-1.5"
                        >
                            {copiedCreds ? (
                                <>
                                    <Check size={13} /> کپی شد
                                </>
                            ) : (
                                <>
                                    <Clipboard size={13} /> کپی اطلاعات ورود
                                </>
                            )}
                        </Button>
                    </CardContent>
                </Card>
            )}

            {actionError && (
                <p
                    role="alert"
                    className="rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-2.5 text-xs text-destructive"
                >
                    {actionError}
                </p>
            )}

            <Card className="py-3">
                <CardHeader className="px-4 pb-2">
                    <CardTitle className="text-base font-bold">
                        لیست کاربران سامانه
                    </CardTitle>
                </CardHeader>
                <CardContent className="px-2 sm:px-4">
                    {/* Mobile Card List */}
                    <div className="flex flex-col gap-2.5 md:hidden">
                        {users.map((user) => {
                            const isOwnerTarget =
                                user.roles.name.toLowerCase() === "owner";
                            const canManageTarget =
                                !isOwnerTarget || currentActorRole === "owner";

                            return (
                                <div
                                    key={`m-${user.id}`}
                                    className="flex flex-col gap-2 rounded-xl border border-border bg-card p-3"
                                >
                                    <div className="flex items-start justify-between gap-2">
                                        <div className="min-w-0">
                                            <p className="truncate text-xs font-bold text-foreground">
                                                {user.first_name}{" "}
                                                {user.last_name}
                                            </p>
                                            <p
                                                dir="ltr"
                                                className="text-right font-mono text-[11px] text-muted-foreground"
                                            >
                                                @{user.username}
                                            </p>
                                        </div>
                                        <Badge
                                            variant="outline"
                                            className={`text-[11px] ${
                                                user.is_active
                                                    ? "border-success/30 bg-success/15 text-success"
                                                    : "border-destructive/30 bg-destructive/10 text-destructive"
                                            }`}
                                        >
                                            {user.is_active ? "فعال" : "غیرفعال"}
                                        </Badge>
                                    </div>

                                    <div className="flex flex-wrap items-center gap-1.5">
                                        <Badge
                                            variant={
                                                user.roles.name === "owner" ||
                                                user.roles.name === "admin"
                                                    ? "default"
                                                    : "secondary"
                                            }
                                            className="text-[11px]"
                                        >
                                            {user.roles.name}
                                        </Badge>
                                        <Badge
                                            variant="outline"
                                            className="text-[11px]"
                                        >
                                            {ACCESS_SCOPE_LABELS[
                                                user.access_scope
                                            ] ?? user.access_scope}
                                        </Badge>
                                    </div>

                                    <p className="text-[11px] text-muted-foreground">
                                        {user.companies?.company_name ?? "—"}
                                        {user.department
                                            ? ` (${user.department})`
                                            : ""}
                                    </p>

                                    {canManageTarget && (
                                        <div className="flex items-center gap-2 border-t border-border/60 pt-2">
                                            <Button
                                                type="button"
                                                variant="outline"
                                                size="sm"
                                                onClick={() =>
                                                    openEditModal(user)
                                                }
                                                className="h-9 flex-1 gap-1.5 text-xs"
                                            >
                                                <Pencil size={13} />
                                                ویرایش و دسترسی‌ها
                                            </Button>
                                            {user.id !== currentActorId &&
                                                !isOwnerTarget && (
                                                    <Button
                                                        type="button"
                                                        variant="ghost"
                                                        size="sm"
                                                        onClick={() =>
                                                            handleDeleteUser(
                                                                user,
                                                            )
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
                            );
                        })}
                    </div>

                    {/* Desktop Table */}
                    <div className="hidden md:block">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>نام و نام خانوادگی</TableHead>
                                <TableHead>نام کاربری</TableHead>
                                <TableHead>نقش</TableHead>
                                <TableHead>شرکت / واحد</TableHead>
                                <TableHead>محدوده دسترسی (ABAC)</TableHead>
                                <TableHead>وضعیت</TableHead>
                                <TableHead>تاریخ ایجاد</TableHead>
                                <TableHead className="text-left">
                                    عملیات
                                </TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {users.map((user) => {
                                const isOwnerTarget =
                                    user.roles.name.toLowerCase() === "owner";
                                const canManageTarget =
                                    !isOwnerTarget ||
                                    currentActorRole === "owner";

                                return (
                                    <TableRow key={user.id}>
                                        <TableCell className="font-semibold">
                                            {user.first_name} {user.last_name}
                                        </TableCell>
                                        <TableCell>
                                            <span
                                                dir="ltr"
                                                className="font-mono text-xs"
                                            >
                                                @{user.username}
                                            </span>
                                        </TableCell>
                                        <TableCell>
                                            <Badge
                                                variant={
                                                    user.roles.name === "owner" ||
                                                    user.roles.name === "admin"
                                                        ? "default"
                                                        : "secondary"
                                                }
                                                className="text-[10px]"
                                            >
                                                {user.roles.name}
                                            </Badge>
                                        </TableCell>
                                        <TableCell className="text-xs text-muted-foreground">
                                            {user.companies?.company_name ??
                                                "—"}
                                            {user.department
                                                ? ` (${user.department})`
                                                : ""}
                                        </TableCell>
                                        <TableCell>
                                            <Badge
                                                variant="outline"
                                                className="text-[10px]"
                                            >
                                                {ACCESS_SCOPE_LABELS[
                                                    user.access_scope
                                                ] ?? user.access_scope}
                                            </Badge>
                                        </TableCell>
                                        <TableCell>
                                            <Badge
                                                variant="outline"
                                                className={`text-[10px] ${
                                                    user.is_active
                                                        ? "border-success/30 bg-success/15 text-success"
                                                        : "border-destructive/30 bg-destructive/10 text-destructive"
                                                }`}
                                            >
                                                {user.is_active
                                                    ? "فعال"
                                                    : "غیرفعال"}
                                            </Badge>
                                        </TableCell>
                                        <TableCell className="text-[11px] text-muted-foreground">
                                            {formatPersianDate(user.created_at)}
                                        </TableCell>
                                        <TableCell className="text-left">
                                            {canManageTarget ? (
                                                <div className="flex items-center justify-end gap-1">
                                                    <Button
                                                        type="button"
                                                        variant="outline"
                                                        size="xs"
                                                        onClick={() =>
                                                            openEditModal(user)
                                                        }
                                                        className="gap-1 text-[11px]"
                                                    >
                                                        <Pencil size={12} />
                                                        ویرایش و دسترسی
                                                    </Button>

                                                    {user.id !==
                                                        currentActorId && (
                                                        <DropdownMenu>
                                                            <DropdownMenuTrigger
                                                                render={
                                                                    <Button
                                                                        type="button"
                                                                        variant="ghost"
                                                                        size="icon-xs"
                                                                        aria-label="عملیات کاربر"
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
                                                                        openEditModal(
                                                                            user,
                                                                        )
                                                                    }
                                                                >
                                                                    <Pencil />
                                                                    <span>
                                                                        ویرایش
                                                                        کاربر و
                                                                        دسترسی‌ها
                                                                    </span>
                                                                </DropdownMenuItem>
                                                                <DropdownMenuItem
                                                                    onClick={() =>
                                                                        handleToggleActive(
                                                                            user,
                                                                        )
                                                                    }
                                                                >
                                                                    <Power />
                                                                    <span>
                                                                        {user.is_active
                                                                            ? "غیرفعال‌سازی حساب"
                                                                            : "فعال‌سازی حساب"}
                                                                    </span>
                                                                </DropdownMenuItem>
                                                                {!isOwnerTarget && (
                                                                    <>
                                                                        <DropdownMenuSeparator />
                                                                        <DropdownMenuItem
                                                                            variant="destructive"
                                                                            onClick={() =>
                                                                                handleDeleteUser(
                                                                                    user,
                                                                                )
                                                                            }
                                                                        >
                                                                            <Trash2 />
                                                                            <span>
                                                                                حذف
                                                                                کاربر
                                                                            </span>
                                                                        </DropdownMenuItem>
                                                                    </>
                                                                )}
                                                            </DropdownMenuContent>
                                                        </DropdownMenu>
                                                    )}
                                                </div>
                                            ) : (
                                                <span className="text-[10px] text-muted-foreground">
                                                    محافظت‌شده
                                                </span>
                                            )}
                                        </TableCell>
                                    </TableRow>
                                );
                            })}
                        </TableBody>
                    </Table>
                    </div>
                </CardContent>
            </Card>

            {/* Add User Dialog (includes Attribute Permissions) */}
            <Dialog open={createOpen} onOpenChange={setCreateOpen}>
                <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-2xl">
                    <DialogHeader>
                        <DialogTitle className="text-base font-bold">
                            ایجاد کاربر جدید (B2B / Admin)
                        </DialogTitle>
                        <DialogDescription className="text-xs">
                            مشخصات حساب و مجوزهای دسترسی صفات را برای این کاربر
                            تنظیم کنید.
                        </DialogDescription>
                    </DialogHeader>

                    <form
                        onSubmit={createForm.handleSubmit(handleCreateSubmit)}
                        className="flex flex-col gap-4"
                    >
                        <div className="grid gap-3 sm:grid-cols-2">
                            <label className="flex flex-col gap-1 text-xs font-semibold">
                                نام <span className="text-primary">*</span>
                                <Input
                                    className="h-9 text-xs"
                                    {...createForm.register("firstName")}
                                />
                                {createForm.formState.errors.firstName && (
                                    <span className="font-normal text-destructive">
                                        {
                                            createForm.formState.errors
                                                .firstName.message
                                        }
                                    </span>
                                )}
                            </label>

                            <label className="flex flex-col gap-1 text-xs font-semibold">
                                نام خانوادگی{" "}
                                <span className="text-primary">*</span>
                                <Input
                                    className="h-9 text-xs"
                                    {...createForm.register("lastName")}
                                />
                                {createForm.formState.errors.lastName && (
                                    <span className="font-normal text-destructive">
                                        {
                                            createForm.formState.errors.lastName
                                                .message
                                        }
                                    </span>
                                )}
                            </label>

                            <label className="flex flex-col gap-1 text-xs font-semibold">
                                نام کاربری{" "}
                                <span className="text-primary">*</span>
                                <Input
                                    dir="ltr"
                                    placeholder="company_user"
                                    className="h-9 text-left text-xs"
                                    {...createForm.register("username")}
                                />
                                {createForm.formState.errors.username && (
                                    <span className="font-normal text-destructive">
                                        {
                                            createForm.formState.errors.username
                                                .message
                                        }
                                    </span>
                                )}
                            </label>

                            <label className="flex flex-col gap-1 text-xs font-semibold">
                                <span className="flex items-center justify-between">
                                    <span>
                                        رمز عبور{" "}
                                        <span className="text-primary">*</span>
                                    </span>
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="xs"
                                        onClick={() =>
                                            createForm.setValue(
                                                "password",
                                                generateRandomPassword(),
                                                { shouldValidate: true },
                                            )
                                        }
                                        className="h-5 gap-1 px-1.5 text-[10px] text-primary"
                                    >
                                        <KeyRound size={11} />
                                        تولید خودکار
                                    </Button>
                                </span>
                                <Input
                                    dir="ltr"
                                    type="text"
                                    placeholder="حداقل ۸ کاراکتر"
                                    className="h-9 text-left font-mono text-xs"
                                    {...createForm.register("password")}
                                />
                                {createForm.formState.errors.password && (
                                    <span className="font-normal text-destructive">
                                        {
                                            createForm.formState.errors.password
                                                .message
                                        }
                                    </span>
                                )}
                            </label>

                            <label className="flex flex-col gap-1 text-xs font-semibold">
                                نقش کاربری
                                <Controller
                                    control={createForm.control}
                                    name="roleId"
                                    render={({ field }) => {
                                        const selectedRole =
                                            assignableRoles.find(
                                                (r) =>
                                                    String(r.id) ===
                                                    String(field.value),
                                            );
                                        const roleItems = assignableRoles.map(
                                            (role) => ({
                                                value: String(role.id),
                                                label: `${role.name}${role.description ? ` — ${role.description}` : ""}`,
                                            }),
                                        );
                                        return (
                                            <Select
                                                value={
                                                    field.value
                                                        ? String(field.value)
                                                        : ""
                                                }
                                                items={roleItems}
                                                onValueChange={(val) => {
                                                    if (!val) return;
                                                    field.onChange(val);
                                                    const chosen = roles.find(
                                                        (r) =>
                                                            r.id ===
                                                            Number(val),
                                                    );
                                                    setCreateAttrPerms(
                                                        buildDraftPermissionsForRole(
                                                            chosen,
                                                        ),
                                                    );
                                                    createForm.setValue(
                                                        "accessScope",
                                                        getDefaultAccessScopeForRole(
                                                            chosen,
                                                        ),
                                                    );
                                                }}
                                            >
                                                <SelectTrigger className="h-9 w-full text-xs">
                                                    <SelectValue placeholder="انتخاب نقش کاربری">
                                                        {selectedRole
                                                            ? `${selectedRole.name}${selectedRole.description ? ` — ${selectedRole.description}` : ""}`
                                                            : undefined}
                                                    </SelectValue>
                                                </SelectTrigger>
                                                <SelectContent>
                                                    {roleItems.map((item) => (
                                                        <SelectItem
                                                            key={item.value}
                                                            value={item.value}
                                                        >
                                                            {item.label}
                                                        </SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                        );
                                    }}
                                />
                            </label>

                            <label className="flex flex-col gap-1 text-xs font-semibold">
                                محدوده دسترسی (ABAC)
                                <Controller
                                    control={createForm.control}
                                    name="accessScope"
                                    render={({ field }) => (
                                        <Select
                                            value={field.value}
                                            items={ACCESS_SCOPE_LABELS}
                                            onValueChange={(val) => {
                                                if (val) field.onChange(val);
                                            }}
                                        >
                                            <SelectTrigger className="h-9 w-full text-xs">
                                                <SelectValue>
                                                    {
                                                        ACCESS_SCOPE_LABELS[
                                                            field.value
                                                        ]
                                                    }
                                                </SelectValue>
                                            </SelectTrigger>
                                            <SelectContent>
                                                {Object.entries(
                                                    ACCESS_SCOPE_LABELS,
                                                ).map(([value, label]) => (
                                                    <SelectItem
                                                        key={value}
                                                        value={value}
                                                    >
                                                        {label}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    )}
                                />
                            </label>

                            <label className="flex flex-col gap-1 text-xs font-semibold">
                                انتخاب شرکت موجود
                                <Controller
                                    control={createForm.control}
                                    name="companyId"
                                    render={({ field }) => {
                                        const selectedCompany = companies.find(
                                            (c) =>
                                                String(c.id) ===
                                                String(field.value),
                                        );
                                        const companyItems = [
                                            {
                                                value: NO_COMPANY_VALUE,
                                                label: "— بدون شرکت / ایجاد شرکت جدید —",
                                            },
                                            ...companies.map((company) => ({
                                                value: String(company.id),
                                                label: company.company_name,
                                            })),
                                        ];
                                        return (
                                            <Select
                                                value={
                                                    field.value
                                                        ? String(field.value)
                                                        : NO_COMPANY_VALUE
                                                }
                                                items={companyItems}
                                                onValueChange={(val) => {
                                                    field.onChange(
                                                        !val ||
                                                            val ===
                                                                NO_COMPANY_VALUE
                                                            ? ""
                                                            : val,
                                                    );
                                                }}
                                            >
                                                <SelectTrigger className="h-9 w-full text-xs">
                                                    <SelectValue>
                                                        {selectedCompany
                                                            ? selectedCompany.company_name
                                                            : "— بدون شرکت / ایجاد شرکت جدید —"}
                                                    </SelectValue>
                                                </SelectTrigger>
                                                <SelectContent>
                                                    {companyItems.map(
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
                            </label>

                            <label className="flex flex-col gap-1 text-xs font-semibold">
                                یا ثبت شرکت جدید
                                <Input
                                    placeholder="نام شرکت جدید (اختیاری)"
                                    className="h-9 text-xs"
                                    {...createForm.register("newCompanyName")}
                                />
                            </label>
                        </div>

                        <label className="flex flex-col gap-1 text-xs font-semibold">
                            واحد / دپارتمان (اختیاری)
                            <Input
                                placeholder="مثال: بازرگانی، منابع انسانی"
                                className="h-9 text-xs"
                                {...createForm.register("department")}
                            />
                        </label>

                        <AttributePermissionsEditor
                            permissions={createAttrPerms}
                            onChange={setCreateAttrPerms}
                        />

                        {createForm.formState.errors.root && (
                            <p
                                role="alert"
                                className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive"
                            >
                                {createForm.formState.errors.root.message}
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
                                disabled={createForm.formState.isSubmitting}
                            >
                                {createForm.formState.isSubmitting
                                    ? "در حال ایجاد..."
                                    : "ساخت کاربر و ذخیره دسترسی‌ها"}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* Edit User Dialog (includes Per-User Attribute Permissions) */}
            <Dialog
                open={Boolean(editingUser)}
                onOpenChange={(open) => {
                    if (!open) setEditingUser(null);
                }}
            >
                <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-2xl">
                    <DialogHeader>
                        <DialogTitle className="text-base font-bold">
                            ویرایش کاربر و مجوز صفات{" "}
                            <span dir="ltr" className="font-mono text-primary">
                                @{editingUser?.username}
                            </span>
                        </DialogTitle>
                        <DialogDescription className="text-xs">
                            اطلاعات حساب و مجوز دسترسی صفات (RBAC + ABAC) را
                            به‌صورت اختصاصی برای این کاربر تنظیم کنید.
                        </DialogDescription>
                    </DialogHeader>

                    <form
                        onSubmit={editForm.handleSubmit(handleEditSubmit)}
                        className="flex flex-col gap-4"
                    >
                        <div className="grid gap-3 sm:grid-cols-2">
                            <label className="flex flex-col gap-1 text-xs font-semibold">
                                نام
                                <Input
                                    className="h-9 text-xs"
                                    {...editForm.register("firstName")}
                                />
                            </label>

                            <label className="flex flex-col gap-1 text-xs font-semibold">
                                نام خانوادگی
                                <Input
                                    className="h-9 text-xs"
                                    {...editForm.register("lastName")}
                                />
                            </label>

                            <label className="flex flex-col gap-1 text-xs font-semibold">
                                نقش کاربری
                                <Controller
                                    control={editForm.control}
                                    name="roleId"
                                    render={({ field }) => {
                                        const selectedRole =
                                            assignableRoles.find(
                                                (r) =>
                                                    String(r.id) ===
                                                    String(field.value),
                                            );
                                        const roleItems = assignableRoles.map(
                                            (role) => ({
                                                value: String(role.id),
                                                label: role.name,
                                            }),
                                        );
                                        return (
                                            <Select
                                                value={
                                                    field.value
                                                        ? String(field.value)
                                                        : ""
                                                }
                                                items={roleItems}
                                                onValueChange={(val) => {
                                                    if (val)
                                                        field.onChange(val);
                                                }}
                                            >
                                                <SelectTrigger className="h-9 w-full text-xs">
                                                    <SelectValue placeholder="انتخاب نقش کاربری">
                                                        {selectedRole?.name}
                                                    </SelectValue>
                                                </SelectTrigger>
                                                <SelectContent>
                                                    {roleItems.map((item) => (
                                                        <SelectItem
                                                            key={item.value}
                                                            value={item.value}
                                                        >
                                                            {item.label}
                                                        </SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                        );
                                    }}
                                />
                            </label>

                            <label className="flex flex-col gap-1 text-xs font-semibold">
                                محدوده دسترسی (ABAC)
                                <Controller
                                    control={editForm.control}
                                    name="accessScope"
                                    render={({ field }) => (
                                        <Select
                                            value={field.value}
                                            items={ACCESS_SCOPE_LABELS}
                                            onValueChange={(val) => {
                                                if (val) field.onChange(val);
                                            }}
                                        >
                                            <SelectTrigger className="h-9 w-full text-xs">
                                                <SelectValue>
                                                    {
                                                        ACCESS_SCOPE_LABELS[
                                                            field.value
                                                        ]
                                                    }
                                                </SelectValue>
                                            </SelectTrigger>
                                            <SelectContent>
                                                {Object.entries(
                                                    ACCESS_SCOPE_LABELS,
                                                ).map(([value, label]) => (
                                                    <SelectItem
                                                        key={value}
                                                        value={value}
                                                    >
                                                        {label}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    )}
                                />
                            </label>

                            <label className="flex flex-col gap-1 text-xs font-semibold">
                                شرکت
                                <Controller
                                    control={editForm.control}
                                    name="companyId"
                                    render={({ field }) => {
                                        const selectedCompany = companies.find(
                                            (c) =>
                                                String(c.id) ===
                                                String(field.value),
                                        );
                                        const companyItems = [
                                            {
                                                value: NO_COMPANY_VALUE,
                                                label: "— بدون شرکت —",
                                            },
                                            ...companies.map((company) => ({
                                                value: String(company.id),
                                                label: company.company_name,
                                            })),
                                        ];
                                        return (
                                            <Select
                                                value={
                                                    field.value
                                                        ? String(field.value)
                                                        : NO_COMPANY_VALUE
                                                }
                                                items={companyItems}
                                                onValueChange={(val) => {
                                                    field.onChange(
                                                        !val ||
                                                            val ===
                                                                NO_COMPANY_VALUE
                                                            ? ""
                                                            : val,
                                                    );
                                                }}
                                            >
                                                <SelectTrigger className="h-9 w-full text-xs">
                                                    <SelectValue>
                                                        {selectedCompany
                                                            ? selectedCompany.company_name
                                                            : "— بدون شرکت —"}
                                                    </SelectValue>
                                                </SelectTrigger>
                                                <SelectContent>
                                                    {companyItems.map(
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
                            </label>

                            <label className="flex flex-col gap-1 text-xs font-semibold">
                                واحد / دپارتمان
                                <Input
                                    className="h-9 text-xs"
                                    {...editForm.register("department")}
                                />
                            </label>
                        </div>

                        <label className="flex flex-col gap-1 text-xs font-semibold">
                            تغییر رمز عبور (در صورت نیاز وارد کنید)
                            <Input
                                dir="ltr"
                                type="password"
                                placeholder="بدون تغییر خالی بگذارید"
                                className="h-9 text-left text-xs"
                                {...editForm.register("password")}
                            />
                            {editForm.formState.errors.password && (
                                <span className="font-normal text-destructive">
                                    {editForm.formState.errors.password.message}
                                </span>
                            )}
                        </label>

                        <AttributePermissionsEditor
                            permissions={editAttrPerms}
                            onChange={setEditAttrPerms}
                        />

                        {editForm.formState.errors.root && (
                            <p
                                role="alert"
                                className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive"
                            >
                                {editForm.formState.errors.root.message}
                            </p>
                        )}

                        <DialogFooter>
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setEditingUser(null)}
                            >
                                انصراف
                            </Button>
                            <Button
                                type="submit"
                                disabled={editForm.formState.isSubmitting}
                            >
                                {editForm.formState.isSubmitting
                                    ? "در حال ذخیره..."
                                    : "ذخیره تغییرات و دسترسی‌ها"}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </div>
    );
}

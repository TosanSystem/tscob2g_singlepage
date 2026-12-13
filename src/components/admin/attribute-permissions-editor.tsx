"use client";

import { Shield } from "lucide-react";

import { Checkbox } from "@/components/ui/checkbox";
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
    GIFT_REQUEST_ATTRIBUTE_LABELS,
} from "@/features/admin/constants";
import type { AccessScope } from "@/features/auth/types";

export type UserAttrPermDraft = {
    resource: string;
    attribute: string;
    can_read: boolean;
    can_edit: boolean;
    scope_rule: AccessScope;
};

export function AttributePermissionsEditor({
    permissions,
    onChange,
    disabled = false,
}: {
    permissions: UserAttrPermDraft[];
    onChange: (next: UserAttrPermDraft[]) => void;
    disabled?: boolean;
}) {
    function updateItem(
        attribute: string,
        patch: Partial<Pick<UserAttrPermDraft, "can_read" | "can_edit" | "scope_rule">>,
    ) {
        onChange(
            permissions.map((item) =>
                item.attribute === attribute ? { ...item, ...patch } : item,
            ),
        );
    }

    return (
        <div className="flex flex-col gap-2 rounded-xl border border-border bg-muted/20 p-3">
            <div className="flex items-center gap-1.5 text-xs font-bold text-foreground">
                <Shield size={14} className="text-primary" />
                <span>مجوز دسترسی صفات (RBAC + ABAC)</span>
            </div>
            <p className="text-[11px] text-muted-foreground">
                تنظیم سطح مشاهده و ویرایش هر فیلد درخواست هدیه برای این کاربر
            </p>

            <div className="rounded-lg border border-border bg-card">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>صفت</TableHead>
                            <TableHead>مشاهده</TableHead>
                            <TableHead>ویرایش</TableHead>
                            <TableHead>محدوده</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {permissions.map((perm) => (
                            <TableRow key={`${perm.resource}-${perm.attribute}`}>
                                <TableCell>
                                    <span className="font-medium">
                                        {GIFT_REQUEST_ATTRIBUTE_LABELS[
                                            perm.attribute
                                        ] ?? perm.attribute}
                                    </span>
                                </TableCell>
                                <TableCell>
                                    <Checkbox
                                        disabled={disabled}
                                        checked={perm.can_read}
                                        onCheckedChange={(checked) =>
                                            updateItem(perm.attribute, {
                                                can_read: checked === true,
                                            })
                                        }
                                        aria-label={`مشاهده ${perm.attribute}`}
                                    />
                                </TableCell>
                                <TableCell>
                                    <Checkbox
                                        disabled={disabled}
                                        checked={perm.can_edit}
                                        onCheckedChange={(checked) =>
                                            updateItem(perm.attribute, {
                                                can_edit: checked === true,
                                            })
                                        }
                                        aria-label={`ویرایش ${perm.attribute}`}
                                    />
                                </TableCell>
                                <TableCell>
                                    <select
                                        disabled={disabled}
                                        value={perm.scope_rule}
                                        onChange={(e) =>
                                            updateItem(perm.attribute, {
                                                scope_rule: e.target
                                                    .value as AccessScope,
                                            })
                                        }
                                        className="h-7 rounded-md border border-input bg-background px-1.5 text-[10px] outline-none disabled:opacity-50"
                                    >
                                        {Object.entries(ACCESS_SCOPE_LABELS).map(
                                            ([val, label]) => (
                                                <option key={val} value={val}>
                                                    {label}
                                                </option>
                                            ),
                                        )}
                                    </select>
                                </TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </div>
        </div>
    );
}

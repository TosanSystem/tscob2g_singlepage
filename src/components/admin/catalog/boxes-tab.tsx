"use client";

import { ChevronDown, Plus, Save, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState, type Dispatch, type SetStateAction } from "react";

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
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import {
    BOX_SIZE_CODES,
    type AdminBoxRow,
} from "@/features/admin/catalog-types";
import { formatPersianNumber } from "@/features/admin/constants";
import {
    BOX_GRADE_CODES,
    BOX_GRADE_LABELS,
    formatToman,
    type BoxGradeCode,
} from "@/features/gift-configurator/pricing";
import {
    getBoxProductLimit,
    type BoxSizeCode,
} from "@/features/gift-configurator/types";

type BoxDraft = {
    name: string;
    grades: Record<BoxGradeCode, { label: string; price: string }>;
};

function buildBoxDraft(box: AdminBoxRow): BoxDraft {
    const gradesMap = {} as Record<
        BoxGradeCode,
        { label: string; price: string }
    >;

    for (const code of BOX_GRADE_CODES) {
        const match = box.box_grades.find((g) => g.grade === code);
        gradesMap[code] = {
            label: match?.label ?? BOX_GRADE_LABELS[code],
            price: String(match?.price ?? 0),
        };
    }

    return {
        name: box.name,
        grades: gradesMap,
    };
}

export function BoxesTab({
    boxes,
    canManageCatalog,
    canManagePrices,
    onBoxesChange,
}: {
    boxes: AdminBoxRow[];
    canManageCatalog: boolean;
    canManagePrices: boolean;
    onBoxesChange: Dispatch<SetStateAction<AdminBoxRow[]>>;
}) {
    const router = useRouter();
    const [drafts, setDrafts] = useState<Record<number, BoxDraft>>(() =>
        Object.fromEntries(boxes.map((box) => [box.id, buildBoxDraft(box)])),
    );
    const [savingBoxId, setSavingBoxId] = useState<number | null>(null);
    const [expandedBoxIds, setExpandedBoxIds] = useState<
        Record<number, boolean>
    >({});
    const [deleteTarget, setDeleteTarget] = useState<AdminBoxRow | null>(null);

    function toggleBoxExpanded(boxId: number) {
        setExpandedBoxIds((prev) => ({
            ...prev,
            [boxId]: !prev[boxId],
        }));
    }
    const [deleting, setDeleting] = useState(false);

    const [createOpen, setCreateOpen] = useState(false);
    const [createCode, setCreateCode] = useState<BoxSizeCode>("S");
    const [createName, setCreateName] = useState("");
    const [createGrades, setCreateGrades] = useState<
        Record<BoxGradeCode, { label: string; price: string }>
    >({
        NORMAL: { label: BOX_GRADE_LABELS.NORMAL, price: "0" },
        C: { label: BOX_GRADE_LABELS.C, price: "0" },
        B: { label: BOX_GRADE_LABELS.B, price: "0" },
        A: { label: BOX_GRADE_LABELS.A, price: "0" },
    });
    const [creating, setCreating] = useState(false);

    const [actionError, setActionError] = useState<string | null>(null);
    const [actionSuccess, setActionSuccess] = useState<string | null>(null);

    useEffect(() => {
        setDrafts(
            Object.fromEntries(
                boxes.map((box) => [box.id, buildBoxDraft(box)]),
            ),
        );
    }, [boxes]);

    const existingCodes = new Set(boxes.map((b) => b.code));
    const availableCodesToAdd = BOX_SIZE_CODES.filter(
        (c) => !existingCodes.has(c),
    );

    function updateDraftName(boxId: number, name: string) {
        setDrafts((prev) => ({
            ...prev,
            [boxId]: {
                ...prev[boxId],
                name,
            },
        }));
    }

    function updateDraftGrade(
        boxId: number,
        grade: BoxGradeCode,
        field: "label" | "price",
        value: string,
    ) {
        setDrafts((prev) => ({
            ...prev,
            [boxId]: {
                ...prev[boxId],
                grades: {
                    ...prev[boxId].grades,
                    [grade]: {
                        ...prev[boxId].grades[grade],
                        [field]: value,
                    },
                },
            },
        }));
    }

    async function handleSaveBox(box: AdminBoxRow) {
        const draft = drafts[box.id];
        if (!draft) return;

        if (draft.name.trim().length < 2) {
            setActionError("نام جعبه حداقل باید ۲ کاراکتر باشد.");
            return;
        }

        const gradesPayload = BOX_GRADE_CODES.map((code) => ({
            grade: code,
            label: draft.grades[code].label.trim() || BOX_GRADE_LABELS[code],
            price: draft.grades[code].price.trim(),
        }));

        if (gradesPayload.some((g) => !/^\d+$/.test(g.price))) {
            setActionError("قیمت تمام گریدها باید عدد صحیح غیرمنفی باشد.");
            return;
        }

        setSavingBoxId(box.id);
        setActionError(null);
        setActionSuccess(null);

        try {
            const response = await fetch(`/api/admin/boxes/${box.id}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    name: draft.name.trim(),
                    grades: gradesPayload.map((g) => ({
                        grade: g.grade,
                        label: g.label,
                        price: Number(g.price),
                    })),
                }),
            });

            const result = (await response.json().catch(() => null)) as {
                box?: AdminBoxRow;
                error?: string;
            } | null;

            if (!response.ok || !result?.box) {
                setActionError(result?.error ?? "ذخیره اطلاعات جعبه انجام نشد.");
                return;
            }

            onBoxesChange((prev) =>
                prev.map((item) =>
                    item.id === box.id ? result.box! : item,
                ),
            );
            setActionSuccess(
                `تغییرات جعبه ${result.box.name} (${result.box.code}) ذخیره شد.`,
            );
            router.refresh();
        } catch {
            setActionError("خطا در ارتباط با سرور.");
        } finally {
            setSavingBoxId(null);
        }
    }

    function openCreateModal() {
        if (availableCodesToAdd.length === 0) return;
        setActionError(null);
        setActionSuccess(null);
        setCreateCode(availableCodesToAdd[0]);
        setCreateName("");
        setCreateGrades({
            NORMAL: { label: BOX_GRADE_LABELS.NORMAL, price: "0" },
            C: { label: BOX_GRADE_LABELS.C, price: "0" },
            B: { label: BOX_GRADE_LABELS.B, price: "0" },
            A: { label: BOX_GRADE_LABELS.A, price: "0" },
        });
        setCreateOpen(true);
    }

    async function handleCreateBox() {
        if (createName.trim().length < 2) {
            setActionError("نام جعبه حداقل باید ۲ کاراکتر باشد.");
            return;
        }

        const gradesPayload = BOX_GRADE_CODES.map((code) => ({
            grade: code,
            label: createGrades[code].label.trim() || BOX_GRADE_LABELS[code],
            price: createGrades[code].price.trim(),
        }));

        if (gradesPayload.some((g) => !/^\d+$/.test(g.price))) {
            setActionError("قیمت گریدها باید عدد صحیح غیرمنفی باشد.");
            return;
        }

        setCreating(true);
        setActionError(null);

        try {
            const response = await fetch("/api/admin/boxes", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    code: createCode,
                    name: createName.trim(),
                    grades: gradesPayload.map((g) => ({
                        grade: g.grade,
                        label: g.label,
                        price: Number(g.price),
                    })),
                }),
            });

            const result = (await response.json().catch(() => null)) as {
                box?: AdminBoxRow;
                error?: string;
            } | null;

            if (!response.ok || !result?.box) {
                setActionError(result?.error ?? "ایجاد جعبه انجام نشد.");
                return;
            }

            onBoxesChange((prev) => [...prev, result.box!]);
            setCreateOpen(false);
            setActionSuccess(`جعبه «${result.box.name}» با موفقیت ایجاد شد.`);
            router.refresh();
        } catch {
            setActionError("خطا در ارتباط با سرور.");
        } finally {
            setCreating(false);
        }
    }

    async function handleConfirmDelete() {
        if (!deleteTarget) return;
        setDeleting(true);
        setActionError(null);
        setActionSuccess(null);

        try {
            const response = await fetch(`/api/admin/boxes/${deleteTarget.id}`, {
                method: "DELETE",
            });

            const result = (await response.json().catch(() => null)) as {
                error?: string;
            } | null;

            if (!response.ok) {
                setActionError(result?.error ?? "حذف جعبه انجام نشد.");
                setDeleteTarget(null);
                return;
            }

            onBoxesChange((prev) =>
                prev.filter((item) => item.id !== deleteTarget.id),
            );
            setActionSuccess(`جعبه «${deleteTarget.name}» حذف شد.`);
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
            <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-muted-foreground">
                    تنظیم نام جعبه‌ها و قیمت هر یک از ۴ گرید بسته‌بندی (استاندارد
                    پیش‌فرض، A، B و C) به تومان
                </p>

                {canManageCatalog && availableCodesToAdd.length > 0 && (
                    <Button
                        type="button"
                        size="sm"
                        onClick={openCreateModal}
                        className="gap-1.5 text-xs font-bold"
                    >
                        <Plus size={15} />
                        افزودن جعبه جدید
                    </Button>
                )}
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

            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {boxes.map((box) => {
                    const draft = drafts[box.id] ?? buildBoxDraft(box);
                    const isSaving = savingBoxId === box.id;
                    const isExpanded = Boolean(expandedBoxIds[box.id]);

                    return (
                        <Card key={box.id} className="justify-between py-4">
                            <CardHeader
                                onClick={() => toggleBoxExpanded(box.id)}
                                className="cursor-pointer px-4 pb-2 md:cursor-default"
                            >
                                <div className="flex items-center gap-2">
                                    <Badge className="font-mono text-xs font-black">
                                        {box.code}
                                    </Badge>
                                    <CardTitle className="text-sm font-bold">
                                        {box.name}
                                    </CardTitle>
                                </div>
                                <CardDescription className="text-[11px]">
                                    سقف ظرفیت:{" "}
                                    {formatPersianNumber(
                                        getBoxProductLimit(box.code),
                                    )}{" "}
                                    محصول |{" "}
                                    {formatPersianNumber(box.requestCount)}{" "}
                                    درخواست
                                </CardDescription>
                                <CardAction className="flex items-center gap-1.5">
                                    <Badge
                                        variant="outline"
                                        className="text-[10px] md:hidden"
                                    >
                                        {formatPersianNumber(
                                            BOX_GRADE_CODES.length,
                                        )}{" "}
                                        گرید
                                    </Badge>
                                    {canManageCatalog && (
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="icon-xs"
                                            disabled={box.requestCount > 0}
                                            title={
                                                box.requestCount > 0
                                                    ? "جعبه دارای درخواست ثبت‌شده قابل حذف نیست"
                                                    : "حذف جعبه"
                                            }
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                setDeleteTarget(box);
                                            }}
                                            className="text-destructive"
                                        >
                                            <Trash2 size={14} />
                                        </Button>
                                    )}
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="icon-xs"
                                        aria-expanded={isExpanded}
                                        aria-label={
                                            isExpanded
                                                ? `بستن تنظیمات گریدهای ${box.name}`
                                                : `باز کردن تنظیمات گریدهای ${box.name}`
                                        }
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            toggleBoxExpanded(box.id);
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
                                } flex-col gap-3 md:flex`}
                            >
                                <CardContent className="flex flex-col gap-3 px-4 pt-1">
                                    <label className="flex flex-col gap-1 text-xs font-semibold">
                                        نام نمایشی جعبه
                                        <Input
                                            disabled={!canManageCatalog}
                                            value={draft.name}
                                            onChange={(e) =>
                                                updateDraftName(
                                                    box.id,
                                                    e.target.value,
                                                )
                                            }
                                            className="h-9 text-xs"
                                        />
                                    </label>

                                    <Separator />

                                    <div className="flex flex-col gap-2.5">
                                        <p className="text-xs font-bold">
                                            قیمت گریدهای بسته‌بندی (تومان)
                                        </p>

                                        {BOX_GRADE_CODES.map((gradeCode) => {
                                            const g = draft.grades[gradeCode];
                                            const numericValid = /^\d+$/.test(
                                                g.price.trim(),
                                            );

                                            return (
                                                <div
                                                    key={gradeCode}
                                                    className="flex flex-col gap-1.5 rounded-lg border border-border bg-muted/25 p-2.5"
                                                >
                                                    <div className="flex items-center justify-between gap-2">
                                                        <Badge
                                                            variant={
                                                                gradeCode ===
                                                                "NORMAL"
                                                                    ? "secondary"
                                                                    : "outline"
                                                            }
                                                            className="text-[10px]"
                                                        >
                                                            {gradeCode ===
                                                            "NORMAL"
                                                                ? "NORMAL (پیش‌فرض مخفی)"
                                                                : `گرید ${gradeCode}`}
                                                        </Badge>
                                                        <span className="text-[10px] font-semibold text-primary tabular-nums">
                                                            {numericValid
                                                                ? formatToman(
                                                                      Number(
                                                                          g.price.trim(),
                                                                      ),
                                                                  )
                                                                : "نامعتبر"}
                                                        </span>
                                                    </div>

                                                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                                                        <Input
                                                            disabled={
                                                                !canManageCatalog
                                                            }
                                                            value={g.label}
                                                            onChange={(e) =>
                                                                updateDraftGrade(
                                                                    box.id,
                                                                    gradeCode,
                                                                    "label",
                                                                    e.target
                                                                        .value,
                                                                )
                                                            }
                                                            placeholder="عنوان"
                                                            className="h-8 bg-card text-[11px]"
                                                        />
                                                        <Input
                                                            dir="ltr"
                                                            inputMode="numeric"
                                                            disabled={
                                                                !canManagePrices
                                                            }
                                                            value={g.price}
                                                            onChange={(e) =>
                                                                updateDraftGrade(
                                                                    box.id,
                                                                    gradeCode,
                                                                    "price",
                                                                    e.target
                                                                        .value,
                                                                )
                                                            }
                                                            placeholder="قیمت تومان"
                                                            className="h-8 bg-card text-left font-mono text-[11px]"
                                                        />
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </CardContent>

                                <CardFooter className="border-0 bg-transparent px-4 pt-1">
                                    <Button
                                        type="button"
                                        size="sm"
                                        disabled={isSaving || !canManagePrices}
                                        onClick={() => handleSaveBox(box)}
                                        className="w-full gap-1.5 text-xs font-bold"
                                    >
                                        <Save size={14} />
                                        {isSaving
                                            ? "در حال ذخیره..."
                                            : canManageCatalog
                                              ? `ذخیره جعبه ${box.code}`
                                              : `ذخیره قیمت‌های جعبه ${box.code}`}
                                    </Button>
                                </CardFooter>
                            </div>
                        </Card>
                    );
                })}
            </div>

            {/* Create Missing Box Dialog */}
            <Dialog open={createOpen} onOpenChange={setCreateOpen}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle className="text-base font-bold">
                            افزودن جعبه جدید
                        </DialogTitle>
                        <DialogDescription className="text-xs">
                            سایز جعبه و قیمت گریدهای آن را تعیین کنید.
                        </DialogDescription>
                    </DialogHeader>

                    <div className="flex flex-col gap-3">
                        <div className="grid grid-cols-2 gap-3">
                            <label className="flex flex-col gap-1 text-xs font-semibold">
                                کد سایز
                                <Select
                                    value={createCode}
                                    onValueChange={(val) => {
                                        if (val) {
                                            setCreateCode(val as BoxSizeCode);
                                        }
                                    }}
                                >
                                    <SelectTrigger className="h-9 w-full text-xs">
                                        <SelectValue>
                                            {createCode}
                                        </SelectValue>
                                    </SelectTrigger>
                                    <SelectContent>
                                        {availableCodesToAdd.map((code) => (
                                            <SelectItem key={code} value={code}>
                                                {code}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </label>

                            <label className="flex flex-col gap-1 text-xs font-semibold">
                                نام جعبه
                                <Input
                                    value={createName}
                                    onChange={(e) =>
                                        setCreateName(e.target.value)
                                    }
                                    placeholder="مثال: جعبه کوچک"
                                    className="h-9 text-xs"
                                />
                            </label>
                        </div>

                        {BOX_GRADE_CODES.map((code) => (
                            <div
                                key={code}
                                className="grid grid-cols-2 items-center gap-2 rounded-lg border border-border p-2"
                            >
                                <span className="text-xs font-semibold">
                                    {BOX_GRADE_LABELS[code]} ({code})
                                </span>
                                <Input
                                    dir="ltr"
                                    inputMode="numeric"
                                    value={createGrades[code].price}
                                    onChange={(e) =>
                                        setCreateGrades((prev) => ({
                                            ...prev,
                                            [code]: {
                                                ...prev[code],
                                                price: e.target.value,
                                            },
                                        }))
                                    }
                                    placeholder="قیمت (تومان)"
                                    className="h-8 text-left font-mono text-xs"
                                />
                            </div>
                        ))}
                    </div>

                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => setCreateOpen(false)}
                        >
                            انصراف
                        </Button>
                        <Button
                            type="button"
                            disabled={creating}
                            onClick={handleCreateBox}
                        >
                            {creating ? "در حال ایجاد..." : "ایجاد جعبه"}
                        </Button>
                    </DialogFooter>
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
                            تایید حذف جعبه
                        </DialogTitle>
                        <DialogDescription className="text-xs">
                            آیا از حذف جعبه «{deleteTarget?.name}» اطمینان
                            دارید؟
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

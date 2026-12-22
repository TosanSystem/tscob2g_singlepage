import "server-only";

import ExcelJS from "exceljs";

import type { gift_requests_status } from "@/../generated/prisma/client";
import {
    formatPersianDateTime,
    GIFT_STATUS_META,
    resolveVisitorRequestLabel,
} from "@/features/admin/constants";
import type { AdminGiftRequestRow } from "@/features/admin/request-types";
import type { AuthActor } from "@/features/auth/types";
import { BOX_GRADE_LABELS } from "@/features/gift-configurator/pricing";
import { canReadAttribute } from "@/lib/auth/access-control";

/**
 * TSCO Corporate Light Theme palette converted from CSS OKLCH tokens in src/app/globals.css.
 */
const THEME = {
    fontFamily: "Yekan Bakh",
    primary: "FFFF428D",
    primaryDark: "FFC81E68",
    accentSoft: "FFFFF0F6",
    foreground: "FF191A1E",
    white: "FFFFFFFF",
    muted: "FFF4F5F6",
    zebra: "FFF7F7F9",
    mutedText: "FF6F7179",
    border: "FFE3E5E7",
    successText: "FF1A843F",
    warningText: "FF8A5A00",
    infoText: "FF1D6FA8",
} as const;

const STATUS_STYLE_MAP: Record<
    gift_requests_status,
    { fill: string; text: string }
> = {
    AWAITING_CONFIRMATION: { fill: "FFFDF5DE", text: THEME.warningText },
    CONFIRMED: { fill: "FFE6F3FB", text: THEME.infoText },
    PREPARING: { fill: THEME.accentSoft, text: THEME.primaryDark },
    READY_FOR_DELIVERY: { fill: "FFFFEAF2", text: THEME.primary },
    DELIVERED: { fill: "FFE4F6EA", text: THEME.successText },
    CANCELLED: { fill: THEME.muted, text: THEME.mutedText },
};

const CELL_BORDER: Partial<ExcelJS.Borders> = {
    top: { style: "thin", color: { argb: THEME.border } },
    left: { style: "thin", color: { argb: THEME.border } },
    bottom: { style: "thin", color: { argb: THEME.border } },
    right: { style: "thin", color: { argb: THEME.border } },
};

export type ExportRequestsFilters = {
    query?: string;
    status?: gift_requests_status | null;
    boxCode?: string | null;
};

type SheetColumnConfig = {
    key: string;
    width: number;
    header: string;
};

const MAIN_COLUMNS: SheetColumnConfig[] = [
    { key: "index", width: 8, header: "ردیف" },
    { key: "trackingCode", width: 22, header: "کد پیگیری" },
    { key: "status", width: 18, header: "وضعیت" },
    { key: "contactName", width: 22, header: "نام درخواست‌کننده" },
    { key: "jobTitle", width: 18, header: "سمت" },
    { key: "phone", width: 16, header: "شماره تماس" },
    { key: "company", width: 24, header: "نام شرکت" },
    { key: "boxSize", width: 18, header: "سایز جعبه" },
    { key: "boxGrade", width: 14, header: "گرید جعبه" },
    { key: "itemCount", width: 12, header: "تعداد اقلام" },
    { key: "itemsSummary", width: 42, header: "اقلام انتخابی" },
    { key: "boxPrice", width: 18, header: "مبلغ جعبه (تومان)" },
    { key: "totalPrice", width: 20, header: "مبلغ کل (تومان)" },
    { key: "visitorRequests", width: 30, header: "درخواست‌های بازدیدکننده" },
    { key: "notes", width: 28, header: "یادداشت توضیحات" },
    { key: "submittedAt", width: 18, header: "تاریخ ثبت" },
];

const ITEMS_COLUMNS: SheetColumnConfig[] = [
    { key: "index", width: 8, header: "ردیف" },
    { key: "trackingCode", width: 22, header: "کد پیگیری سفارش" },
    { key: "status", width: 18, header: "وضعیت سفارش" },
    { key: "company", width: 24, header: "نام شرکت" },
    { key: "contactName", width: 22, header: "نام درخواست‌کننده" },
    { key: "boxSummary", width: 22, header: "جعبه و گرید" },
    { key: "productName", width: 34, header: "نام محصول" },
    { key: "sku", width: 18, header: "کد کالا (SKU)" },
    { key: "quantity", width: 12, header: "تعداد" },
    { key: "unitPrice", width: 18, header: "قیمت واحد (تومان)" },
    { key: "submittedAt", width: 18, header: "تاریخ ثبت" },
];

function sanitizeExcelString(value: string): string {
    return /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
}

function applySheetHeaderBanner(
    sheet: ExcelJS.Worksheet,
    lastColLetter: string,
    title: string,
    metadataText: string,
) {
    sheet.mergeCells(`A1:${lastColLetter}1`);
    const titleRow = sheet.getRow(1);
    titleRow.height = 38;
    const titleCell = sheet.getCell("A1");
    titleCell.value = title;
    titleCell.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: THEME.primary },
    };
    titleCell.font = {
        name: THEME.fontFamily,
        size: 14,
        bold: true,
        color: { argb: THEME.white },
    };
    titleCell.alignment = {
        horizontal: "right",
        vertical: "middle",
        indent: 1,
    };

    sheet.mergeCells(`A2:${lastColLetter}2`);
    const metaRow = sheet.getRow(2);
    metaRow.height = 24;
    const metaCell = sheet.getCell("A2");
    metaCell.value = metadataText;
    metaCell.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: THEME.accentSoft },
    };
    metaCell.font = {
        name: THEME.fontFamily,
        size: 9.5,
        color: { argb: THEME.foreground },
    };
    metaCell.alignment = {
        horizontal: "right",
        vertical: "middle",
        indent: 1,
    };
    metaCell.border = {
        bottom: { style: "thin", color: { argb: THEME.primary } },
    };
}

function applyDarkTableHeader(
    sheet: ExcelJS.Worksheet,
    rowNumber: number,
    columns: SheetColumnConfig[],
) {
    const headerRow = sheet.getRow(rowNumber);
    headerRow.height = 28;

    columns.forEach((col, index) => {
        const cell = headerRow.getCell(index + 1);
        cell.value = col.header;
        cell.fill = {
            type: "pattern",
            pattern: "solid",
            fgColor: { argb: THEME.foreground },
        };
        cell.font = {
            name: THEME.fontFamily,
            size: 10,
            bold: true,
            color: { argb: THEME.white },
        };
        cell.alignment = {
            horizontal: "center",
            vertical: "middle",
            wrapText: true,
        };
        cell.border = {
            top: { style: "thin", color: { argb: THEME.foreground } },
            left: { style: "thin", color: { argb: THEME.border } },
            right: { style: "thin", color: { argb: THEME.border } },
            bottom: { style: "medium", color: { argb: THEME.primary } },
        };
    });

    const lastColLetter = sheet.getColumn(columns.length).letter;
    sheet.autoFilter = `A${rowNumber}:${lastColLetter}${rowNumber}`;
}

function applyStatusBadgeStyle(
    cell: ExcelJS.Cell,
    status: gift_requests_status,
    restricted: boolean,
) {
    if (restricted) {
        cell.fill = {
            type: "pattern",
            pattern: "solid",
            fgColor: { argb: THEME.muted },
        };
        cell.font = {
            name: THEME.fontFamily,
            size: 9.5,
            color: { argb: THEME.mutedText },
        };
        cell.alignment = { horizontal: "center", vertical: "middle" };
        return;
    }

    const style = STATUS_STYLE_MAP[status];
    cell.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: style.fill },
    };
    cell.font = {
        name: THEME.fontFamily,
        size: 9.5,
        bold: true,
        color: { argb: style.text },
    };
    cell.alignment = { horizontal: "center", vertical: "middle" };
}

function styleKpiCard(
    sheet: ExcelJS.Worksheet,
    startCol: string,
    endCol: string,
    label: string,
    value: number,
    accentHex: string,
    numFmt: string,
) {
    sheet.mergeCells(`${startCol}4:${endCol}4`);
    sheet.mergeCells(`${startCol}5:${endCol}5`);

    const labelCell = sheet.getCell(`${startCol}4`);
    labelCell.value = label;
    labelCell.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: THEME.white },
    };
    labelCell.font = {
        name: THEME.fontFamily,
        size: 9.5,
        bold: true,
        color: { argb: THEME.mutedText },
    };
    labelCell.alignment = { horizontal: "center", vertical: "middle" };

    const valueCell = sheet.getCell(`${startCol}5`);
    valueCell.value = value;
    valueCell.numFmt = numFmt;
    valueCell.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: THEME.white },
    };
    valueCell.font = {
        name: THEME.fontFamily,
        size: 13,
        bold: true,
        color: { argb: accentHex },
    };
    valueCell.alignment = { horizontal: "center", vertical: "middle" };

    const startIdx = sheet.getColumn(startCol).number;
    const endIdx = sheet.getColumn(endCol).number;
    for (let colIdx = startIdx; colIdx <= endIdx; colIdx += 1) {
        const topCell = sheet.getRow(4).getCell(colIdx);
        const bottomCell = sheet.getRow(5).getCell(colIdx);

        topCell.border = {
            top: { style: "medium", color: { argb: accentHex } },
            left:
                colIdx === startIdx
                    ? { style: "thin", color: { argb: THEME.border } }
                    : undefined,
            right:
                colIdx === endIdx
                    ? { style: "thin", color: { argb: THEME.border } }
                    : undefined,
        };
        bottomCell.border = {
            bottom: { style: "thin", color: { argb: THEME.border } },
            left:
                colIdx === startIdx
                    ? { style: "thin", color: { argb: THEME.border } }
                    : undefined,
            right:
                colIdx === endIdx
                    ? { style: "thin", color: { argb: THEME.border } }
                    : undefined,
        };
    }
}

export async function buildRequestsExcelBuffer({
    requests,
    actor,
    filters,
}: {
    requests: AdminGiftRequestRow[];
    actor: AuthActor;
    filters: ExportRequestsFilters;
}): Promise<Uint8Array> {
    const workbook = new ExcelJS.Workbook();
    workbook.creator = "TSCO B2G Platform";
    workbook.created = new Date();

    const canReadStatus = canReadAttribute(actor, "gift_requests", "status");
    const canReadContactName = canReadAttribute(
        actor,
        "gift_requests",
        "contact_name",
    );
    const canReadJobTitle = canReadAttribute(
        actor,
        "gift_requests",
        "contact_job_title",
    );
    const canReadPhone = canReadAttribute(
        actor,
        "gift_requests",
        "contact_phone",
    );
    const canReadCompany = canReadAttribute(
        actor,
        "gift_requests",
        "company_name_snapshot",
    );
    const canReadBoxSize = canReadAttribute(
        actor,
        "gift_requests",
        "box_size_id",
    );
    const canReadVisitorRequests = canReadAttribute(
        actor,
        "gift_requests",
        "visitor_requests",
    );
    const canReadNotes = canReadAttribute(
        actor,
        "gift_requests",
        "customer_notes",
    );

    const actorDisplay =
        `${actor.firstName} ${actor.lastName}`.trim() || actor.username;
    const filterParts: string[] = [];
    if (filters.status) {
        filterParts.push(`وضعیت: ${GIFT_STATUS_META[filters.status].label}`);
    }
    if (filters.boxCode) {
        filterParts.push(`جعبه: ${filters.boxCode}`);
    }
    if (filters.query) {
        filterParts.push(`جستجو: ${filters.query}`);
    }
    const filterSummary =
        filterParts.length > 0 ? filterParts.join("  |  ") : "بدون فیلتر (همه)";

    const metadataLine = `تاریخ خروجی: ${formatPersianDateTime(new Date())}  |  تهیه‌کننده: ${actorDisplay} (${actor.role})  |  فیلترها: ${filterSummary}  |  تعداد درخواست‌ها: ${requests.length}`;

    // =========================================================================
    // Sheet 1: Requests Summary & Full Rows
    // =========================================================================
    const mainSheet = workbook.addWorksheet("درخواست‌های هدیه", {
        views: [{ rightToLeft: true, state: "frozen", ySplit: 7, showGridLines: false }],
    });
    mainSheet.columns = MAIN_COLUMNS.map((c) => ({
        key: c.key,
        width: c.width,
    }));

    applySheetHeaderBanner(
        mainSheet,
        "P",
        "TSCO  |  گزارش درخواست‌های هدایای سازمانی تسکو",
        metadataLine,
    );

    mainSheet.getRow(3).height = 8;
    mainSheet.getRow(4).height = 20;
    mainSheet.getRow(5).height = 26;
    mainSheet.getRow(6).height = 8;

    const awaitingCount = requests.filter(
        (r) => r.status === "AWAITING_CONFIRMATION",
    ).length;
    const confirmedAndDoneCount = requests.filter(
        (r) =>
            r.status === "CONFIRMED" ||
            r.status === "PREPARING" ||
            r.status === "READY_FOR_DELIVERY" ||
            r.status === "DELIVERED",
    ).length;
    const grandTotalAmount = requests.reduce(
        (sum, r) => sum + (r.total_price_snapshot ?? 0),
        0,
    );

    styleKpiCard(
        mainSheet,
        "A",
        "D",
        "کل درخواست‌ها",
        requests.length,
        THEME.primary,
        "#,##0",
    );
    styleKpiCard(
        mainSheet,
        "E",
        "H",
        "در انتظار تایید",
        awaitingCount,
        THEME.warningText,
        "#,##0",
    );
    styleKpiCard(
        mainSheet,
        "I",
        "L",
        "تایید و در حال اجرا / تحویل",
        confirmedAndDoneCount,
        THEME.successText,
        "#,##0",
    );
    styleKpiCard(
        mainSheet,
        "M",
        "P",
        "مجموع مبلغ کل (تومان)",
        grandTotalAmount,
        THEME.infoText,
        "#,##0",
    );

    applyDarkTableHeader(mainSheet, 7, MAIN_COLUMNS);

    const startDataRow = 8;
    if (requests.length === 0) {
        mainSheet.mergeCells(`A${startDataRow}:P${startDataRow}`);
        const emptyRow = mainSheet.getRow(startDataRow);
        emptyRow.height = 32;
        const emptyCell = mainSheet.getCell(`A${startDataRow}`);
        emptyCell.value = "درخواستی مطابق با فیلترهای انتخاب‌شده یافت نشد.";
        emptyCell.fill = {
            type: "pattern",
            pattern: "solid",
            fgColor: { argb: THEME.white },
        };
        emptyCell.font = {
            name: THEME.fontFamily,
            size: 10,
            color: { argb: THEME.mutedText },
        };
        emptyCell.alignment = { horizontal: "center", vertical: "middle" };
        emptyCell.border = CELL_BORDER;
    } else {
        let totalItemsSum = 0;
        let totalBoxPriceSum = 0;

        requests.forEach((req, idx) => {
            const rowNumber = startDataRow + idx;
            const row = mainSheet.getRow(rowNumber);
            const rowBg = idx % 2 === 0 ? THEME.white : THEME.zebra;

            const itemCount = req.items.reduce((s, item) => s + item.quantity, 0);
            totalItemsSum += itemCount;
            totalBoxPriceSum += req.box_price_snapshot ?? 0;

            const itemsSummary =
                req.items.length > 0
                    ? req.items
                          .map((item) =>
                              sanitizeExcelString(
                                  `• ${item.product_name_snapshot} (${item.sku_snapshot})`,
                              ),
                          )
                          .join("\n")
                    : "—";

            const visitorReqText = canReadVisitorRequests
                ? req.visitor_requests.length > 0
                    ? sanitizeExcelString(
                          req.visitor_requests
                              .map(resolveVisitorRequestLabel)
                              .join("، "),
                      )
                    : "—"
                : "محدودشده";

            row.height = Math.max(26, req.items.length * 16 + 8);

            row.values = [
                idx + 1,
                sanitizeExcelString(req.tracking_code),
                canReadStatus ? GIFT_STATUS_META[req.status].label : "محدودشده",
                canReadContactName
                    ? sanitizeExcelString(req.contact_name)
                    : "محدودشده",
                canReadJobTitle
                    ? sanitizeExcelString(req.contact_job_title || "—")
                    : "محدودشده",
                canReadPhone
                    ? sanitizeExcelString(req.contact_phone)
                    : "محدودشده",
                canReadCompany
                    ? sanitizeExcelString(req.company_name_snapshot)
                    : "محدودشده",
                canReadBoxSize
                    ? `${req.box_sizes.name} (${req.box_sizes.code})`
                    : "محدودشده",
                canReadBoxSize
                    ? (BOX_GRADE_LABELS[req.box_grade] ?? req.box_grade)
                    : "محدودشده",
                itemCount,
                itemsSummary,
                req.box_price_snapshot ?? 0,
                req.total_price_snapshot ?? 0,
                visitorReqText,
                canReadNotes
                    ? sanitizeExcelString(req.customer_notes || "—")
                    : "محدودشده",
                formatPersianDateTime(req.submitted_at),
            ];

            for (let colIdx = 1; colIdx <= MAIN_COLUMNS.length; colIdx += 1) {
                const cell = row.getCell(colIdx);
                cell.border = CELL_BORDER;
                cell.fill = {
                    type: "pattern",
                    pattern: "solid",
                    fgColor: { argb: rowBg },
                };
                cell.font = {
                    name: THEME.fontFamily,
                    size: 9.5,
                    color: { argb: THEME.foreground },
                };
                cell.alignment = {
                    horizontal: "right",
                    vertical: "middle",
                    wrapText: colIdx === 11 || colIdx === 14 || colIdx === 15,
                };
            }

            row.getCell(1).alignment = { horizontal: "center", vertical: "middle" };
            row.getCell(2).font = {
                name: THEME.fontFamily,
                size: 9.5,
                bold: true,
                color: { argb: THEME.primaryDark },
            };
            row.getCell(2).alignment = { horizontal: "center", vertical: "middle" };

            applyStatusBadgeStyle(row.getCell(3), req.status, !canReadStatus);

            row.getCell(6).alignment = { horizontal: "center", vertical: "middle" };
            row.getCell(8).alignment = { horizontal: "center", vertical: "middle" };
            row.getCell(9).alignment = { horizontal: "center", vertical: "middle" };

            row.getCell(10).numFmt = "#,##0";
            row.getCell(10).alignment = { horizontal: "center", vertical: "middle" };

            row.getCell(12).numFmt = "#,##0";
            row.getCell(12).alignment = { horizontal: "center", vertical: "middle" };

            row.getCell(13).numFmt = "#,##0";
            row.getCell(13).font = {
                name: THEME.fontFamily,
                size: 9.5,
                bold: true,
                color: { argb: THEME.foreground },
            };
            row.getCell(13).alignment = { horizontal: "center", vertical: "middle" };

            row.getCell(16).alignment = { horizontal: "center", vertical: "middle" };
        });

        // Totals footer row
        const footerRowNum = startDataRow + requests.length;
        mainSheet.mergeCells(`A${footerRowNum}:I${footerRowNum}`);
        const footerRow = mainSheet.getRow(footerRowNum);
        footerRow.height = 28;

        mainSheet.getCell(`A${footerRowNum}`).value = "جمع کل";
        footerRow.getCell(10).value = totalItemsSum;
        footerRow.getCell(11).value = "—";
        footerRow.getCell(12).value = totalBoxPriceSum;
        footerRow.getCell(13).value = grandTotalAmount;
        footerRow.getCell(14).value = "";
        footerRow.getCell(15).value = "";
        footerRow.getCell(16).value = `${requests.length} درخواست`;

        for (let colIdx = 1; colIdx <= MAIN_COLUMNS.length; colIdx += 1) {
            const cell = footerRow.getCell(colIdx);
            cell.fill = {
                type: "pattern",
                pattern: "solid",
                fgColor: { argb: THEME.accentSoft },
            };
            cell.font = {
                name: THEME.fontFamily,
                size: 10,
                bold: true,
                color: {
                    argb: colIdx === 13 ? THEME.primaryDark : THEME.foreground,
                },
            };
            cell.alignment = {
                horizontal: colIdx === 1 ? "right" : "center",
                vertical: "middle",
                indent: colIdx === 1 ? 1 : 0,
            };
            cell.border = {
                top: { style: "medium", color: { argb: THEME.primary } },
                left: { style: "thin", color: { argb: THEME.border } },
                right: { style: "thin", color: { argb: THEME.border } },
                bottom: { style: "thin", color: { argb: THEME.primary } },
            };
        }

        footerRow.getCell(10).numFmt = "#,##0";
        footerRow.getCell(12).numFmt = "#,##0";
        footerRow.getCell(13).numFmt = "#,##0";
    }

    // =========================================================================
    // Sheet 2: Itemized Request Products
    // =========================================================================
    const flatItems = requests.flatMap((req) =>
        req.items.map((item) => ({ req, item })),
    );

    const itemsSheet = workbook.addWorksheet("ریز اقلام سفارش‌ها", {
        views: [{ rightToLeft: true, state: "frozen", ySplit: 4, showGridLines: false }],
    });
    itemsSheet.columns = ITEMS_COLUMNS.map((c) => ({
        key: c.key,
        width: c.width,
    }));

    applySheetHeaderBanner(
        itemsSheet,
        "K",
        "TSCO  |  ریز اقلام انتخابی درخواست‌های هدیه",
        `تاریخ خروجی: ${formatPersianDateTime(new Date())}  |  تعداد کل ردیف‌های کالا: ${flatItems.length}  |  تعداد سفارش‌ها: ${requests.length}`,
    );

    itemsSheet.getRow(3).height = 8;
    applyDarkTableHeader(itemsSheet, 4, ITEMS_COLUMNS);

    const itemsStartRow = 5;
    if (flatItems.length === 0) {
        itemsSheet.mergeCells(`A${itemsStartRow}:K${itemsStartRow}`);
        const emptyRow = itemsSheet.getRow(itemsStartRow);
        emptyRow.height = 30;
        const emptyCell = itemsSheet.getCell(`A${itemsStartRow}`);
        emptyCell.value = "آیتمی برای نمایش وجود ندارد.";
        emptyCell.fill = {
            type: "pattern",
            pattern: "solid",
            fgColor: { argb: THEME.white },
        };
        emptyCell.font = {
            name: THEME.fontFamily,
            size: 10,
            color: { argb: THEME.mutedText },
        };
        emptyCell.alignment = { horizontal: "center", vertical: "middle" };
        emptyCell.border = CELL_BORDER;
    } else {
        flatItems.forEach(({ req, item }, idx) => {
            const row = itemsSheet.getRow(itemsStartRow + idx);
            const rowBg = idx % 2 === 0 ? THEME.white : THEME.zebra;
            row.height = 24;

            row.values = [
                idx + 1,
                sanitizeExcelString(req.tracking_code),
                canReadStatus ? GIFT_STATUS_META[req.status].label : "محدودشده",
                canReadCompany
                    ? sanitizeExcelString(req.company_name_snapshot)
                    : "محدودشده",
                canReadContactName
                    ? sanitizeExcelString(req.contact_name)
                    : "محدودشده",
                canReadBoxSize
                    ? `${req.box_sizes.code} — ${BOX_GRADE_LABELS[req.box_grade] ?? req.box_grade}`
                    : "محدودشده",
                sanitizeExcelString(item.product_name_snapshot),
                sanitizeExcelString(item.sku_snapshot),
                item.quantity,
                item.unit_price_snapshot,
                formatPersianDateTime(req.submitted_at),
            ];

            for (let colIdx = 1; colIdx <= ITEMS_COLUMNS.length; colIdx += 1) {
                const cell = row.getCell(colIdx);
                cell.border = CELL_BORDER;
                cell.fill = {
                    type: "pattern",
                    pattern: "solid",
                    fgColor: { argb: rowBg },
                };
                cell.font = {
                    name: THEME.fontFamily,
                    size: 9.5,
                    color: { argb: THEME.foreground },
                };
                cell.alignment = {
                    horizontal:
                        colIdx === 1 ||
                        colIdx === 2 ||
                        colIdx === 6 ||
                        colIdx === 8 ||
                        colIdx === 9 ||
                        colIdx === 10 ||
                        colIdx === 11
                            ? "center"
                            : "right",
                    vertical: "middle",
                };
            }

            row.getCell(2).font = {
                name: THEME.fontFamily,
                size: 9.5,
                bold: true,
                color: { argb: THEME.primaryDark },
            };
            applyStatusBadgeStyle(row.getCell(3), req.status, !canReadStatus);
            row.getCell(9).numFmt = "#,##0";
            row.getCell(10).numFmt = "#,##0";
        });
    }

    const buffer = await workbook.xlsx.writeBuffer();
    return new Uint8Array(buffer as ArrayBuffer);
}

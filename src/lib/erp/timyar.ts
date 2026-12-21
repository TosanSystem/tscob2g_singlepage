import {
    BOX_GRADE_LABELS,
    type BoxGradeCode,
} from "@/features/gift-configurator/pricing";
import type { BoxSizeCode } from "@/features/gift-configurator/types";

export type TimyarGiftRequestItemInput = {
    name: string;
    systemCode: string;
    price: number;
};

export type TimyarGiftRequestInput = {
    requestId: number;
    trackingCode: string;
    submittedAt: Date | string | null;
    customerName: string;
    companyName: string;
    phone: string;
    boxName: string;
    boxSizeCode: BoxSizeCode;
    boxGradeCode: BoxGradeCode;
    boxGradePrice: number;
    estimatedTotalPrice: number;
    items: TimyarGiftRequestItemInput[];
};

export type TimyarGiftRequestPayload = {
    trackingCode: string;
    submittedAt: string;
    submittedAtJalali: string;
    customer: {
        fullName: string;
        companyName: string;
        phone: string;
    };
    box: {
        name: string;
        sizeCode: BoxSizeCode;
        gradeCode: BoxGradeCode;
        gradeLabel: string;
        gradePrice: number;
    };
    items: TimyarGiftRequestItemInput[];
    estimatedTotalPrice: number;
};

export type TimyarSyncResult =
    | {
          sent: true;
          status: "sent";
          httpStatus: number;
          responsePreview: string | null;
          payload: TimyarGiftRequestPayload;
      }
    | {
          sent: false;
          status: "disabled" | "unconfigured";
          payload: TimyarGiftRequestPayload;
      }
    | {
          sent: false;
          status: "failed";
          httpStatus?: number;
          error: string;
          payload: TimyarGiftRequestPayload;
      };

const DEFAULT_TIMEOUT_MS = 8000;

function formatJalaliDateTime(date: Date): string {
    try {
        return new Intl.DateTimeFormat("fa-IR", {
            timeZone: "Asia/Tehran",
            year: "numeric",
            month: "2-digit",
            day: "2-digit",
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
            hour12: false,
        }).format(date);
    } catch {
        return date.toISOString();
    }
}

export function buildTimyarGiftRequestPayload(
    input: TimyarGiftRequestInput,
): TimyarGiftRequestPayload {
    const submittedDate =
        input.submittedAt instanceof Date
            ? input.submittedAt
            : input.submittedAt
              ? new Date(input.submittedAt)
              : new Date();

    const safeDate = Number.isNaN(submittedDate.getTime())
        ? new Date()
        : submittedDate;

    return {
        trackingCode: input.trackingCode,
        submittedAt: safeDate.toISOString(),
        submittedAtJalali: formatJalaliDateTime(safeDate),
        customer: {
            fullName: input.customerName.trim(),
            companyName: input.companyName.trim(),
            phone: input.phone.trim(),
        },
        box: {
            name: input.boxName.trim(),
            sizeCode: input.boxSizeCode,
            gradeCode: input.boxGradeCode,
            gradeLabel:
                BOX_GRADE_LABELS[input.boxGradeCode] ?? input.boxGradeCode,
            gradePrice: input.boxGradePrice,
        },
        items: input.items.map((item) => ({
            name: item.name.trim(),
            systemCode: item.systemCode.trim(),
            price: item.price,
        })),
        estimatedTotalPrice: input.estimatedTotalPrice,
    };
}

function buildAuthHeader(): { name: string; value: string } | null {
    const token = process.env.TIMYAR_API_TOKEN?.trim();
    if (!token) return null;

    const headerName =
        process.env.TIMYAR_API_AUTH_HEADER?.trim() || "Authorization";

    if (
        headerName.toLowerCase() === "authorization" &&
        !/^(bearer|basic|apikey)\s+/i.test(token)
    ) {
        return { name: headerName, value: `Bearer ${token}` };
    }

    return { name: headerName, value: token };
}

function parseTimeoutMs(): number {
    const raw = process.env.TIMYAR_TIMEOUT_MS?.trim();
    if (!raw) return DEFAULT_TIMEOUT_MS;
    const parsed = Number(raw);
    if (!Number.isFinite(parsed) || parsed < 1000 || parsed > 30000) {
        return DEFAULT_TIMEOUT_MS;
    }
    return Math.round(parsed);
}

export async function sendGiftRequestToTimyar(
    input: TimyarGiftRequestInput,
): Promise<TimyarSyncResult> {
    const payload = buildTimyarGiftRequestPayload(input);

    if (process.env.TIMYAR_ENABLED?.trim().toLowerCase() === "false") {
        return { sent: false, status: "disabled", payload };
    }

    const endpointUrl = process.env.TIMYAR_API_URL?.trim();
    if (!endpointUrl) {
        return { sent: false, status: "unconfigured", payload };
    }

    const headers: Record<string, string> = {
        "Content-Type": "application/json",
        Accept: "application/json",
    };

    const authHeader = buildAuthHeader();
    if (authHeader) {
        headers[authHeader.name] = authHeader.value;
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), parseTimeoutMs());

    try {
        const response = await fetch(endpointUrl, {
            method: "POST",
            headers,
            body: JSON.stringify(payload),
            signal: controller.signal,
            cache: "no-store",
        });

        const rawText = await response.text().catch(() => "");
        const responsePreview = rawText ? rawText.slice(0, 500) : null;

        if (!response.ok) {
            return {
                sent: false,
                status: "failed",
                httpStatus: response.status,
                error: responsePreview || `HTTP ${response.status}`,
                payload,
            };
        }

        return {
            sent: true,
            status: "sent",
            httpStatus: response.status,
            responsePreview,
            payload,
        };
    } catch (error) {
        const message =
            error instanceof Error
                ? error.name === "AbortError"
                    ? "Timyar ERP request timed out."
                    : error.message
                : "Unknown network error while calling Timyar ERP.";

        return {
            sent: false,
            status: "failed",
            error: message,
            payload,
        };
    } finally {
        clearTimeout(timeoutId);
    }
}

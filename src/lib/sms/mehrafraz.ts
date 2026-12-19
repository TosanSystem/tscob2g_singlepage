import "server-only";

import {
    BOX_GRADE_LABELS,
    type BoxGradeCode,
} from "@/features/gift-configurator/pricing";

const DEFAULT_SMS_API_BASE_URL = "http://sms.tsco.ir/fullrest";
const SMS_REQUEST_TIMEOUT_MS = 8000;

export type SmsSendResult =
    | {
          sent: true;
          status: "sent";
          mobile: string;
          senderNumber: string;
          returnCodes: string[];
      }
    | {
          sent: false;
          status: "skipped";
          reason: "disabled" | "unconfigured" | "invalid_mobile";
          mobile?: string;
      }
    | {
          sent: false;
          status: "failed";
          mobile: string;
          gatewayStatus?: number;
          error: string;
      };

type MehrAfrazSendResponse = {
    ReturnCodes?: string[] | null;
    Messege?: string | null;
    Message?: string | null;
    Status?: number;
};

function toAsciiDigits(value: string): string {
    return value
        .replace(/[۰-۹]/g, (digit) => String(digit.charCodeAt(0) - 0x06f0))
        .replace(/[٠-٩]/g, (digit) => String(digit.charCodeAt(0) - 0x0660));
}

export function normalizeIranianMobile(rawPhone: string): string | null {
    const cleaned = toAsciiDigits(rawPhone).replace(/[^\d+]/g, "");

    let digits = cleaned;
    if (digits.startsWith("+98")) {
        digits = `0${digits.slice(3)}`;
    } else if (digits.startsWith("0098")) {
        digits = `0${digits.slice(4)}`;
    } else if (digits.startsWith("98") && digits.length === 12) {
        digits = `0${digits.slice(2)}`;
    } else if (digits.startsWith("9") && digits.length === 10) {
        digits = `0${digits}`;
    }

    return /^09\d{9}$/.test(digits) ? digits : null;
}

export function buildOrderConfirmationSmsText({
    contactName,
    companyName,
    trackingCode,
    boxName,
    boxCode,
    boxGrade,
}: {
    contactName: string;
    companyName: string;
    trackingCode: string;
    boxName: string;
    boxCode: string;
    boxGrade: BoxGradeCode;
}): string {
    const gradeLabel = BOX_GRADE_LABELS[boxGrade] ?? boxGrade;
    return [
        `${contactName} عزیز (${companyName})`,
        `درخواست جعبه هدیه سازمانی شما در تسکو ثبت شد.`,
        `جعبه: ${boxName} (${boxCode}) - ${gradeLabel}`,
        `کد پیگیری: ${trackingCode}`,
        `همکاران ما به‌زودی با شما تماس می‌گیرند.`,
    ].join("\n");
}

function parseSenderNumbers(rawList?: string, rawSingle?: string): string[] {
    const combined = (rawList?.trim() || rawSingle?.trim() || "")
        .split(",")
        .map((num) => num.trim())
        .filter(Boolean);

    return combined.length > 0 ? Array.from(new Set(combined)) : [""];
}

function getSmsConfig() {
    const enabled = process.env.SMS_ENABLED !== "false";
    const baseUrl = (
        process.env.SMS_API_BASE_URL?.trim() || DEFAULT_SMS_API_BASE_URL
    ).replace(/\/+$/, "");
    const userName = process.env.SMS_USERNAME?.trim() ?? "";
    const password = process.env.SMS_PASSWORD?.trim() ?? "";
    const domainName = process.env.SMS_DOMAIN_NAME?.trim() ?? "";
    const senderNumbers = parseSenderNumbers(
        process.env.SMS_SENDER_NUMBERS,
        process.env.SMS_SENDER_NUMBER,
    );

    return {
        enabled,
        baseUrl,
        userName,
        password,
        domainName,
        senderNumbers,
    };
}

export async function sendSms({
    mobile,
    body,
    id,
}: {
    mobile: string;
    body: string;
    id: string;
}): Promise<SmsSendResult> {
    const config = getSmsConfig();

    if (!config.enabled) {
        return { sent: false, status: "skipped", reason: "disabled" };
    }

    if (!config.userName || !config.password || !config.domainName) {
        return { sent: false, status: "skipped", reason: "unconfigured" };
    }

    const normalizedMobile = normalizeIranianMobile(mobile);
    if (!normalizedMobile) {
        return { sent: false, status: "skipped", reason: "invalid_mobile" };
    }

    // Per Mehr Afraz docs, Id must be non-zero to support delivery tracking.
    const messageId = id && id !== "0" ? id : String(Date.now());
    let lastError = "Unknown SMS gateway error";
    let lastGatewayStatus: number | undefined;

    for (const senderNumber of config.senderNumbers) {
        try {
            const response = await fetch(`${config.baseUrl}/api/Send`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Accept: "application/json",
                },
                body: JSON.stringify({
                    Smsbody: body,
                    Mobiles: [normalizedMobile],
                    Id: messageId,
                    SenderNumber: senderNumber,
                    UserName: config.userName,
                    Password: config.password,
                    DomainName: config.domainName,
                }),
                signal: AbortSignal.timeout(SMS_REQUEST_TIMEOUT_MS),
            });

            const rawText = await response.text();
            let data: MehrAfrazSendResponse | null = null;
            try {
                data = rawText
                    ? (JSON.parse(rawText) as MehrAfrazSendResponse)
                    : null;
            } catch {
                data = null;
            }

            if (response.ok && data?.Status === 0) {
                return {
                    sent: true,
                    status: "sent",
                    mobile: normalizedMobile,
                    senderNumber,
                    returnCodes: Array.isArray(data.ReturnCodes)
                        ? data.ReturnCodes
                        : [],
                };
            }

            lastGatewayStatus =
                typeof data?.Status === "number" ? data.Status : undefined;
            lastError =
                data?.Messege ||
                data?.Message ||
                `HTTP ${response.status}${rawText ? `: ${rawText.slice(0, 200)}` : ""}`;
        } catch (error) {
            lastError =
                error instanceof Error
                    ? error.message
                    : "Unknown SMS gateway error";
        }
    }

    return {
        sent: false,
        status: "failed",
        mobile: normalizedMobile,
        gatewayStatus: lastGatewayStatus,
        error: lastError,
    };
}

export async function sendOrderConfirmationSms(params: {
    requestId: number;
    phone: string;
    contactName: string;
    companyName: string;
    trackingCode: string;
    boxName: string;
    boxCode: string;
    boxGrade: BoxGradeCode;
}): Promise<SmsSendResult> {
    const body = buildOrderConfirmationSmsText({
        contactName: params.contactName,
        companyName: params.companyName,
        trackingCode: params.trackingCode,
        boxName: params.boxName,
        boxCode: params.boxCode,
        boxGrade: params.boxGrade,
    });

    return sendSms({
        mobile: params.phone,
        body,
        id: String(params.requestId),
    });
}

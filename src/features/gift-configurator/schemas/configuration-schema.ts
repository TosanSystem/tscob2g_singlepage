import { z } from "zod";
import { VISITOR_REQUEST_OPTIONS } from "@/features/gift-configurator/types";

const visitorRequestValues = VISITOR_REQUEST_OPTIONS.map(
    (option) => option.value,
) as [
    (typeof VISITOR_REQUEST_OPTIONS)[number]["value"],
    ...(typeof VISITOR_REQUEST_OPTIONS)[number]["value"][],
];

export const configurationSchema = z.object({
    contactName: z
        .string()
        .trim()
        .min(2, "نام و نام خانوادگی را وارد کنید")
        .max(150, "حداکثر ۱۵۰ کاراکتر"),
    companyName: z
        .string()
        .trim()
        .min(2, "نام شرکت را وارد کنید")
        .max(255, "حداکثر ۲۵۵ کاراکتر"),
    jobTitle: z
        .string()
        .trim()
        .min(2, "سمت را وارد کنید")
        .max(150, "حداکثر ۱۵۰ کاراکتر"),
    phone: z
        .string()
        .trim()
        .min(7, "شماره تماس معتبر وارد کنید")
        .max(30, "شماره تماس معتبر وارد کنید"),
    requests: z.array(z.enum(visitorRequestValues)),
});

export type ConfigurationFormValues = z.infer<typeof configurationSchema>;

import { z } from "zod";

export const loginSchema = z.object({
    username: z
        .string()
        .trim()
        .min(3, "نام کاربری حداقل باید ۳ کاراکتر باشد")
        .max(60, "حداکثر ۶۰ کاراکتر"),
    password: z
        .string()
        .min(6, "رمز عبور حداقل باید ۶ کاراکتر باشد")
        .max(128, "حداکثر ۱۲۸ کاراکتر"),
});

export type LoginFormValues = z.infer<typeof loginSchema>;

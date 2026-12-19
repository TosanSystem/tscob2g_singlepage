import type { Metadata } from "next";

import { GiftConfigurator } from "@/components/configurator/gift-configurator";

export const metadata: Metadata = {
    title: "طراحی و انتخاب جعبه هدیه سازمانی",
    description:
        "سایز جعبه (کوچک، متوسط، بزرگ) و گرید بسته‌بندی را انتخاب کنید، محصولات دیجیتال تسکو را به‌صورت زنده در جعبه بچینید و درخواست هدیه سازمانی خود را ثبت کنید.",
    alternates: {
        canonical: "/gift",
    },
    openGraph: {
        url: "/gift",
        title: "طراحی و انتخاب جعبه هدیه سازمانی | هدایای سازمانی تسکو (TSCO)",
        description:
            "سایز جعبه، گرید بسته‌بندی و محصولات دلخواه سازمان خود را به‌صورت زنده انتخاب کنید و کد پیگیری آنی دریافت نمایید.",
    },
};

export default function GiftPage() {
    return <GiftConfigurator />;
}

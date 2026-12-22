import type { Metadata, Viewport } from "next";
import "./globals.css";
import { SmoothScrollProvider } from "@/components/providers/smooth-scroll-provider";
import { DirectionProvider } from "@/components/ui/direction";
import { Toaster } from "@/components/ui/toast";
import {
    getSiteUrl,
    SITE_DEFAULT_TITLE,
    SITE_DESCRIPTION,
    SITE_KEYWORDS,
    SITE_NAME,
} from "@/lib/seo";
import { cn } from "@/lib/utils";
import localFont from "next/font/local";

const YekanBakh = localFont({
    src: "../assets/fonts/YekanBakh/YekanBakhFaNum.woff2",
    display: "swap",
});

export const viewport: Viewport = {
    width: "device-width",
    initialScale: 1,
    themeColor: "#FF428D",
};

export const metadata: Metadata = {
    metadataBase: new URL(getSiteUrl()),
    title: {
        default: SITE_DEFAULT_TITLE,
        template: `%s | ${SITE_NAME}`,
    },
    description: SITE_DESCRIPTION,
    applicationName: "TSCO B2G",
    keywords: SITE_KEYWORDS,
    icons: {
        icon: [{ url: "/favicon.ico" }],
        shortcut: "/favicon.ico",
    },
    alternates: {
        canonical: "/",
    },
    openGraph: {
        type: "website",
        locale: "fa_IR",
        url: "/",
        siteName: SITE_NAME,
        title: SITE_DEFAULT_TITLE,
        description: SITE_DESCRIPTION,
    },
    twitter: {
        card: "summary_large_image",
        title: SITE_DEFAULT_TITLE,
        description: SITE_DESCRIPTION,
    },
    robots: {
        index: true,
        follow: true,
    },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
    return (
        <html
            lang="fa"
            className={cn(
                "h-full",
                "antialiased",
                "font-sans",
                YekanBakh.className,
            )}
            dir="rtl"
        >
            <body className="min-h-full flex flex-col">
                <a
                    href="#main-content"
                    className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:right-3 focus:z-[100] focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2 focus:text-xs focus:font-bold focus:text-primary-foreground focus:shadow-lg"
                >
                    پرش به محتوای اصلی
                </a>
                <DirectionProvider direction="rtl">
                    <SmoothScrollProvider>{children}</SmoothScrollProvider>
                    <Toaster />
                </DirectionProvider>
            </body>
        </html>
    );
}

import type { Metadata, Viewport } from "next";
import "./globals.css";
import { SmoothScrollProvider } from "@/components/providers/smooth-scroll-provider";
import { DirectionProvider } from "@/components/ui/direction";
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
                <DirectionProvider direction="rtl">
                    <SmoothScrollProvider>{children}</SmoothScrollProvider>
                </DirectionProvider>
            </body>
        </html>
    );
}

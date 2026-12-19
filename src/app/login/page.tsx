import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { LoginForm } from "@/components/auth/login-form";
import { getAuthenticatedActor, hasPermission } from "@/lib/auth/access-control";

export const metadata: Metadata = {
    title: "ورود به پنل مدیریت و B2B",
    description: "صفحه ورود مدیران، مالک سیستم و همکاران سازمانی (B2B) تسکو.",
    robots: {
        index: false,
        follow: false,
    },
};

export default async function LoginPage() {
    const actor = await getAuthenticatedActor();

    if (actor && hasPermission(actor, "dashboard:view")) {
        redirect("/admin");
    }

    return (
        <main className="mx-auto flex min-h-screen w-full max-w-md items-center justify-center px-4 py-10">
            <LoginForm />
        </main>
    );
}

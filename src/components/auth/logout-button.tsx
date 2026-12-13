"use client";

import { LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { Button } from "@/components/ui/button";

export function LogoutButton() {
    const router = useRouter();
    const [loading, setLoading] = useState(false);

    async function handleLogout() {
        setLoading(true);
        try {
            await fetch("/api/auth/logout", { method: "POST" });
        } finally {
            router.push("/login");
            router.refresh();
        }
    }

    return (
        <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={loading}
            onClick={handleLogout}
            className="gap-2 text-xs font-semibold"
        >
            {loading ? "در حال خروج..." : "خروج از حساب"}
            <LogOut data-icon="inline-end" />
        </Button>
    );
}

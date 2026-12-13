import { redirect } from "next/navigation";
import type { ReactNode } from "react";

import { AdminShell } from "@/components/admin/admin-shell";
import {
    getAuthenticatedActor,
    hasPermission,
} from "@/lib/auth/access-control";

export default async function AdminLayout({
    children,
}: {
    children: ReactNode;
}) {
    const actor = await getAuthenticatedActor();

    if (!actor || !hasPermission(actor, "dashboard:view")) {
        redirect("/login");
    }

    return <AdminShell actor={actor}>{children}</AdminShell>;
}

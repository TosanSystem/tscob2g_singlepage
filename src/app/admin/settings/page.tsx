import { redirect } from "next/navigation";

import { SettingsManager } from "@/components/admin/settings-manager";
import { getAuthenticatedActor, hasPermission } from "@/lib/auth/access-control";
import { prisma } from "@/lib/prisma";

export default async function AdminSettingsPage() {
    const actor = await getAuthenticatedActor();

    if (!actor) {
        redirect("/login");
    }

    if (!hasPermission(actor, "settings:manage")) {
        redirect("/admin");
    }

    const settings = await prisma.app_settings.findMany({
        orderBy: { id: "asc" },
    });

    return <SettingsManager initialSettings={settings} />;
}

import { NextResponse } from "next/server";

import { recordAuditLog } from "@/lib/audit/log-activity";
import { getAuthenticatedActor } from "@/lib/auth/access-control";
import { clearSessionCookie } from "@/lib/auth/session";

export const runtime = "nodejs";

export async function POST(request: Request) {
    const actor = await getAuthenticatedActor();
    await clearSessionCookie();

    if (actor) {
        await recordAuditLog({
            actor,
            action: "AUTH_LOGOUT",
            resource: "auth",
            resourceId: actor.id,
            summary: `خروج کاربر «${actor.username}» از پنل`,
            request,
            severity: "INFO",
        });
    }

    return NextResponse.json(
        { ok: true },
        { status: 200, headers: { "Cache-Control": "no-store" } },
    );
}

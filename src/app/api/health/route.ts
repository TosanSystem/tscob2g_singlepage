import { NextResponse } from "next/server";

import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

export async function GET() {
    try {
        await prisma.$queryRaw`SELECT 1`;
        return NextResponse.json(
            { status: "ok", db: "connected" },
            { status: 200, headers: { "Cache-Control": "no-store" } },
        );
    } catch (error) {
        console.error("[GET /api/health]", error);
        return NextResponse.json(
            { status: "error", db: "disconnected" },
            { status: 503, headers: { "Cache-Control": "no-store" } },
        );
    }
}

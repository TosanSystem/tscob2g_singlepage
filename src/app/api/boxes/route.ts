import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

export const runtime = "nodejs";

const SIZE_ORDER = ["S", "M", "L"];

export async function GET() {
    try {
        const boxes = await prisma.box_sizes.findMany({
            include: {
                box_grades: {
                    orderBy: {
                        id: "asc",
                    },
                },
            },
            orderBy: {
                id: "asc",
            },
        });

        const sortedBoxes = boxes.sort(
            (first, second) =>
                SIZE_ORDER.indexOf(first.code) -
                SIZE_ORDER.indexOf(second.code),
        );

        return NextResponse.json({ boxes: sortedBoxes });
    } catch (error) {
        console.error("[GET /api/boxes]", error);

        return NextResponse.json(
            { error: "دریافت جعبه‌ها با خطا مواجه شد." },
            { status: 503 },
        );
    }
}

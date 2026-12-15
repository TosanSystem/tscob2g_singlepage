import "dotenv/config";
import { writeFileSync } from "node:fs";
import { PrismaMariaDb } from "@prisma/adapter-mariadb";

import {
    resolveMariaDbPoolConfig,
    SNAPSHOT_FILE_URL,
    SNAPSHOT_TABLES,
} from "./seed-snapshot-schema.mjs";

function normalizeExportCell(value, colType) {
    if (value === null || value === undefined) {
        return null;
    }

    if (colType === "int") {
        return Number(value);
    }

    if (colType === "json") {
        if (typeof value === "string") {
            try {
                return JSON.parse(value);
            } catch {
                return value;
            }
        }
        return value;
    }

    return value;
}

async function exportDatabaseSnapshot() {
    const adapter = new PrismaMariaDb(resolveMariaDbPoolConfig(2));
    const conn = await adapter.connect();

    try {
        const tables = {};
        const summary = [];

        for (const tableDef of SNAPSHOT_TABLES) {
            const columnSql = tableDef.columns
                .map((col) => `\`${col.name}\``)
                .join(", ");

            const res = await conn.queryRaw({
                sql: `SELECT ${columnSql} FROM \`${tableDef.table}\` ORDER BY ${tableDef.orderBy}`,
                args: [],
                argTypes: [],
            });

            const rows = res.rows.map((rawRow) => {
                const record = {};
                tableDef.columns.forEach((col, idx) => {
                    record[col.name] = normalizeExportCell(
                        rawRow[idx],
                        col.type,
                    );
                });
                return record;
            });

            tables[tableDef.table] = rows;
            summary.push(`${tableDef.table}: ${rows.length}`);
        }

        const snapshot = {
            version: 1,
            exportedAt: new Date().toISOString(),
            tables,
        };

        writeFileSync(
            SNAPSHOT_FILE_URL,
            `${JSON.stringify(snapshot, null, 2)}\n`,
            "utf8",
        );

        console.log(
            `Exported full database snapshot to prisma/seed-snapshot.json (${summary.join(", ")}).`,
        );
    } finally {
        await conn.dispose();
    }
}

exportDatabaseSnapshot().catch((err) => {
    console.error("Failed to export database snapshot:", err);
    process.exit(1);
});

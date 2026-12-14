import "server-only";

import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import { Prisma, PrismaClient } from "@/../generated/prisma/client";

const SCHEMA_SIGNATURE = [
    ...Object.keys(Prisma.Gift_requestsScalarFieldEnum),
    ...Object.keys(Prisma.UsersScalarFieldEnum),
    ...Object.keys(Prisma.NotificationsScalarFieldEnum),
    ...Object.keys(Prisma.Role_attribute_permissionsScalarFieldEnum),
    ...Object.keys(Prisma.User_attribute_permissionsScalarFieldEnum),
    ...Object.keys(Prisma.App_settingsScalarFieldEnum),
    ...Object.keys(Prisma.ProductsScalarFieldEnum),
    ...Object.keys(Prisma.Box_gradesScalarFieldEnum),
    ...Object.keys(Prisma.Audit_logsScalarFieldEnum),
].join(",");

const globalForPrisma = globalThis as unknown as {
    prisma: PrismaClient | undefined;
    prismaSchemaSignature: string | undefined;
};

function resolveMariaDbPoolConfig(connectionLimit: number) {
    if (process.env.DATABASE_HOST) {
        return {
            host: process.env.DATABASE_HOST,
            port: Number(process.env.DATABASE_PORT ?? 3306),
            user: process.env.DATABASE_USER!,
            password: process.env.DATABASE_PASSWORD!,
            database: process.env.DATABASE_NAME!,
            connectionLimit,
            allowPublicKeyRetrieval: true,
        };
    }

    if (process.env.DATABASE_URL) {
        const url = new URL(process.env.DATABASE_URL);
        return {
            host: url.hostname,
            port: Number(url.port || 3306),
            user: decodeURIComponent(url.username),
            password: decodeURIComponent(url.password),
            database: url.pathname.replace(/^\//, ""),
            connectionLimit,
            allowPublicKeyRetrieval: true,
        };
    }

    throw new Error(
        "Database configuration is missing: provide DATABASE_HOST or DATABASE_URL.",
    );
}

function createPrismaClient() {
    const adapter = new PrismaMariaDb(resolveMariaDbPoolConfig(5));

    return new PrismaClient({ adapter });
}

const hasFreshClient =
    globalForPrisma.prisma !== undefined &&
    globalForPrisma.prismaSchemaSignature === SCHEMA_SIGNATURE;

if (!hasFreshClient && globalForPrisma.prisma) {
    void globalForPrisma.prisma.$disconnect();
}

export const prisma = hasFreshClient
    ? globalForPrisma.prisma!
    : createPrismaClient();

if (process.env.NODE_ENV !== "production") {
    globalForPrisma.prisma = prisma;
    globalForPrisma.prismaSchemaSignature = SCHEMA_SIGNATURE;
}

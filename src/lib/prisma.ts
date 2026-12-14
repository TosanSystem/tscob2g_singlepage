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

function getPrismaClient(): PrismaClient {
    const hasFreshClient =
        globalForPrisma.prisma !== undefined &&
        globalForPrisma.prismaSchemaSignature === SCHEMA_SIGNATURE;

    if (hasFreshClient) {
        return globalForPrisma.prisma!;
    }

    if (globalForPrisma.prisma) {
        void globalForPrisma.prisma.$disconnect();
    }

    const client = createPrismaClient();
    globalForPrisma.prisma = client;
    globalForPrisma.prismaSchemaSignature = SCHEMA_SIGNATURE;
    return client;
}

export const prisma: PrismaClient = new Proxy({} as PrismaClient, {
    get(_target, prop) {
        if (prop === "then") {
            return undefined;
        }
        const client = getPrismaClient();
        const value = Reflect.get(client, prop, client);
        return typeof value === "function" ? value.bind(client) : value;
    },
});

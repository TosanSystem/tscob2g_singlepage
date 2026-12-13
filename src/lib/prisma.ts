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

function createPrismaClient() {
    const adapter = new PrismaMariaDb({
        host: process.env.DATABASE_HOST!,
        port: Number(process.env.DATABASE_PORT ?? 3306),
        user: process.env.DATABASE_USER!,
        password: process.env.DATABASE_PASSWORD!,
        database: process.env.DATABASE_NAME!,
        connectionLimit: 5,
    });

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

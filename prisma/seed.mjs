import "dotenv/config";
import { existsSync, readFileSync } from "node:fs";
import bcrypt from "bcryptjs";
import { PrismaMariaDb } from "@prisma/adapter-mariadb";

import {
    APP_SETTINGS_SEED,
    BOX_GRADES_SEED,
    BOX_SIZES_SEED,
    GIFT_REQUEST_ATTRIBUTE_PERMISSIONS_SEED,
    PRODUCT_CATEGORIES_SEED,
    PRODUCTS_SEED,
} from "./seed-data.mjs";
import {
    ARG_TYPES,
    coerceParamValue,
    resolveMariaDbPoolConfig,
    SNAPSHOT_FILE_URL,
    SNAPSHOT_TABLES,
} from "./seed-snapshot-schema.mjs";

const strArg = ARG_TYPES.string;
const intArg = ARG_TYPES.int;

async function seedFromSnapshot(conn, snapshot) {
    const summary = [];

    for (const tableDef of SNAPSHOT_TABLES) {
        const rows = snapshot.tables?.[tableDef.table];
        if (!Array.isArray(rows) || rows.length === 0) {
            summary.push(`${tableDef.table}: 0`);
            continue;
        }

        const colNamesSql = tableDef.columns
            .map((col) => `\`${col.name}\``)
            .join(", ");
        const placeholdersSql = tableDef.columns.map(() => "?").join(", ");
        const argTypes = tableDef.columns.map((col) => ARG_TYPES[col.type]);

        let sql;
        if (tableDef.insertIgnore) {
            sql = `INSERT IGNORE INTO \`${tableDef.table}\` (${colNamesSql}) VALUES (${placeholdersSql})`;
        } else {
            const updateCols = tableDef.columns.filter(
                (col) => col.name !== "id",
            );
            const updateSql = updateCols
                .map((col) => `\`${col.name}\` = VALUES(\`${col.name}\`)`)
                .join(", ");
            sql = `INSERT INTO \`${tableDef.table}\` (${colNamesSql}) VALUES (${placeholdersSql}) ON DUPLICATE KEY UPDATE ${updateSql}`;
        }

        for (const row of rows) {
            const args = tableDef.columns.map((col) =>
                coerceParamValue(row[col.name], col.type),
            );
            await conn.executeRaw({ sql, args, argTypes });
        }

        summary.push(`${tableDef.table}: ${rows.length}`);
    }

    console.log(
        `Seed restored from prisma/seed-snapshot.json (${summary.join(", ")}).`,
    );
}

async function runSeed() {
    const adapter = new PrismaMariaDb(resolveMariaDbPoolConfig(2));

    const conn = await adapter.connect();

    try {
        if (process.env.SEED_ONLY_IF_EMPTY === "true") {
            const existingUsersRes = await conn.queryRaw({
                sql: `SELECT COUNT(*) FROM users`,
                args: [],
                argTypes: [],
            });
            const existingUsersCount = Number(
                existingUsersRes.rows[0]?.[0] ?? 0,
            );
            if (existingUsersCount > 0) {
                console.log("Database already seeded; skipping seed.");
                return;
            }
        }

        if (existsSync(SNAPSHOT_FILE_URL)) {
            const snapshotRaw = readFileSync(SNAPSHOT_FILE_URL, "utf8");
            const snapshot = JSON.parse(snapshotRaw);
            await seedFromSnapshot(conn, snapshot);
            return;
        }

        // 1. Seed box sizes (S, M, L) & box grades (NORMAL, A, B, C)
        for (const box of BOX_SIZES_SEED) {
            await conn.executeRaw({
                sql: `INSERT INTO box_sizes (code, name)
                      VALUES (?, ?)
                      ON DUPLICATE KEY UPDATE name = VALUES(name)`,
                args: [box.code, box.name],
                argTypes: [strArg, strArg],
            });
        }

        const boxSizeRows = await conn.queryRaw({
            sql: `SELECT id, code FROM box_sizes`,
            args: [],
            argTypes: [],
        });
        const boxSizeMap = new Map(
            boxSizeRows.rows.map(([id, code]) => [String(code), Number(id)]),
        );

        for (const gradeItem of BOX_GRADES_SEED) {
            const boxSizeId = boxSizeMap.get(gradeItem.boxCode);
            if (!boxSizeId) continue;

            await conn.executeRaw({
                sql: `INSERT INTO box_grades (box_size_id, grade, label, price)
                      VALUES (?, ?, ?, ?)
                      ON DUPLICATE KEY UPDATE
                        label = VALUES(label),
                        price = VALUES(price)`,
                args: [
                    boxSizeId,
                    gradeItem.grade,
                    gradeItem.label,
                    gradeItem.price,
                ],
                argTypes: [intArg, strArg, strArg, intArg],
            });
        }

        // 2. Seed product categories
        for (const category of PRODUCT_CATEGORIES_SEED) {
            await conn.executeRaw({
                sql: `INSERT INTO product_categories (name, slug, description, is_active)
                      VALUES (?, ?, ?, 1)
                      ON DUPLICATE KEY UPDATE
                        name = VALUES(name),
                        description = VALUES(description),
                        is_active = 1`,
                args: [category.name, category.slug, category.description],
                argTypes: [strArg, strArg, strArg],
            });
        }

        const catRows = await conn.queryRaw({
            sql: `SELECT id, slug FROM product_categories`,
            args: [],
            argTypes: [],
        });
        const categoryMap = new Map(
            catRows.rows.map(([id, slug]) => [String(slug), Number(id)]),
        );

        // 3. Seed products from Excel catalog
        for (const product of PRODUCTS_SEED) {
            const categoryId = categoryMap.get(product.categorySlug);
            if (!categoryId) {
                throw new Error(
                    `Missing category for slug: ${product.categorySlug}`,
                );
            }

            await conn.executeRaw({
                sql: `INSERT INTO products (category_id, sku, name, description, price, image_url, is_active)
                      VALUES (?, ?, ?, ?, ?, ?, 1)
                      ON DUPLICATE KEY UPDATE
                        category_id = VALUES(category_id),
                        name = VALUES(name),
                        description = VALUES(description),
                        price = VALUES(price),
                        image_url = VALUES(image_url),
                        is_active = 1`,
                args: [
                    categoryId,
                    product.sku,
                    product.name,
                    product.description,
                    product.price ?? 0,
                    product.image_url,
                ],
                argTypes: [intArg, strArg, strArg, strArg, intArg, strArg],
            });
        }

        // 4. Seed roles
        const rolesToSeed = [
            {
                name: "owner",
                description: "مالک سیستم - دسترسی کامل به تمام بخش‌ها",
            },
            { name: "admin", description: "مدیر سیستم - دسترسی کامل" },
            { name: "b2b", description: "همکار سازمانی - دسترسی شرکتی" },
        ];

        for (const role of rolesToSeed) {
            await conn.executeRaw({
                sql: `INSERT INTO roles (name, description)
                      VALUES (?, ?)
                      ON DUPLICATE KEY UPDATE description = VALUES(description)`,
                args: [role.name, role.description],
                argTypes: [strArg, strArg],
            });
        }

        const roleRows = await conn.queryRaw({
            sql: `SELECT id, name FROM roles WHERE name IN ('owner', 'admin', 'b2b')`,
            args: [],
            argTypes: [],
        });

        const roleMap = new Map(
            roleRows.rows.map(([id, name]) => [String(name), Number(id)]),
        );
        const ownerRoleId = roleMap.get("owner");
        const adminRoleId = roleMap.get("admin");
        const b2bRoleId = roleMap.get("b2b");

        if (!ownerRoleId || !adminRoleId || !b2bRoleId) {
            throw new Error("Failed to resolve seeded roles.");
        }

        // 5. Seed RBAC permissions
        const permissionsToSeed = [
            { code: "dashboard:view", description: "مشاهده داشبورد مدیریت" },
            { code: "gift_requests:read", description: "مشاهده درخواست‌های هدیه" },
            {
                code: "gift_requests:read_all",
                description: "مشاهده تمامی درخواست‌ها در سطح کل سیستم",
            },
            {
                code: "gift_requests:update",
                description: "تغییر وضعیت و ویرایش درخواست‌ها",
            },
            {
                code: "gift_requests:delete",
                description: "حذف درخواست‌های هدیه",
            },
            { code: "notifications:read", description: "مشاهده اعلان‌ها" },
            { code: "search:use", description: "استفاده از جستجوی پنل" },
            {
                code: "catalog:manage",
                description: "مدیریت محصولات، دسته‌بندی‌ها، قیمت‌ها و جعبه‌ها",
            },
            {
                code: "prices:manage",
                description: "ویرایش مشخصات و قیمت محصولات و قیمت گریدهای جعبه‌ها",
            },
            {
                code: "security:view",
                description: "مشاهده گزارش امنیت و تاریخچه فعالیت کاربران",
            },
            { code: "users:manage", description: "مدیریت کاربران و ساخت حساب B2B" },
            {
                code: "roles:manage",
                description: "مدیریت نقش‌ها و بسته‌های دسترسی",
            },
            {
                code: "settings:manage",
                description: "مدیریت تنظیمات سامانه",
            },
        ];

        for (const perm of permissionsToSeed) {
            await conn.executeRaw({
                sql: `INSERT INTO permissions (code, description)
                      VALUES (?, ?)
                      ON DUPLICATE KEY UPDATE description = VALUES(description)`,
                args: [perm.code, perm.description],
                argTypes: [strArg, strArg],
            });
        }

        const permRows = await conn.queryRaw({
            sql: `SELECT id, code FROM permissions`,
            args: [],
            argTypes: [],
        });
        const permMap = new Map(
            permRows.rows.map(([id, code]) => [String(code), Number(id)]),
        );

        const ownerPermissions = permissionsToSeed.map((p) => p.code);
        const adminPermissions = ownerPermissions.filter(
            (code) => code !== "roles:manage" && code !== "settings:manage",
        );
        const b2bPermissions = [
            "dashboard:view",
            "gift_requests:read",
            "gift_requests:read_all",
            "gift_requests:update",
            "gift_requests:delete",
            "notifications:read",
            "search:use",
            "catalog:manage",
            "prices:manage",
        ];

        for (const code of ownerPermissions) {
            const permId = permMap.get(code);
            if (permId) {
                await conn.executeRaw({
                    sql: `INSERT IGNORE INTO role_permissions (role_id, permission_id) VALUES (?, ?)`,
                    args: [ownerRoleId, permId],
                    argTypes: [intArg, intArg],
                });
            }
        }

        for (const code of adminPermissions) {
            const permId = permMap.get(code);
            if (permId) {
                await conn.executeRaw({
                    sql: `INSERT IGNORE INTO role_permissions (role_id, permission_id) VALUES (?, ?)`,
                    args: [adminRoleId, permId],
                    argTypes: [intArg, intArg],
                });
            }
        }

        for (const code of b2bPermissions) {
            const permId = permMap.get(code);
            if (permId) {
                await conn.executeRaw({
                    sql: `INSERT IGNORE INTO role_permissions (role_id, permission_id) VALUES (?, ?)`,
                    args: [b2bRoleId, permId],
                    argTypes: [intArg, intArg],
                });
            }
        }

        // 5b. Seed per-attribute ABAC/RBAC permissions (preserving manual edits if already present)
        for (const attrPerm of GIFT_REQUEST_ATTRIBUTE_PERMISSIONS_SEED) {
            const targetRoleId = roleMap.get(attrPerm.role);
            if (!targetRoleId) continue;

            await conn.executeRaw({
                sql: `INSERT IGNORE INTO role_attribute_permissions (role_id, resource, attribute, can_read, can_edit, scope_rule)
                      VALUES (?, 'gift_requests', ?, ?, ?, ?)`,
                args: [
                    targetRoleId,
                    attrPerm.attribute,
                    attrPerm.canRead,
                    attrPerm.canEdit,
                    attrPerm.scopeRule,
                ],
                argTypes: [intArg, strArg, intArg, intArg, strArg],
            });
        }

        // 5c. Seed default web application settings (preserving manual edits if already present)
        for (const setting of APP_SETTINGS_SEED) {
            await conn.executeRaw({
                sql: `INSERT IGNORE INTO app_settings (\`key\`, value, label, description, group_name)
                      VALUES (?, ?, ?, ?, ?)`,
                args: [
                    setting.key,
                    setting.value,
                    setting.label,
                    setting.description,
                    setting.group_name,
                ],
                argTypes: [strArg, strArg, strArg, strArg, strArg],
            });
        }

        // 6. Ensure default B2B company exists
        const existingCompany = await conn.queryRaw({
            sql: `SELECT id FROM companies ORDER BY (LOWER(company_name) = 'tsco') DESC, id ASC LIMIT 1`,
            args: [],
            argTypes: [],
        });

        let companyId;
        if (existingCompany.rows.length > 0) {
            companyId = Number(existingCompany.rows[0][0]);
        } else {
            const defaultCompanyName = "شرکت توسعه فناوری تسکو";
            await conn.executeRaw({
                sql: `INSERT INTO companies (company_name) VALUES (?)`,
                args: [defaultCompanyName],
                argTypes: [strArg],
            });
            const inserted = await conn.queryRaw({
                sql: `SELECT id FROM companies WHERE company_name = ? ORDER BY id ASC LIMIT 1`,
                args: [defaultCompanyName],
                argTypes: [strArg],
            });
            companyId = Number(inserted.rows[0][0]);
        }

        // 7. Upsert default owner, admin & b2b users with bcrypt hashes
        const ownerHash = await bcrypt.hash("Iamdeveloper@@@81", 12);
        const adminHash = await bcrypt.hash("Admin@1234", 12);
        const b2bHash = await bcrypt.hash("B2b@1234", 12);

        await conn.executeRaw({
            sql: `INSERT INTO users (first_name, last_name, username, password, role_id, company_id, department, access_scope, is_active)
                  VALUES (?, ?, ?, ?, ?, NULL, ?, 'ALL', 1)
                  ON DUPLICATE KEY UPDATE
                    first_name = VALUES(first_name),
                    last_name = VALUES(last_name),
                    password = VALUES(password),
                    role_id = VALUES(role_id),
                    access_scope = VALUES(access_scope),
                    is_active = 1`,
            args: ["مالک", "سیستم", "habibetoon", ownerHash, ownerRoleId, "مدیریت ارشد"],
            argTypes: [strArg, strArg, strArg, strArg, intArg, strArg],
        });

        await conn.executeRaw({
            sql: `INSERT INTO users (first_name, last_name, username, password, role_id, company_id, department, access_scope, is_active)
                  VALUES (?, ?, ?, ?, ?, NULL, ?, 'ALL', 1)
                  ON DUPLICATE KEY UPDATE
                    first_name = VALUES(first_name),
                    last_name = VALUES(last_name),
                    password = VALUES(password),
                    role_id = VALUES(role_id),
                    access_scope = VALUES(access_scope),
                    is_active = 1`,
            args: ["مدیر", "سیستم", "admin", adminHash, adminRoleId, "مدیریت"],
            argTypes: [strArg, strArg, strArg, strArg, intArg, strArg],
        });

        await conn.executeRaw({
            sql: `INSERT INTO users (first_name, last_name, username, password, role_id, company_id, department, access_scope, is_active)
                  VALUES (?, ?, ?, ?, ?, ?, ?, 'COMPANY', 1)
                  ON DUPLICATE KEY UPDATE
                    first_name = VALUES(first_name),
                    last_name = VALUES(last_name),
                    password = VALUES(password),
                    role_id = VALUES(role_id),
                    company_id = VALUES(company_id),
                    access_scope = VALUES(access_scope),
                    is_active = 1`,
            args: [
                "علی",
                "محمدی",
                "b2buser",
                b2bHash,
                b2bRoleId,
                companyId,
                "تدارکات سازمانی",
            ],
            argTypes: [strArg, strArg, strArg, strArg, intArg, intArg, strArg],
        });

        const seededUsersRes = await conn.queryRaw({
            sql: `SELECT u.id, r.name FROM users u JOIN roles r ON r.id = u.role_id WHERE u.username IN ('habibetoon', 'admin', 'b2buser')`,
            args: [],
            argTypes: [],
        });

        const seededUserIds = new Map(
            seededUsersRes.rows.map(([id, roleName]) => [
                String(roleName),
                Number(id),
            ]),
        );

        for (const attrPerm of GIFT_REQUEST_ATTRIBUTE_PERMISSIONS_SEED) {
            const targetUserId = seededUserIds.get(attrPerm.role);
            if (!targetUserId) continue;

            await conn.executeRaw({
                sql: `INSERT IGNORE INTO user_attribute_permissions (user_id, resource, attribute, can_read, can_edit, scope_rule)
                      VALUES (?, 'gift_requests', ?, ?, ?, ?)`,
                args: [
                    targetUserId,
                    attrPerm.attribute,
                    attrPerm.canRead,
                    attrPerm.canEdit,
                    attrPerm.scopeRule,
                ],
                argTypes: [intArg, strArg, intArg, intArg, strArg],
            });
        }

        const b2bUserId = seededUserIds.get("b2b") ?? 0;

        // 8. Seed initial notifications if table is empty
        const notifCountRes = await conn.queryRaw({
            sql: `SELECT COUNT(*) FROM notifications`,
            args: [],
            argTypes: [],
        });
        const notifCount = Number(notifCountRes.rows[0]?.[0] ?? 0);

        if (notifCount === 0) {
            await conn.executeRaw({
                sql: `INSERT INTO notifications (target_role_id, type, title, description, link_url)
                      VALUES (?, 'SYSTEM', ?, ?, ?)`,
                args: [
                    adminRoleId,
                    "راه‌اندازی کنترل دسترسی RBAC + ABAC",
                    "دسترسی نقش‌ها و کاتالوگ محصولات تسکو با موفقیت آماده شد.",
                    "/admin/requests",
                ],
                argTypes: [intArg, strArg, strArg, strArg],
            });

            await conn.executeRaw({
                sql: `INSERT INTO notifications (target_role_id, type, title, description, link_url)
                      VALUES (?, 'INFO', ?, ?, ?)`,
                args: [
                    adminRoleId,
                    "به‌روزرسانی کاتالوگ هدایای سازمانی",
                    `${PRODUCTS_SEED.length} محصول در ${PRODUCT_CATEGORIES_SEED.length} دسته‌بندی بارگذاری شدند.`,
                    "/gift",
                ],
                argTypes: [intArg, strArg, strArg, strArg],
            });

            if (b2bUserId) {
                await conn.executeRaw({
                    sql: `INSERT INTO notifications (user_id, type, title, description, link_url)
                          VALUES (?, 'INFO', ?, ?, ?)`,
                    args: [
                        b2bUserId,
                        "به پنل همکار سازمانی خوش آمدید",
                        "درخواست‌های هدیه شرکت شما از بخش درخواست‌ها قابل پیگیری است.",
                        "/admin/requests",
                    ],
                    argTypes: [intArg, strArg, strArg, strArg],
                });
            }
        }

        // 9. Seed initial audit log entry if table is empty
        const auditCountRes = await conn.queryRaw({
            sql: `SELECT COUNT(*) FROM audit_logs`,
            args: [],
            argTypes: [],
        });
        const auditCount = Number(auditCountRes.rows[0]?.[0] ?? 0);

        if (auditCount === 0) {
            await conn.executeRaw({
                sql: `INSERT INTO audit_logs (actor_user_id, actor_username, actor_role, action, resource, resource_id, summary, severity)
                      VALUES (NULL, 'system', 'system', 'SYSTEM_AUDIT_INITIALIZED', 'security', NULL, ?, 'INFO')`,
                args: ["سیستم ثبت رویدادهای امنیتی و ممیزی فعالیت کاربران راه‌اندازی شد."],
                argTypes: [strArg],
            });
        }

        console.log(
            `Seed completed: ${BOX_SIZES_SEED.length} boxes, ${PRODUCT_CATEGORIES_SEED.length} categories, ${PRODUCTS_SEED.length} products, 3 roles, 3 users.`,
        );
    } finally {
        await conn.dispose();
    }
}

runSeed().catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
});

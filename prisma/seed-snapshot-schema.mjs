export const SNAPSHOT_FILE_URL = new URL("./seed-snapshot.json", import.meta.url);

export const ARG_TYPES = {
    int: { arity: "scalar", scalarType: "int" },
    string: { arity: "scalar", scalarType: "string" },
    datetime: { arity: "scalar", scalarType: "datetime" },
    json: { arity: "scalar", scalarType: "string" },
};

export function resolveMariaDbPoolConfig(connectionLimit) {
    if (process.env.DATABASE_HOST) {
        return {
            host: process.env.DATABASE_HOST,
            port: Number(process.env.DATABASE_PORT ?? 3306),
            user: process.env.DATABASE_USER,
            password: process.env.DATABASE_PASSWORD,
            database: process.env.DATABASE_NAME,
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

export function coerceParamValue(value, colType) {
    if (value === null || value === undefined) {
        return null;
    }

    if (colType === "int") {
        return Number(value);
    }

    if (colType === "json") {
        return typeof value === "string" ? value : JSON.stringify(value);
    }

    if (colType === "datetime") {
        return value instanceof Date ? value.toISOString() : String(value);
    }

    return String(value);
}

/**
 * All database tables ordered by foreign-key dependency so a fresh DB can be
 * populated sequentially without violating constraints.
 */
export const SNAPSHOT_TABLES = [
    {
        table: "box_sizes",
        orderBy: "`id` ASC",
        columns: [
            { name: "id", type: "int" },
            { name: "code", type: "string" },
            { name: "name", type: "string" },
            { name: "created_at", type: "datetime" },
            { name: "updated_at", type: "datetime" },
        ],
    },
    {
        table: "box_grades",
        orderBy: "`id` ASC",
        columns: [
            { name: "id", type: "int" },
            { name: "box_size_id", type: "int" },
            { name: "grade", type: "string" },
            { name: "label", type: "string" },
            { name: "price", type: "int" },
            { name: "created_at", type: "datetime" },
            { name: "updated_at", type: "datetime" },
        ],
    },
    {
        table: "product_categories",
        orderBy: "`id` ASC",
        columns: [
            { name: "id", type: "int" },
            { name: "name", type: "string" },
            { name: "slug", type: "string" },
            { name: "description", type: "string" },
            { name: "is_active", type: "int" },
            { name: "created_at", type: "datetime" },
            { name: "updated_at", type: "datetime" },
        ],
    },
    {
        table: "products",
        orderBy: "`id` ASC",
        columns: [
            { name: "id", type: "int" },
            { name: "category_id", type: "int" },
            { name: "sku", type: "string" },
            { name: "name", type: "string" },
            { name: "description", type: "string" },
            { name: "price", type: "int" },
            { name: "image_url", type: "string" },
            { name: "is_active", type: "int" },
            { name: "created_at", type: "datetime" },
            { name: "updated_at", type: "datetime" },
        ],
    },
    {
        table: "roles",
        orderBy: "`id` ASC",
        columns: [
            { name: "id", type: "int" },
            { name: "name", type: "string" },
            { name: "description", type: "string" },
            { name: "created_at", type: "datetime" },
        ],
    },
    {
        table: "permissions",
        orderBy: "`id` ASC",
        columns: [
            { name: "id", type: "int" },
            { name: "code", type: "string" },
            { name: "description", type: "string" },
            { name: "created_at", type: "datetime" },
        ],
    },
    {
        table: "role_permissions",
        orderBy: "`role_id` ASC, `permission_id` ASC",
        insertIgnore: true,
        columns: [
            { name: "role_id", type: "int" },
            { name: "permission_id", type: "int" },
        ],
    },
    {
        table: "role_attribute_permissions",
        orderBy: "`id` ASC",
        columns: [
            { name: "id", type: "int" },
            { name: "role_id", type: "int" },
            { name: "resource", type: "string" },
            { name: "attribute", type: "string" },
            { name: "can_read", type: "int" },
            { name: "can_edit", type: "int" },
            { name: "scope_rule", type: "string" },
            { name: "created_at", type: "datetime" },
            { name: "updated_at", type: "datetime" },
        ],
    },
    {
        table: "app_settings",
        orderBy: "`id` ASC",
        columns: [
            { name: "id", type: "int" },
            { name: "key", type: "string" },
            { name: "value", type: "string" },
            { name: "label", type: "string" },
            { name: "description", type: "string" },
            { name: "group_name", type: "string" },
            { name: "updated_at", type: "datetime" },
        ],
    },
    {
        table: "companies",
        orderBy: "`id` ASC",
        columns: [
            { name: "id", type: "int" },
            { name: "company_name", type: "string" },
            { name: "registration_number", type: "string" },
            { name: "created_at", type: "datetime" },
        ],
    },
    {
        table: "users",
        orderBy: "`id` ASC",
        columns: [
            { name: "id", type: "int" },
            { name: "first_name", type: "string" },
            { name: "last_name", type: "string" },
            { name: "username", type: "string" },
            { name: "password", type: "string" },
            { name: "role_id", type: "int" },
            { name: "company_id", type: "int" },
            { name: "department", type: "string" },
            { name: "access_scope", type: "string" },
            { name: "is_active", type: "int" },
            { name: "created_at", type: "datetime" },
            { name: "updated_at", type: "datetime" },
        ],
    },
    {
        table: "user_attribute_permissions",
        orderBy: "`id` ASC",
        columns: [
            { name: "id", type: "int" },
            { name: "user_id", type: "int" },
            { name: "resource", type: "string" },
            { name: "attribute", type: "string" },
            { name: "can_read", type: "int" },
            { name: "can_edit", type: "int" },
            { name: "scope_rule", type: "string" },
            { name: "created_at", type: "datetime" },
            { name: "updated_at", type: "datetime" },
        ],
    },
    {
        table: "gift_requests",
        orderBy: "`id` ASC",
        columns: [
            { name: "id", type: "int" },
            { name: "tracking_code", type: "string" },
            { name: "company_id", type: "int" },
            { name: "box_size_id", type: "int" },
            { name: "box_grade", type: "string" },
            { name: "box_price_snapshot", type: "int" },
            { name: "total_price_snapshot", type: "int" },
            { name: "company_name_snapshot", type: "string" },
            { name: "registration_number_snapshot", type: "string" },
            { name: "contact_name", type: "string" },
            { name: "contact_job_title", type: "string" },
            { name: "contact_phone", type: "string" },
            { name: "contact_email", type: "string" },
            { name: "customer_notes", type: "string" },
            { name: "visitor_requests", type: "json" },
            { name: "status", type: "string" },
            { name: "assigned_to_user_id", type: "int" },
            { name: "confirmed_by_user_id", type: "int" },
            { name: "confirmed_at", type: "datetime" },
            { name: "delivered_at", type: "datetime" },
            { name: "submitted_at", type: "datetime" },
            { name: "updated_at", type: "datetime" },
        ],
    },
    {
        table: "gift_request_items",
        orderBy: "`id` ASC",
        columns: [
            { name: "id", type: "int" },
            { name: "gift_request_id", type: "int" },
            { name: "product_id", type: "int" },
            { name: "product_name_snapshot", type: "string" },
            { name: "sku_snapshot", type: "string" },
            { name: "unit_price_snapshot", type: "int" },
            { name: "quantity", type: "int" },
            { name: "created_at", type: "datetime" },
        ],
    },
    {
        table: "request_history",
        orderBy: "`id` ASC",
        columns: [
            { name: "id", type: "int" },
            { name: "gift_request_id", type: "int" },
            { name: "description", type: "string" },
            { name: "created_at", type: "datetime" },
        ],
    },
    {
        table: "notifications",
        orderBy: "`id` ASC",
        columns: [
            { name: "id", type: "int" },
            { name: "user_id", type: "int" },
            { name: "target_role_id", type: "int" },
            { name: "gift_request_id", type: "int" },
            { name: "type", type: "string" },
            { name: "title", type: "string" },
            { name: "description", type: "string" },
            { name: "link_url", type: "string" },
            { name: "is_read", type: "int" },
            { name: "created_at", type: "datetime" },
        ],
    },
    {
        table: "audit_logs",
        orderBy: "`id` ASC",
        columns: [
            { name: "id", type: "int" },
            { name: "actor_user_id", type: "int" },
            { name: "actor_username", type: "string" },
            { name: "actor_name", type: "string" },
            { name: "actor_role", type: "string" },
            { name: "action", type: "string" },
            { name: "resource", type: "string" },
            { name: "resource_id", type: "string" },
            { name: "summary", type: "string" },
            { name: "details", type: "json" },
            { name: "ip_address", type: "string" },
            { name: "user_agent", type: "string" },
            { name: "severity", type: "string" },
            { name: "created_at", type: "datetime" },
        ],
    },
];

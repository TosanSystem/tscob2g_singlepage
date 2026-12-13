-- CreateTable
CREATE TABLE `role_attribute_permissions` (
    `id` INTEGER UNSIGNED NOT NULL AUTO_INCREMENT,
    `role_id` INTEGER UNSIGNED NOT NULL,
    `resource` VARCHAR(80) NOT NULL,
    `attribute` VARCHAR(80) NOT NULL,
    `can_read` BOOLEAN NOT NULL DEFAULT true,
    `can_edit` BOOLEAN NOT NULL DEFAULT false,
    `scope_rule` ENUM('ALL', 'COMPANY', 'ASSIGNED', 'OWN') NOT NULL DEFAULT 'OWN',
    `created_at` TIMESTAMP(0) NULL DEFAULT CURRENT_TIMESTAMP(0),
    `updated_at` TIMESTAMP(0) NULL DEFAULT CURRENT_TIMESTAMP(0),

    INDEX `idx_attr_perm_resource`(`resource`),
    UNIQUE INDEX `uq_role_resource_attribute`(`role_id`, `resource`, `attribute`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `app_settings` (
    `id` INTEGER UNSIGNED NOT NULL AUTO_INCREMENT,
    `key` VARCHAR(100) NOT NULL,
    `value` TEXT NOT NULL,
    `label` VARCHAR(150) NOT NULL,
    `description` VARCHAR(300) NULL,
    `group_name` VARCHAR(60) NOT NULL DEFAULT 'general',
    `updated_at` TIMESTAMP(0) NULL DEFAULT CURRENT_TIMESTAMP(0),

    UNIQUE INDEX `uq_app_settings_key`(`key`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `role_attribute_permissions` ADD CONSTRAINT `fk_attr_perm_role` FOREIGN KEY (`role_id`) REFERENCES `roles`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

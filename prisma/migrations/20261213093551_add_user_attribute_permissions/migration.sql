-- CreateTable
CREATE TABLE `user_attribute_permissions` (
    `id` INTEGER UNSIGNED NOT NULL AUTO_INCREMENT,
    `user_id` INTEGER UNSIGNED NOT NULL,
    `resource` VARCHAR(80) NOT NULL,
    `attribute` VARCHAR(80) NOT NULL,
    `can_read` BOOLEAN NOT NULL DEFAULT true,
    `can_edit` BOOLEAN NOT NULL DEFAULT false,
    `scope_rule` ENUM('ALL', 'COMPANY', 'ASSIGNED', 'OWN') NOT NULL DEFAULT 'OWN',
    `created_at` TIMESTAMP(0) NULL DEFAULT CURRENT_TIMESTAMP(0),
    `updated_at` TIMESTAMP(0) NULL DEFAULT CURRENT_TIMESTAMP(0),

    INDEX `idx_user_attr_perm_resource`(`resource`),
    UNIQUE INDEX `uq_user_resource_attribute`(`user_id`, `resource`, `attribute`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `user_attribute_permissions` ADD CONSTRAINT `fk_user_attr_perm_user` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- CreateTable
CREATE TABLE `audit_logs` (
    `id` INTEGER UNSIGNED NOT NULL AUTO_INCREMENT,
    `actor_user_id` INTEGER UNSIGNED NULL,
    `actor_username` VARCHAR(80) NOT NULL,
    `actor_role` VARCHAR(60) NOT NULL,
    `action` VARCHAR(80) NOT NULL,
    `resource` VARCHAR(80) NOT NULL,
    `resource_id` VARCHAR(100) NULL,
    `summary` VARCHAR(500) NOT NULL,
    `details` JSON NULL,
    `ip_address` VARCHAR(64) NULL,
    `user_agent` VARCHAR(300) NULL,
    `severity` ENUM('INFO', 'WARNING', 'CRITICAL') NOT NULL DEFAULT 'INFO',
    `created_at` TIMESTAMP(0) NULL DEFAULT CURRENT_TIMESTAMP(0),

    INDEX `idx_audit_actor_user`(`actor_user_id`),
    INDEX `idx_audit_action`(`action`),
    INDEX `idx_audit_resource`(`resource`),
    INDEX `idx_audit_severity`(`severity`),
    INDEX `idx_audit_created`(`created_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `audit_logs` ADD CONSTRAINT `fk_audit_logs_actor_user` FOREIGN KEY (`actor_user_id`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

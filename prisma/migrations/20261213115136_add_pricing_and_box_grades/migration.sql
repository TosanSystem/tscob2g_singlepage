-- AlterTable
ALTER TABLE `gift_request_items` ADD COLUMN `unit_price_snapshot` INTEGER UNSIGNED NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE `gift_requests` ADD COLUMN `box_grade` ENUM('NORMAL', 'A', 'B', 'C') NOT NULL DEFAULT 'NORMAL',
    ADD COLUMN `box_price_snapshot` INTEGER UNSIGNED NOT NULL DEFAULT 0,
    ADD COLUMN `total_price_snapshot` INTEGER UNSIGNED NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE `products` ADD COLUMN `price` INTEGER UNSIGNED NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE `box_grades` (
    `id` INTEGER UNSIGNED NOT NULL AUTO_INCREMENT,
    `box_size_id` INTEGER UNSIGNED NOT NULL,
    `grade` ENUM('NORMAL', 'A', 'B', 'C') NOT NULL,
    `label` VARCHAR(80) NOT NULL,
    `price` INTEGER UNSIGNED NOT NULL DEFAULT 0,
    `created_at` TIMESTAMP(0) NULL DEFAULT CURRENT_TIMESTAMP(0),
    `updated_at` TIMESTAMP(0) NULL DEFAULT CURRENT_TIMESTAMP(0),

    INDEX `idx_box_grades_box_size`(`box_size_id`),
    UNIQUE INDEX `uq_box_size_grade`(`box_size_id`, `grade`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `box_grades` ADD CONSTRAINT `fk_box_grades_box_size` FOREIGN KEY (`box_size_id`) REFERENCES `box_sizes`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

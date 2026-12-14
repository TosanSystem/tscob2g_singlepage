-- AlterTable
ALTER TABLE `audit_logs` ADD COLUMN `actor_name` VARCHAR(200) NULL;

-- CreateIndex
CREATE INDEX `idx_audit_actor_name` ON `audit_logs`(`actor_name`);

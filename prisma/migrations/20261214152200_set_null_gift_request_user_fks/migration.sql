-- DropForeignKey
ALTER TABLE `gift_requests` DROP FOREIGN KEY `fk_requests_assigned_user`;

-- DropForeignKey
ALTER TABLE `gift_requests` DROP FOREIGN KEY `fk_requests_confirmed_user`;

-- AddForeignKey
ALTER TABLE `gift_requests` ADD CONSTRAINT `fk_requests_assigned_user` FOREIGN KEY (`assigned_to_user_id`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `gift_requests` ADD CONSTRAINT `fk_requests_confirmed_user` FOREIGN KEY (`confirmed_by_user_id`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

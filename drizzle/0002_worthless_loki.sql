ALTER TABLE `customers` DROP INDEX `idx_phone`;--> statement-breakpoint
ALTER TABLE `jobs` DROP INDEX `idx_job_customer_id`;--> statement-breakpoint
ALTER TABLE `appointments` MODIFY COLUMN `status` enum('scheduled','confirmed','rescheduled','cancelled','no_show','arrived','converted') DEFAULT 'scheduled';--> statement-breakpoint
ALTER TABLE `audit_logs` MODIFY COLUMN `action` enum('create','update','delete','status_change') NOT NULL;--> statement-breakpoint
ALTER TABLE `audit_logs` ADD `module` varchar(50) NOT NULL;--> statement-breakpoint
ALTER TABLE `cashflow` ADD `account` enum('KBank-225','KBank-051') DEFAULT 'KBank-225' NOT NULL;--> statement-breakpoint
ALTER TABLE `cashflow` ADD `type` enum('IN','OUT') NOT NULL;--> statement-breakpoint
ALTER TABLE `cashflow` ADD `money_in` decimal(12,2) DEFAULT '0';--> statement-breakpoint
ALTER TABLE `cashflow` ADD `money_out` decimal(12,2) DEFAULT '0';--> statement-breakpoint
ALTER TABLE `cashflow` ADD `re_no` varchar(50);--> statement-breakpoint
ALTER TABLE `cashflow` ADD `payee` varchar(255);--> statement-breakpoint
ALTER TABLE `cashflow` ADD `running_balance` decimal(12,2) DEFAULT '0';--> statement-breakpoint
ALTER TABLE `settings` ADD `shop_address` text;--> statement-breakpoint
ALTER TABLE `settings` ADD `shop_phone` varchar(20);--> statement-breakpoint
ALTER TABLE `settings` ADD `shop_email` varchar(255);--> statement-breakpoint
ALTER TABLE `appointments` ADD CONSTRAINT `appointments_customer_id_customers_id_fk` FOREIGN KEY (`customer_id`) REFERENCES `customers`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `appointments` ADD CONSTRAINT `appointments_vehicle_id_vehicles_id_fk` FOREIGN KEY (`vehicle_id`) REFERENCES `vehicles`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `cashflow` ADD CONSTRAINT `cashflow_job_id_jobs_id_fk` FOREIGN KEY (`job_id`) REFERENCES `jobs`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `job_items` ADD CONSTRAINT `job_items_job_id_jobs_id_fk` FOREIGN KEY (`job_id`) REFERENCES `jobs`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `job_items` ADD CONSTRAINT `job_items_part_id_parts_id_fk` FOREIGN KEY (`part_id`) REFERENCES `parts`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `jobs` ADD CONSTRAINT `jobs_customer_id_customers_id_fk` FOREIGN KEY (`customer_id`) REFERENCES `customers`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `jobs` ADD CONSTRAINT `jobs_vehicle_id_vehicles_id_fk` FOREIGN KEY (`vehicle_id`) REFERENCES `vehicles`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `vehicles` ADD CONSTRAINT `vehicles_customer_id_customers_id_fk` FOREIGN KEY (`customer_id`) REFERENCES `customers`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `idx_appt_customer_id` ON `appointments` (`customer_id`);--> statement-breakpoint
CREATE INDEX `idx_appt_date` ON `appointments` (`appointment_date`);--> statement-breakpoint
CREATE INDEX `idx_audit_module` ON `audit_logs` (`module`);--> statement-breakpoint
CREATE INDEX `idx_audit_action` ON `audit_logs` (`action`);--> statement-breakpoint
CREATE INDEX `idx_audit_created_at` ON `audit_logs` (`createdAt`);--> statement-breakpoint
CREATE INDEX `idx_cashflow_date` ON `cashflow` (`transaction_date`);--> statement-breakpoint
CREATE INDEX `idx_cashflow_account` ON `cashflow` (`account`);--> statement-breakpoint
CREATE INDEX `idx_cashflow_job_id` ON `cashflow` (`job_id`);--> statement-breakpoint
CREATE INDEX `idx_phone` ON `customers` (`phone`);--> statement-breakpoint
CREATE INDEX `idx_job_item_job_id` ON `job_items` (`job_id`);--> statement-breakpoint
CREATE INDEX `idx_job_item_part_id` ON `job_items` (`part_id`);--> statement-breakpoint
CREATE INDEX `idx_job_customer_id` ON `jobs` (`customer_id`);--> statement-breakpoint
CREATE INDEX `idx_job_vehicle_id` ON `jobs` (`vehicle_id`);--> statement-breakpoint
CREATE INDEX `idx_job_status` ON `jobs` (`status`);--> statement-breakpoint
CREATE INDEX `idx_vehicle_customer_id` ON `vehicles` (`customer_id`);--> statement-breakpoint
ALTER TABLE `audit_logs` DROP COLUMN `table_name`;--> statement-breakpoint
ALTER TABLE `audit_logs` DROP COLUMN `user_agent`;--> statement-breakpoint
ALTER TABLE `cashflow` DROP COLUMN `transaction_type`;--> statement-breakpoint
ALTER TABLE `cashflow` DROP COLUMN `amount`;--> statement-breakpoint
ALTER TABLE `cashflow` DROP COLUMN `payment_method`;--> statement-breakpoint
ALTER TABLE `cashflow` DROP COLUMN `account_number`;--> statement-breakpoint
ALTER TABLE `cashflow` DROP COLUMN `related_id`;
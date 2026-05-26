CREATE TABLE `appointments` (
	`id` int AUTO_INCREMENT NOT NULL,
	`customer_id` int NOT NULL,
	`vehicle_id` int,
	`appointment_date` date NOT NULL,
	`appointment_time` varchar(10),
	`description` text,
	`status` enum('scheduled','confirmed','completed','cancelled') DEFAULT 'scheduled',
	`job_id` int,
	`remark` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `appointments_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `audit_logs` (
	`id` int AUTO_INCREMENT NOT NULL,
	`user_id` int,
	`action` enum('create','update','delete') NOT NULL,
	`table_name` varchar(100) NOT NULL,
	`record_id` int NOT NULL,
	`old_value` json,
	`new_value` json,
	`ip_address` varchar(45),
	`user_agent` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `audit_logs_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `cashflow` (
	`id` int AUTO_INCREMENT NOT NULL,
	`transaction_date` date NOT NULL,
	`transaction_type` enum('income','expense') NOT NULL,
	`category` varchar(100) NOT NULL,
	`description` text,
	`amount` decimal(12,2) NOT NULL,
	`payment_method` enum('cash','bank_transfer','credit_card','cheque') DEFAULT 'cash',
	`account_number` varchar(50),
	`job_id` int,
	`related_id` int,
	`remark` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `cashflow_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `customers` (
	`id` int AUTO_INCREMENT NOT NULL,
	`customer_code` varchar(20) NOT NULL,
	`name` varchar(255) NOT NULL,
	`phone` varchar(20),
	`line_id` varchar(100),
	`customer_type` enum('individual','company') DEFAULT 'individual',
	`remark` text,
	`is_active` boolean DEFAULT true,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `customers_id` PRIMARY KEY(`id`),
	CONSTRAINT `customers_customer_code_unique` UNIQUE(`customer_code`),
	CONSTRAINT `idx_phone` UNIQUE(`phone`)
);
--> statement-breakpoint
CREATE TABLE `job_items` (
	`id` int AUTO_INCREMENT NOT NULL,
	`job_id` int NOT NULL,
	`part_id` int,
	`item_type` enum('labor','parts','discount') NOT NULL,
	`item_name` varchar(255) NOT NULL,
	`qty` decimal(10,2) NOT NULL,
	`unit_cost` decimal(12,2) DEFAULT '0',
	`unit_price` decimal(12,2) NOT NULL,
	`total_cost` decimal(12,2) DEFAULT '0',
	`total_price` decimal(12,2) NOT NULL,
	`gross_profit` decimal(12,2) DEFAULT '0',
	`gp_percent` decimal(5,2) DEFAULT '0',
	`remark` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `job_items_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `jobs` (
	`id` int AUTO_INCREMENT NOT NULL,
	`job_no` varchar(20) NOT NULL,
	`job_date` date NOT NULL,
	`customer_id` int NOT NULL,
	`vehicle_id` int NOT NULL,
	`customer_name` varchar(255) NOT NULL,
	`phone` varchar(20),
	`license_plate` varchar(20) NOT NULL,
	`car_model` varchar(100),
	`mileage` int,
	`problem` text,
	`receptionist` varchar(100),
	`status` enum('received','in_progress','waiting_parts','waiting_approval','inspection','completed','ready_delivery','delivered','cancelled') DEFAULT 'received',
	`due_date` date,
	`payment_status` enum('unpaid','partial','paid','overdue','cancelled') DEFAULT 'unpaid',
	`total_sell` decimal(12,2) DEFAULT '0',
	`total_cost` decimal(12,2) DEFAULT '0',
	`total_labor` decimal(12,2) DEFAULT '0',
	`total_parts` decimal(12,2) DEFAULT '0',
	`discount` decimal(12,2) DEFAULT '0',
	`net_total` decimal(12,2) DEFAULT '0',
	`gross_profit` decimal(12,2) DEFAULT '0',
	`gp_percent` decimal(5,2) DEFAULT '0',
	`remark` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `jobs_id` PRIMARY KEY(`id`),
	CONSTRAINT `jobs_job_no_unique` UNIQUE(`job_no`),
	CONSTRAINT `idx_job_no` UNIQUE(`job_no`),
	CONSTRAINT `idx_job_customer_id` UNIQUE(`customer_id`)
);
--> statement-breakpoint
CREATE TABLE `parts` (
	`id` int AUTO_INCREMENT NOT NULL,
	`part_code` varchar(50) NOT NULL,
	`part_name` varchar(255) NOT NULL,
	`category` varchar(100),
	`cost_price` decimal(12,2) NOT NULL,
	`sell_price` decimal(12,2) NOT NULL,
	`stock_qty` int DEFAULT 0,
	`min_stock_qty` int DEFAULT 5,
	`unit` varchar(20) DEFAULT 'ชิ้น',
	`supplier` varchar(100),
	`remark` text,
	`is_active` boolean DEFAULT true,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `parts_id` PRIMARY KEY(`id`),
	CONSTRAINT `parts_part_code_unique` UNIQUE(`part_code`),
	CONSTRAINT `idx_part_code` UNIQUE(`part_code`)
);
--> statement-breakpoint
CREATE TABLE `settings` (
	`id` int AUTO_INCREMENT NOT NULL,
	`shop_name` varchar(255) DEFAULT 'Maztech Garage',
	`reserve_percent` decimal(5,2) DEFAULT '30',
	`partner_oh` decimal(5,2) DEFAULT '25',
	`partner_guy` decimal(5,2) DEFAULT '25',
	`partner_oil` decimal(5,2) DEFAULT '25',
	`partner_pong` decimal(5,2) DEFAULT '25',
	`fixed_rent` decimal(12,2) DEFAULT '35000',
	`fixed_mechanic_salary` decimal(12,2) DEFAULT '45000',
	`fixed_utilities` decimal(12,2) DEFAULT '3000',
	`default_receive_account` varchar(50) DEFAULT 'KBank-225',
	`default_payment_account` varchar(50) DEFAULT 'KBank-051',
	`last_job_number` int DEFAULT 0,
	`last_customer_number` int DEFAULT 0,
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `settings_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `vehicles` (
	`id` int AUTO_INCREMENT NOT NULL,
	`customer_id` int NOT NULL,
	`license_plate` varchar(20) NOT NULL,
	`brand` varchar(100) NOT NULL,
	`model` varchar(100) NOT NULL,
	`year` int,
	`color` varchar(50),
	`last_mileage` int,
	`remark` text,
	`is_active` boolean DEFAULT true,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `vehicles_id` PRIMARY KEY(`id`),
	CONSTRAINT `vehicles_license_plate_unique` UNIQUE(`license_plate`)
);

CREATE TABLE `transactions` (
	`id` text PRIMARY KEY NOT NULL,
	`used_at` integer NOT NULL,
	`amount` integer NOT NULL,
	`merchant_name` text NOT NULL,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `transactions_used_at_id_idx` ON `transactions` (`used_at`,`id`);
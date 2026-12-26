CREATE TABLE `__new_devices` (
	`id` text PRIMARY KEY NOT NULL,
	`access_token_hash` text NOT NULL,
	`apns_token` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
INSERT INTO `__new_devices` (`id`, `access_token_hash`, `created_at`, `updated_at`)
SELECT `id`, `access_token_hash`, `created_at`, `created_at` FROM `devices`;
--> statement-breakpoint
DROP TABLE `devices`;--> statement-breakpoint
ALTER TABLE `__new_devices` RENAME TO `devices`;--> statement-breakpoint
CREATE UNIQUE INDEX `devices_access_token_hash_unique` ON `devices` (`access_token_hash`);

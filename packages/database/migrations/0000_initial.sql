CREATE TABLE `device_registrations` (
	`id` text PRIMARY KEY NOT NULL,
	`state` text NOT NULL,
	`code` text NOT NULL,
	`token_hash` text NOT NULL,
	`expires_at` integer NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	CONSTRAINT "valid_state" CHECK("device_registrations"."state" IN ('pending', 'approved', 'consumed'))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `device_registrations_code_unique` ON `device_registrations` (`code`);--> statement-breakpoint
CREATE INDEX `idx_registration_expires_at` ON `device_registrations` (`expires_at`);--> statement-breakpoint
CREATE TABLE `devices` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` integer NOT NULL
);

ALTER TABLE `devices` ADD `access_token_hash` text NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX `devices_access_token_hash_unique` ON `devices` (`access_token_hash`);
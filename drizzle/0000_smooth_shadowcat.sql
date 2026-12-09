CREATE TABLE `q_listings` (
	`id` text PRIMARY KEY NOT NULL,
	`owner` text NOT NULL,
	`shop` text NOT NULL,
	`en` text NOT NULL,
	`ar` text NOT NULL,
	`unit` text NOT NULL,
	`cents` integer NOT NULL,
	`qty` integer NOT NULL,
	`place` text NOT NULL,
	`lat` real NOT NULL,
	`lon` real NOT NULL,
	`phone` text NOT NULL,
	`at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `q_orders` (
	`id` text PRIMARY KEY NOT NULL,
	`listing` text NOT NULL,
	`qty` integer NOT NULL,
	`cents` integer NOT NULL,
	`status` text NOT NULL,
	`at` text NOT NULL,
	`paid_at` text,
	FOREIGN KEY (`listing`) REFERENCES `q_listings`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `q_order_lookup` ON `q_orders` (`listing`,`status`);
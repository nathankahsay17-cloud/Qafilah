CREATE TABLE `q_growers` (
	`id` text PRIMARY KEY NOT NULL,
	`owner` text NOT NULL,
	`name` text NOT NULL,
	`mime` text NOT NULL,
	`audio` text NOT NULL,
	`cues` text NOT NULL,
	`active` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `q_grower_owner` ON `q_growers` (`owner`);--> statement-breakpoint
CREATE TABLE `q_order_sources` (
	`order_id` text PRIMARY KEY NOT NULL,
	`buyer` text NOT NULL,
	`via` text NOT NULL,
	`is_repeat` integer NOT NULL,
	FOREIGN KEY (`order_id`) REFERENCES `q_orders`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `q_buyer_history` ON `q_order_sources` (`buyer`);
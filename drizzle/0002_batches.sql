CREATE TABLE `q_batch_requests` (
	`batch` text PRIMARY KEY NOT NULL,
	`requested_at` text NOT NULL,
	FOREIGN KEY (`batch`) REFERENCES `q_batches`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `q_batch_reservations` (
	`id` text PRIMARY KEY NOT NULL,
	`batch` text NOT NULL,
	`visitor` text NOT NULL,
	`qty` integer NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`batch`) REFERENCES `q_batches`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "q_batch_reserved_qty" CHECK("q_batch_reservations"."qty" BETWEEN 1 AND 10000)
);
--> statement-breakpoint
CREATE INDEX `q_batch_reservations_batch_visitor` ON `q_batch_reservations` (`batch`,`visitor`);--> statement-breakpoint
CREATE TABLE `q_batches` (
	`id` text PRIMARY KEY NOT NULL,
	`owner` text NOT NULL,
	`shop` text NOT NULL,
	`title` text NOT NULL,
	`place` text NOT NULL,
	`minimum` integer NOT NULL,
	`capacity` integer NOT NULL,
	`cents` integer NOT NULL,
	`deadline` text NOT NULL,
	`pickup_at` text NOT NULL,
	`decision` text DEFAULT 'open' NOT NULL,
	`created_at` text NOT NULL,
	`decided_at` text,
	CONSTRAINT "q_batch_minimum" CHECK("q_batches"."minimum" >= 1),
	CONSTRAINT "q_batch_capacity" CHECK("q_batches"."capacity" >= "q_batches"."minimum" AND "q_batches"."capacity" <= 10000),
	CONSTRAINT "q_batch_price" CHECK("q_batches"."cents" BETWEEN 1 AND 10000000),
	CONSTRAINT "q_batch_pickup_time" CHECK("q_batches"."pickup_at" >= "q_batches"."deadline"),
	CONSTRAINT "q_batch_decision" CHECK("q_batches"."decision" IN ('open', 'confirmed', 'declined'))
);
--> statement-breakpoint
CREATE INDEX `q_batches_owner_pickup` ON `q_batches` (`owner`,`pickup_at`);--> statement-breakpoint
CREATE INDEX `q_batches_pickup` ON `q_batches` (`pickup_at`);
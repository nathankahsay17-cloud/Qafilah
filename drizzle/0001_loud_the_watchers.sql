CREATE TABLE `q_drafts` (
	`mid` text PRIMARY KEY NOT NULL,
	`digest` text NOT NULL,
	`phone` text NOT NULL,
	`transcript` text,
	`items` text,
	`expires` integer NOT NULL,
	`lease` integer NOT NULL,
	`sent` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `q_drafts_digest_unique` ON `q_drafts` (`digest`);
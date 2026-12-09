CREATE TABLE `q_voice_reviews` (
	`mid` text PRIMARY KEY NOT NULL,
	`lat` real,
	`lon` real,
	`state` text DEFAULT 'review' NOT NULL,
	`version` integer DEFAULT 1 NOT NULL,
	`disclosed` integer DEFAULT 0 NOT NULL,
	`spoken` integer DEFAULT 0 NOT NULL,
	FOREIGN KEY (`mid`) REFERENCES `q_drafts`(`mid`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `q_voice_senders` (
	`phone` text PRIMARY KEY NOT NULL,
	`draft_mid` text,
	`last_stamp` integer DEFAULT 0 NOT NULL,
	`lock_id` text,
	`lock_until` integer DEFAULT 0 NOT NULL,
	`expires` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `q_voice_turns` (
	`mid` text PRIMARY KEY NOT NULL,
	`phone` text NOT NULL,
	`draft_mid` text,
	`version` integer NOT NULL,
	`reply` text NOT NULL,
	`voice` integer NOT NULL,
	`prompt` integer NOT NULL,
	`text_id` text,
	`audio_id` text,
	`expires` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `q_voice_text_ack` ON `q_voice_turns` (`phone`,`text_id`);--> statement-breakpoint
CREATE INDEX `q_voice_audio_ack` ON `q_voice_turns` (`phone`,`audio_id`);
PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_territories` (
	`id` text PRIMARY KEY,
	`name` text NOT NULL,
	`string` text NOT NULL,
	`population` integer DEFAULT 1 NOT NULL,
	`max_population` integer DEFAULT 1 NOT NULL,
	`empire_id` integer,
	CONSTRAINT `fk_territories_empire_id_empires_id_fk` FOREIGN KEY (`empire_id`) REFERENCES `empires`(`id`) ON DELETE SET NULL
);
--> statement-breakpoint
INSERT INTO `__new_territories`(`id`, `name`, `string`, `population`, `max_population`, `empire_id`) SELECT `id`, `name`, `string`, `population`, `max_population`, `empire_id` FROM `territories`;--> statement-breakpoint
DROP TABLE `territories`;--> statement-breakpoint
ALTER TABLE `__new_territories` RENAME TO `territories`;--> statement-breakpoint
PRAGMA foreign_keys=ON;
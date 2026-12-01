PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_empire_members` (
	`empire_id` integer NOT NULL,
	`player_id` text NOT NULL,
	CONSTRAINT `empire_members_pk` PRIMARY KEY(`empire_id`, `player_id`),
	CONSTRAINT `fk_empire_members_empire_id_empires_id_fk` FOREIGN KEY (`empire_id`) REFERENCES `empires`(`id`) ON DELETE CASCADE,
	CONSTRAINT `fk_empire_members_player_id_players_id_fk` FOREIGN KEY (`player_id`) REFERENCES `players`(`id`) ON DELETE CASCADE
);
--> statement-breakpoint
INSERT INTO `__new_empire_members`(`empire_id`, `player_id`) SELECT `empire_id`, `player_id` FROM `empire_members`;--> statement-breakpoint
DROP TABLE `empire_members`;--> statement-breakpoint
ALTER TABLE `__new_empire_members` RENAME TO `empire_members`;--> statement-breakpoint
PRAGMA foreign_keys=ON;
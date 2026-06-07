CREATE TABLE `admin_action_logs` (
	`id` text PRIMARY KEY NOT NULL,
	`admin_id` text NOT NULL,
	`action` text NOT NULL,
	`target_type` text NOT NULL,
	`target_id` text NOT NULL,
	`details` text,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`admin_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `idx_admin_action_logs_admin_id` ON `admin_action_logs` (`admin_id`);--> statement-breakpoint
CREATE INDEX `idx_admin_action_logs_target_type` ON `admin_action_logs` (`target_type`);--> statement-breakpoint
CREATE INDEX `idx_admin_action_logs_created_at` ON `admin_action_logs` (`created_at`);--> statement-breakpoint
CREATE TABLE `admin_broadcasts` (
	`id` text PRIMARY KEY NOT NULL,
	`admin_id` text NOT NULL,
	`title` text NOT NULL,
	`message` text NOT NULL,
	`level` text DEFAULT 'info' NOT NULL,
	`target_country` text,
	`target_region` text,
	`action_label` text,
	`action_url` text,
	`scheduled_at` integer,
	`is_sent` integer DEFAULT false NOT NULL,
	`sent_at` integer,
	`expires_at` integer,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL
);
--> statement-breakpoint
CREATE INDEX `idx_broadcasts_is_sent` ON `admin_broadcasts` (`is_sent`);--> statement-breakpoint
CREATE INDEX `idx_broadcasts_scheduled_at` ON `admin_broadcasts` (`scheduled_at`);--> statement-breakpoint
CREATE INDEX `idx_broadcasts_level` ON `admin_broadcasts` (`level`);--> statement-breakpoint
CREATE INDEX `idx_broadcasts_target_country` ON `admin_broadcasts` (`target_country`);--> statement-breakpoint
CREATE INDEX `idx_broadcasts_target_region` ON `admin_broadcasts` (`target_region`);--> statement-breakpoint
CREATE INDEX `idx_broadcasts_created_at` ON `admin_broadcasts` (`created_at`);--> statement-breakpoint
CREATE TABLE `app_settings` (
	`id` text PRIMARY KEY DEFAULT 'app_settings' NOT NULL,
	`is_premium_free` integer DEFAULT true NOT NULL,
	`early_adopter_count` integer DEFAULT 0 NOT NULL,
	`max_early_adopters` integer DEFAULT 100 NOT NULL,
	`updated_at` integer DEFAULT (unixepoch()) NOT NULL
);
--> statement-breakpoint
CREATE TABLE `blocks` (
	`id` text PRIMARY KEY NOT NULL,
	`blocker_id` text NOT NULL,
	`blocked_id` text NOT NULL,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`blocker_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`blocked_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `idx_blocks_blocker_blocked` ON `blocks` (`blocker_id`,`blocked_id`);--> statement-breakpoint
CREATE INDEX `idx_blocks_blocker_id` ON `blocks` (`blocker_id`);--> statement-breakpoint
CREATE INDEX `idx_blocks_blocked_id` ON `blocks` (`blocked_id`);--> statement-breakpoint
CREATE TABLE `broadcast_acks` (
	`id` text PRIMARY KEY NOT NULL,
	`broadcast_id` text NOT NULL,
	`user_id` text NOT NULL,
	`acked_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`broadcast_id`) REFERENCES `admin_broadcasts`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `idx_broadcast_acks_broadcast_user` ON `broadcast_acks` (`broadcast_id`,`user_id`);--> statement-breakpoint
CREATE INDEX `idx_broadcast_acks_broadcast_id` ON `broadcast_acks` (`broadcast_id`);--> statement-breakpoint
CREATE INDEX `idx_broadcast_acks_user_id` ON `broadcast_acks` (`user_id`);--> statement-breakpoint
CREATE TABLE `chats` (
	`id` text PRIMARY KEY NOT NULL,
	`user1_id` text NOT NULL,
	`user2_id` text NOT NULL,
	`self_destruct_hours` integer,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	`last_message_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`user1_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`user2_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `idx_chats_user1_user2` ON `chats` (`user1_id`,`user2_id`);--> statement-breakpoint
CREATE INDEX `idx_chats_user1_id` ON `chats` (`user1_id`);--> statement-breakpoint
CREATE INDEX `idx_chats_user2_id` ON `chats` (`user2_id`);--> statement-breakpoint
CREATE INDEX `idx_chats_last_message_at` ON `chats` (`last_message_at`);--> statement-breakpoint
CREATE TABLE `community_posts` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`content` text NOT NULL,
	`category` text NOT NULL,
	`country` text DEFAULT 'UAE' NOT NULL,
	`region_tag` text,
	`upvotes_count` integer DEFAULT 0 NOT NULL,
	`comments_count` integer DEFAULT 0 NOT NULL,
	`is_deleted` integer DEFAULT false NOT NULL,
	`is_pinned` integer DEFAULT false NOT NULL,
	`auto_delete_at` integer NOT NULL,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `idx_community_posts_user_id` ON `community_posts` (`user_id`);--> statement-breakpoint
CREATE INDEX `idx_community_posts_category` ON `community_posts` (`category`);--> statement-breakpoint
CREATE INDEX `idx_community_posts_country` ON `community_posts` (`country`);--> statement-breakpoint
CREATE INDEX `idx_community_posts_is_deleted` ON `community_posts` (`is_deleted`);--> statement-breakpoint
CREATE INDEX `idx_community_posts_created_at` ON `community_posts` (`created_at`);--> statement-breakpoint
CREATE INDEX `idx_community_posts_upvotes` ON `community_posts` (`upvotes_count`);--> statement-breakpoint
CREATE INDEX `idx_community_posts_auto_delete` ON `community_posts` (`auto_delete_at`);--> statement-breakpoint
CREATE TABLE `error_logs` (
	`id` text PRIMARY KEY NOT NULL,
	`error_hash` text NOT NULL,
	`message` text NOT NULL,
	`type` text NOT NULL,
	`stack_trace` text,
	`screen` text,
	`user_id` text,
	`user_agent` text,
	`count` integer DEFAULT 1 NOT NULL,
	`first_seen_at` integer DEFAULT (unixepoch()) NOT NULL,
	`last_seen_at` integer DEFAULT (unixepoch()) NOT NULL,
	`is_resolved` integer DEFAULT false NOT NULL,
	`resolved_by` text,
	`resolved_at` integer,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE UNIQUE INDEX `error_logs_error_hash_unique` ON `error_logs` (`error_hash`);--> statement-breakpoint
CREATE INDEX `idx_error_logs_type` ON `error_logs` (`type`);--> statement-breakpoint
CREATE INDEX `idx_error_logs_is_resolved` ON `error_logs` (`is_resolved`);--> statement-breakpoint
CREATE INDEX `idx_error_logs_last_seen_at` ON `error_logs` (`last_seen_at`);--> statement-breakpoint
CREATE INDEX `idx_error_logs_count` ON `error_logs` (`count`);--> statement-breakpoint
CREATE TABLE `feedback` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`type` text NOT NULL,
	`content` text NOT NULL,
	`region` text NOT NULL,
	`status` text DEFAULT 'new' NOT NULL,
	`is_pinned` integer DEFAULT false NOT NULL,
	`admin_notes` text,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `idx_feedback_type` ON `feedback` (`type`);--> statement-breakpoint
CREATE INDEX `idx_feedback_region` ON `feedback` (`region`);--> statement-breakpoint
CREATE INDEX `idx_feedback_status` ON `feedback` (`status`);--> statement-breakpoint
CREATE INDEX `idx_feedback_created_at` ON `feedback` (`created_at`);--> statement-breakpoint
CREATE TABLE `into_tags` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`tag` text NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `idx_into_tags_user_id_tag` ON `into_tags` (`user_id`,`tag`);--> statement-breakpoint
CREATE INDEX `idx_into_tags_user_id` ON `into_tags` (`user_id`);--> statement-breakpoint
CREATE INDEX `idx_into_tags_tag` ON `into_tags` (`tag`);--> statement-breakpoint
CREATE TABLE `ip_registrations` (
	`id` text PRIMARY KEY NOT NULL,
	`ip_address` text NOT NULL,
	`registered_at` integer DEFAULT (unixepoch()) NOT NULL
);
--> statement-breakpoint
CREATE INDEX `idx_ip_registrations_ip` ON `ip_registrations` (`ip_address`);--> statement-breakpoint
CREATE INDEX `idx_ip_registrations_registered_at` ON `ip_registrations` (`registered_at`);--> statement-breakpoint
CREATE TABLE `messages` (
	`id` text PRIMARY KEY NOT NULL,
	`chat_id` text NOT NULL,
	`sender_id` text NOT NULL,
	`content` text,
	`media_url` text,
	`media_type` text,
	`is_view_once` integer DEFAULT false NOT NULL,
	`view_once_duration` integer,
	`viewed` integer DEFAULT false NOT NULL,
	`viewed_at` integer,
	`reply_to_id` text,
	`is_ghost_deleted` integer DEFAULT false NOT NULL,
	`ghost_deleted_by` text,
	`is_unsent` integer DEFAULT false NOT NULL,
	`delivered` integer DEFAULT false NOT NULL,
	`delivered_at` integer,
	`sent_at` integer DEFAULT (unixepoch()) NOT NULL,
	`auto_delete_at` integer,
	`hard_delete_at` integer,
	FOREIGN KEY (`chat_id`) REFERENCES `chats`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`sender_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `idx_messages_chat_id` ON `messages` (`chat_id`);--> statement-breakpoint
CREATE INDEX `idx_messages_chat_id_sent_at` ON `messages` (`chat_id`,`sent_at`);--> statement-breakpoint
CREATE INDEX `idx_messages_sender_id` ON `messages` (`sender_id`);--> statement-breakpoint
CREATE INDEX `idx_messages_auto_delete_at` ON `messages` (`auto_delete_at`);--> statement-breakpoint
CREATE INDEX `idx_messages_hard_delete_at` ON `messages` (`hard_delete_at`);--> statement-breakpoint
CREATE TABLE `notifications` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`type` text NOT NULL,
	`title` text NOT NULL,
	`body` text NOT NULL,
	`data` text,
	`is_read` integer DEFAULT false NOT NULL,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `idx_notifications_user_id` ON `notifications` (`user_id`);--> statement-breakpoint
CREATE INDEX `idx_notifications_user_unread` ON `notifications` (`user_id`,`is_read`);--> statement-breakpoint
CREATE INDEX `idx_notifications_is_read` ON `notifications` (`is_read`);--> statement-breakpoint
CREATE INDEX `idx_notifications_created_at` ON `notifications` (`created_at`);--> statement-breakpoint
CREATE INDEX `idx_notifications_type` ON `notifications` (`type`);--> statement-breakpoint
CREATE TABLE `post_comments` (
	`id` text PRIMARY KEY NOT NULL,
	`post_id` text NOT NULL,
	`user_id` text NOT NULL,
	`content` text NOT NULL,
	`is_deleted` integer DEFAULT false NOT NULL,
	`auto_delete_at` integer NOT NULL,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`post_id`) REFERENCES `community_posts`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `idx_post_comments_post_id` ON `post_comments` (`post_id`);--> statement-breakpoint
CREATE INDEX `idx_post_comments_user_id` ON `post_comments` (`user_id`);--> statement-breakpoint
CREATE INDEX `idx_post_comments_created_at` ON `post_comments` (`created_at`);--> statement-breakpoint
CREATE INDEX `idx_post_comments_auto_delete` ON `post_comments` (`auto_delete_at`);--> statement-breakpoint
CREATE TABLE `post_reports` (
	`id` text PRIMARY KEY NOT NULL,
	`post_id` text NOT NULL,
	`reporter_id` text NOT NULL,
	`reason` text NOT NULL,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`post_id`) REFERENCES `community_posts`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`reporter_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `idx_post_reports_post_reporter` ON `post_reports` (`post_id`,`reporter_id`);--> statement-breakpoint
CREATE INDEX `idx_post_reports_post_id` ON `post_reports` (`post_id`);--> statement-breakpoint
CREATE INDEX `idx_post_reports_reporter_id` ON `post_reports` (`reporter_id`);--> statement-breakpoint
CREATE TABLE `post_upvotes` (
	`id` text PRIMARY KEY NOT NULL,
	`post_id` text NOT NULL,
	`user_id` text NOT NULL,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`post_id`) REFERENCES `community_posts`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `idx_post_upvotes_post_user` ON `post_upvotes` (`post_id`,`user_id`);--> statement-breakpoint
CREATE INDEX `idx_post_upvotes_post_id` ON `post_upvotes` (`post_id`);--> statement-breakpoint
CREATE INDEX `idx_post_upvotes_user_id` ON `post_upvotes` (`user_id`);--> statement-breakpoint
CREATE TABLE `profile_photos` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`catbox_url` text NOT NULL,
	`is_locked` integer DEFAULT false NOT NULL,
	`is_face_pic` integer DEFAULT true NOT NULL,
	`upload_order` integer DEFAULT 1 NOT NULL,
	`uploaded_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `idx_profile_photos_user_id` ON `profile_photos` (`user_id`);--> statement-breakpoint
CREATE TABLE `push_subscriptions` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`endpoint` text NOT NULL,
	`p256dh` text NOT NULL,
	`auth` text NOT NULL,
	`device_info` text,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `idx_push_subs_user_endpoint` ON `push_subscriptions` (`user_id`,`endpoint`);--> statement-breakpoint
CREATE INDEX `idx_push_subs_user_id` ON `push_subscriptions` (`user_id`);--> statement-breakpoint
CREATE TABLE `rate_limits` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`action_type` text NOT NULL,
	`action_count` integer DEFAULT 0 NOT NULL,
	`hour_window_start` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `idx_rate_limits_user_action` ON `rate_limits` (`user_id`,`action_type`);--> statement-breakpoint
CREATE INDEX `idx_rate_limits_user_id` ON `rate_limits` (`user_id`);--> statement-breakpoint
CREATE TABLE `reports` (
	`id` text PRIMARY KEY NOT NULL,
	`reporter_id` text NOT NULL,
	`reported_user_id` text NOT NULL,
	`reason` text NOT NULL,
	`description` text,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`reporter_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`reported_user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `idx_reports_reported_user_id` ON `reports` (`reported_user_id`);--> statement-breakpoint
CREATE INDEX `idx_reports_reporter_id` ON `reports` (`reporter_id`);--> statement-breakpoint
CREATE TABLE `saved_profiles` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`saved_user_id` text NOT NULL,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`saved_user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `idx_saved_profiles_user_saved` ON `saved_profiles` (`user_id`,`saved_user_id`);--> statement-breakpoint
CREATE INDEX `idx_saved_profiles_user_id` ON `saved_profiles` (`user_id`);--> statement-breakpoint
CREATE INDEX `idx_saved_profiles_saved_user_id` ON `saved_profiles` (`saved_user_id`);--> statement-breakpoint
CREATE TABLE `support_conversations` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`subject` text NOT NULL,
	`status` text DEFAULT 'open' NOT NULL,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `idx_support_convs_user_id` ON `support_conversations` (`user_id`);--> statement-breakpoint
CREATE INDEX `idx_support_convs_status` ON `support_conversations` (`status`);--> statement-breakpoint
CREATE INDEX `idx_support_convs_updated_at` ON `support_conversations` (`updated_at`);--> statement-breakpoint
CREATE TABLE `support_messages` (
	`id` text PRIMARY KEY NOT NULL,
	`conversation_id` text NOT NULL,
	`sender_id` text NOT NULL,
	`is_from_admin` integer DEFAULT false NOT NULL,
	`content` text NOT NULL,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`conversation_id`) REFERENCES `support_conversations`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`sender_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `idx_support_msgs_conv_id` ON `support_messages` (`conversation_id`);--> statement-breakpoint
CREATE INDEX `idx_support_msgs_created_at` ON `support_messages` (`created_at`);--> statement-breakpoint
CREATE TABLE `user_ratings` (
	`id` text PRIMARY KEY NOT NULL,
	`rater_id` text NOT NULL,
	`rated_user_id` text NOT NULL,
	`stars` integer NOT NULL,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`rater_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`rated_user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `idx_user_ratings_rater_rated` ON `user_ratings` (`rater_id`,`rated_user_id`);--> statement-breakpoint
CREATE INDEX `idx_user_ratings_rater_id` ON `user_ratings` (`rater_id`);--> statement-breakpoint
CREATE INDEX `idx_user_ratings_rated_user_id` ON `user_ratings` (`rated_user_id`);--> statement-breakpoint
CREATE INDEX `idx_user_ratings_stars` ON `user_ratings` (`stars`);--> statement-breakpoint
CREATE TABLE `users` (
	`id` text PRIMARY KEY NOT NULL,
	`nickname` text NOT NULL,
	`password_hash` text NOT NULL,
	`age` integer NOT NULL,
	`country` text DEFAULT 'UAE' NOT NULL,
	`region` text NOT NULL,
	`bio` text DEFAULT '' NOT NULL,
	`height` integer,
	`weight` integer,
	`body_type` text DEFAULT 'Average' NOT NULL,
	`role` text DEFAULT 'Versatile' NOT NULL,
	`role_last_changed` integer,
	`region_last_changed` integer,
	`availability` text DEFAULT 'Not Now' NOT NULL,
	`discretion_mode` integer DEFAULT false NOT NULL,
	`secret_phrase` text,
	`not_today` integer DEFAULT false NOT NULL,
	`not_today_expires` integer,
	`is_premium` integer DEFAULT false NOT NULL,
	`is_premium_free` integer DEFAULT true NOT NULL,
	`is_early_adopter` integer DEFAULT false NOT NULL,
	`is_admin` integer DEFAULT false NOT NULL,
	`is_banned` integer DEFAULT false NOT NULL,
	`banned_reason` text,
	`is_banned_posting` integer DEFAULT false NOT NULL,
	`is_online` integer DEFAULT false NOT NULL,
	`last_seen` integer DEFAULT (unixepoch()) NOT NULL,
	`chats_this_week` integer DEFAULT 0 NOT NULL,
	`chats_week_reset` integer DEFAULT (unixepoch()) NOT NULL,
	`not_today_count` integer DEFAULT 0 NOT NULL,
	`not_today_reset` integer DEFAULT (unixepoch()) NOT NULL,
	`street` text,
	`cucumber_size` integer,
	`show_cucumber` integer DEFAULT false NOT NULL,
	`status_text` text,
	`status_gradient` text,
	`status_expires_at` integer,
	`status_views` integer DEFAULT 0 NOT NULL,
	`rating_avg` real DEFAULT 0 NOT NULL,
	`rating_count` integer DEFAULT 0 NOT NULL,
	`notification_settings` text DEFAULT '{"messages":true,"community":false,"profileViews":false,"profileSaves":false,"quietHoursEnabled":false,"quietHoursStart":"23:00","quietHoursEnd":"07:00","discreetNotifStyle":"default","admin_broadcast":true}' NOT NULL,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch()) NOT NULL,
	`token_invalidated_before` integer
);
--> statement-breakpoint
CREATE UNIQUE INDEX `users_nickname_unique` ON `users` (`nickname`);--> statement-breakpoint
CREATE INDEX `idx_users_nickname` ON `users` (`nickname`);--> statement-breakpoint
CREATE INDEX `idx_users_country` ON `users` (`country`);--> statement-breakpoint
CREATE INDEX `idx_users_region` ON `users` (`region`);--> statement-breakpoint
CREATE INDEX `idx_users_country_region` ON `users` (`country`,`region`);--> statement-breakpoint
CREATE INDEX `idx_users_role` ON `users` (`role`);--> statement-breakpoint
CREATE INDEX `idx_users_availability` ON `users` (`availability`);--> statement-breakpoint
CREATE INDEX `idx_users_is_online` ON `users` (`is_online`);--> statement-breakpoint
CREATE INDEX `idx_users_street` ON `users` (`street`);--> statement-breakpoint
CREATE INDEX `idx_users_not_today` ON `users` (`not_today`);--> statement-breakpoint
CREATE INDEX `idx_users_is_banned` ON `users` (`is_banned`);--> statement-breakpoint
CREATE INDEX `idx_users_is_admin` ON `users` (`is_admin`);--> statement-breakpoint
CREATE INDEX `idx_users_created_at` ON `users` (`created_at`);
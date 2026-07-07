-- WEEKLY REPORT DATABASE DUMP
-- Generated on 2026-07-07T10:07:39.675Z

CREATE DATABASE IF NOT EXISTS `weekly_report_db`;
USE `weekly_report_db`;

SET FOREIGN_KEY_CHECKS = 0;

DROP TABLE IF EXISTS `users`;
CREATE TABLE `users` (
  `id` int NOT NULL AUTO_INCREMENT,
  `username` varchar(255) UNIQUE NOT NULL,
  `password_hash` varchar(255) NOT NULL,
  `role` enum('member','manager') NOT NULL DEFAULT 'member',
  `full_name` varchar(255) NOT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB;

-- Seeding data for `users`
INSERT INTO `users` (`id`, `username`, `password_hash`, `role`, `full_name`, `created_at`) VALUES (1, 'sarah.manager', '$2a$10$wMM7bshDaG6CJm0lJ1E67ucUi2bgWdvUMB77VYREe.qoBgYguLcwy', 'manager', 'Sarah Jenkins', '2026-07-07 14:46:59');
INSERT INTO `users` (`id`, `username`, `password_hash`, `role`, `full_name`, `created_at`) VALUES (2, 'alex.member', '$2a$10$wMM7bshDaG6CJm0lJ1E67ucUi2bgWdvUMB77VYREe.qoBgYguLcwy', 'member', 'Alex Rivera', '2026-07-07 14:46:59');
INSERT INTO `users` (`id`, `username`, `password_hash`, `role`, `full_name`, `created_at`) VALUES (3, 'jamie.member', '$2a$10$wMM7bshDaG6CJm0lJ1E67ucUi2bgWdvUMB77VYREe.qoBgYguLcwy', 'member', 'Jamie Chen', '2026-07-07 14:46:59');
INSERT INTO `users` (`id`, `username`, `password_hash`, `role`, `full_name`, `created_at`) VALUES (4, 'jordan.member', '$2a$10$wMM7bshDaG6CJm0lJ1E67ucUi2bgWdvUMB77VYREe.qoBgYguLcwy', 'member', 'Jordan Smith', '2026-07-07 14:46:59');

DROP TABLE IF EXISTS `projects`;
CREATE TABLE `projects` (
  `id` int NOT NULL AUTO_INCREMENT,
  `name` varchar(255) UNIQUE NOT NULL,
  `description` text,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB;

-- Seeding data for `projects`
INSERT INTO `projects` (`id`, `name`, `description`, `created_at`) VALUES (1, 'Client A', 'Client portal and e-commerce integrations.', '2026-07-07 14:46:59');
INSERT INTO `projects` (`id`, `name`, `description`, `created_at`) VALUES (2, 'Internal Tooling', 'Developer environment scripts and CI/CD pipelines.', '2026-07-07 14:46:59');
INSERT INTO `projects` (`id`, `name`, `description`, `created_at`) VALUES (3, 'R&D', 'Experimental natural language processing and widgets.', '2026-07-07 14:46:59');
INSERT INTO `projects` (`id`, `name`, `description`, `created_at`) VALUES (4, 'Marketing', 'Public newsletters and quarterly landing page redesigns.', '2026-07-07 14:46:59');

DROP TABLE IF EXISTS `reports`;
CREATE TABLE `reports` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `project_id` int NOT NULL,
  `week_start` date NOT NULL,
  `week_end` date NOT NULL,
  `tasks_completed` text NOT NULL,
  `tasks_planned` text NOT NULL,
  `blockers` text,
  `hours_worked` decimal(5,2) DEFAULT NULL,
  `notes` text,
  `status` enum('draft','submitted','late') NOT NULL DEFAULT 'submitted',
  `submitted_at` datetime DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `user_id` (`user_id`),
  KEY `project_id` (`project_id`),
  CONSTRAINT `reports_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  CONSTRAINT `reports_ibfk_2` FOREIGN KEY (`project_id`) REFERENCES `projects` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB;

-- Seeding data for `reports`
INSERT INTO `reports` (`id`, `user_id`, `project_id`, `week_start`, `week_end`, `tasks_completed`, `tasks_planned`, `blockers`, `hours_worked`, `notes`, `status`, `submitted_at`, `created_at`) VALUES (1, 2, 1, '2026-06-01', '2026-06-07', '["Set up initial routing module","Designed dashboard card layout with Tailwind UI","Configured server environment ports"]', '["Integrate Stripe SDK checkout flow","Audit authentication cookies"]', 'None', '20.00', 'Setup completed cleanly.', 'submitted', '2026-06-05 16:00:00', '2026-07-07 14:46:59');
INSERT INTO `reports` (`id`, `user_id`, `project_id`, `week_start`, `week_end`, `tasks_completed`, `tasks_planned`, `blockers`, `hours_worked`, `notes`, `status`, `submitted_at`, `created_at`) VALUES (2, 3, 2, '2026-06-01', '2026-06-07', '["Configured docker-compose for database container","Written local build cache configurations"]', '["Upgrade webpack loaders to Vite structure"]', 'Docker networks are slow on Windows WSL. Working on a patch.', '18.50', '', 'submitted', '2026-06-05 15:30:00', '2026-07-07 14:46:59');
INSERT INTO `reports` (`id`, `user_id`, `project_id`, `week_start`, `week_end`, `tasks_completed`, `tasks_planned`, `blockers`, `hours_worked`, `notes`, `status`, `submitted_at`, `created_at`) VALUES (3, 4, 4, '2026-06-01', '2026-06-07', '["Compiled feedback from Q2 survey","Drafted content outline for July newsletter"]', '["Hire visual asset freelancer","Develop newsletter layout template"]', 'None', '15.00', 'Marketing assets are stored in Drive.', 'submitted', '2026-06-05 17:15:00', '2026-07-07 14:46:59');
INSERT INTO `reports` (`id`, `user_id`, `project_id`, `week_start`, `week_end`, `tasks_completed`, `tasks_planned`, `blockers`, `hours_worked`, `notes`, `status`, `submitted_at`, `created_at`) VALUES (4, 2, 1, '2026-06-08', '2026-06-14', '["Integrated payment details UI","Added Stripe webhook event listeners for checkout success"]', '["Configure user details session storage","Write payment API validation unit tests"]', 'None', '25.00', 'Webhook integrations require sandbox environment validation.', 'submitted', '2026-06-12 16:30:00', '2026-07-07 14:46:59');
INSERT INTO `reports` (`id`, `user_id`, `project_id`, `week_start`, `week_end`, `tasks_completed`, `tasks_planned`, `blockers`, `hours_worked`, `notes`, `status`, `submitted_at`, `created_at`) VALUES (5, 3, 1, '2026-06-08', '2026-06-14', '["Designed product grids and category filter lists","Polished accessibility tab actions on checkout input fields"]', '["Build sorting logic for categories list"]', 'None', '22.00', '', 'submitted', '2026-06-12 14:00:00', '2026-07-07 14:46:59');
INSERT INTO `reports` (`id`, `user_id`, `project_id`, `week_start`, `week_end`, `tasks_completed`, `tasks_planned`, `blockers`, `hours_worked`, `notes`, `status`, `submitted_at`, `created_at`) VALUES (6, 4, 4, '2026-06-08', '2026-06-14', '["Designed email template blocks","Configured email delivery account credentials"]', '["Publish first newsletter campaign blast"]', 'Waiting on final asset approvals from creative lead', '12.00', 'Slow reviews from client.', 'submitted', '2026-06-12 18:00:00', '2026-07-07 14:46:59');
INSERT INTO `reports` (`id`, `user_id`, `project_id`, `week_start`, `week_end`, `tasks_completed`, `tasks_planned`, `blockers`, `hours_worked`, `notes`, `status`, `submitted_at`, `created_at`) VALUES (7, 2, 3, '2026-06-15', '2026-06-21', '["Investigated open-source vector databases (Chroma vs SQLite-vec)","Benchmarked query processing delay times"]', '["Integrate local transformer models in backend node server"]', 'None', '15.50', 'Results show SQLite-vec is lightweight enough for local usage.', 'submitted', '2026-06-19 16:15:00', '2026-07-07 14:46:59');
INSERT INTO `reports` (`id`, `user_id`, `project_id`, `week_start`, `week_end`, `tasks_completed`, `tasks_planned`, `blockers`, `hours_worked`, `notes`, `status`, `submitted_at`, `created_at`) VALUES (8, 3, 2, '2026-06-15', '2026-06-21', '["Restructured configuration load scripts","Upgraded lint validation tools (ESLint v9)"]', '["Write pre-commit git hooks","Establish Docker staging image files"]', 'Linter conflicts on legacy node modules are breaking local build script.', '20.00', 'Will resolve next week.', 'submitted', '2026-06-19 17:00:00', '2026-07-07 14:46:59');
INSERT INTO `reports` (`id`, `user_id`, `project_id`, `week_start`, `week_end`, `tasks_completed`, `tasks_planned`, `blockers`, `hours_worked`, `notes`, `status`, `submitted_at`, `created_at`) VALUES (9, 4, 4, '2026-06-15', '2026-06-21', '["Figma visual design asset templates for newsletter completed","Blasted first newsletter campaign success"]', '["Analyze newsletter delivery open rates and click rates"]', 'None', '25.00', 'Newsletter achieved a 42% open rate!', 'submitted', '2026-06-19 15:45:00', '2026-07-07 14:46:59');
INSERT INTO `reports` (`id`, `user_id`, `project_id`, `week_start`, `week_end`, `tasks_completed`, `tasks_planned`, `blockers`, `hours_worked`, `notes`, `status`, `submitted_at`, `created_at`) VALUES (10, 2, 1, '2026-06-22', '2026-06-28', '["Integrated third-party payment gateway API","Optimized SQL queries in checkout endpoint","Fixed UI bug in mobile cart drawer"]', '["Deploy staging build for client feedback","Run security audit on checkout microservice"]', 'None', '25.50', 'API integration is fully completed. Ready for production.', 'submitted', '2026-06-26 16:30:00', '2026-07-07 14:46:59');
INSERT INTO `reports` (`id`, `user_id`, `project_id`, `week_start`, `week_end`, `tasks_completed`, `tasks_planned`, `blockers`, `hours_worked`, `notes`, `status`, `submitted_at`, `created_at`) VALUES (11, 2, 3, '2026-06-22', '2026-06-28', '["Tested performance benchmarks of SQLite vs ChromaDB for small models"]', '["Build a prototype of local RAG chat widget in mock environment"]', 'Struggled slightly with node version mismatch on the prototype library, but resolved.', '15.00', '', 'submitted', '2026-06-26 16:45:00', '2026-07-07 14:46:59');
INSERT INTO `reports` (`id`, `user_id`, `project_id`, `week_start`, `week_end`, `tasks_completed`, `tasks_planned`, `blockers`, `hours_worked`, `notes`, `status`, `submitted_at`, `created_at`) VALUES (12, 3, 1, '2026-06-22', '2026-06-28', '["Designed database schema migration script","Built landing page header and responsive navbar with MUI","Refined accessibility (ARIA tags) on search dialog"]', '["Complete dashboard reports filtering component","Create custom SVG line chart component"]', 'None', '30.00', 'Collaborated closely with Alex.', 'submitted', '2026-06-26 15:00:00', '2026-07-07 14:46:59');
INSERT INTO `reports` (`id`, `user_id`, `project_id`, `week_start`, `week_end`, `tasks_completed`, `tasks_planned`, `blockers`, `hours_worked`, `notes`, `status`, `submitted_at`, `created_at`) VALUES (13, 4, 4, '2026-06-22', '2026-06-28', '["Drafted layout copy for Q3 client email newsletters","Designed campaign assets in Figma","Organized client survey data"]', '["Finalize and blast the email campaign","Publish Q3 roadmap blog post"]', 'None', '20.00', 'Forgot to submit on Friday!', 'late', '2026-06-29 10:15:00', '2026-07-07 14:46:59');
INSERT INTO `reports` (`id`, `user_id`, `project_id`, `week_start`, `week_end`, `tasks_completed`, `tasks_planned`, `blockers`, `hours_worked`, `notes`, `status`, `submitted_at`, `created_at`) VALUES (14, 2, 1, '2026-06-29', '2026-07-05', '["Deployed staging build to AWS ECS","Set up CloudWatch monitoring alerts","Configured automated SSL certificate renewal"]', '["Begin load testing checkout pipeline","Integrate final localized translation strings"]', 'None', '32.00', 'Staging environment is up.', 'submitted', '2026-07-03 17:00:00', '2026-07-07 14:46:59');
INSERT INTO `reports` (`id`, `user_id`, `project_id`, `week_start`, `week_end`, `tasks_completed`, `tasks_planned`, `blockers`, `hours_worked`, `notes`, `status`, `submitted_at`, `created_at`) VALUES (15, 3, 2, '2026-06-29', '2026-07-05', '["Upgraded build system configuration to Vite 5","Restructured node scripts into ESM module standards"]', '["Write documentation for setting up the local dev environment","Troubleshoot webpack legacy loaders in support components"]', 'Webpack build scripts are failing on legacy packages because of ESM upgrade. Need assistance from Jordan.', '20.00', '', 'submitted', '2026-07-03 16:30:00', '2026-07-07 14:46:59');
INSERT INTO `reports` (`id`, `user_id`, `project_id`, `week_start`, `week_end`, `tasks_completed`, `tasks_planned`, `blockers`, `hours_worked`, `notes`, `status`, `submitted_at`, `created_at`) VALUES (16, 4, 2, '2026-06-29', '2026-07-05', '["Audited legacy dependencies for deprecated dev packages"]', '["Help Jamie resolve the legacy webpack loaders issue","Clean up outdated docker-compose configs"]', 'Struggling to debug the legacy loaders without visual container access', '10.00', 'Still refining tasks.', 'draft', NULL, '2026-07-07 14:46:59');

DROP TABLE IF EXISTS `project_assignments`;
CREATE TABLE `project_assignments` (
  `user_id` int NOT NULL,
  `project_id` int NOT NULL,
  `assigned_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`user_id`,`project_id`),
  KEY `project_id` (`project_id`),
  CONSTRAINT `project_assignments_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  CONSTRAINT `project_assignments_ibfk_2` FOREIGN KEY (`project_id`) REFERENCES `projects` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB;

-- Seeding data for `project_assignments`
INSERT INTO `project_assignments` (`user_id`, `project_id`, `assigned_at`) VALUES (2, 1, '2026-07-07 14:46:59');
INSERT INTO `project_assignments` (`user_id`, `project_id`, `assigned_at`) VALUES (2, 3, '2026-07-07 14:46:59');
INSERT INTO `project_assignments` (`user_id`, `project_id`, `assigned_at`) VALUES (3, 1, '2026-07-07 14:46:59');
INSERT INTO `project_assignments` (`user_id`, `project_id`, `assigned_at`) VALUES (3, 2, '2026-07-07 14:46:59');
INSERT INTO `project_assignments` (`user_id`, `project_id`, `assigned_at`) VALUES (4, 2, '2026-07-07 14:46:59');
INSERT INTO `project_assignments` (`user_id`, `project_id`, `assigned_at`) VALUES (4, 4, '2026-07-07 14:46:59');

SET FOREIGN_KEY_CHECKS = 1;

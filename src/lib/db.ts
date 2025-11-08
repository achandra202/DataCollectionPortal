// src/lib/db.ts
import mysql from 'mysql2/promise';

// Configure your database connection
const dbConfig = {
  host: process.env.DB_HOST || 'localhost', // Your MySQL host
  user: process.env.DB_USER || 'csir', // Your MySQL username
  password: process.env.DB_PASSWORD || 'admin123', // Your MySQL password
  database: process.env.DB_NAME || 'csir_portal', // Your database name
};

// Create a connection pool for better performance
const pool = mysql.createPool(dbConfig);

// Export the connection pool
export default pool;

/*
====================================================================================================
DATABASE SCHEMA - DATA DEFINITION LANGUAGE (DDL)
====================================================================================================

Copy and run the SQL statements below in your MySQL client (e.g., MySQL Workbench, DBeaver, CLI)
to set up the database and tables required for this application.

Make sure your MySQL server is running before executing these commands.
The script will:
1. Create the database (named 'admin123' by default, or as per your DB_NAME env var) if it doesn't exist.
2. Switch to using that database.
3. Create the 'users', 'forms', 'form_fields', 'form_submissions', 'form_submission_data', and 'form_shares' tables.

*/

/*
-- -----------------------------------------------------
-- Step 1: Create Database (if it doesn't exist)
-- Replace 'admin123' with your desired database name if it's different from the default/env var.
-- -----------------------------------------------------
CREATE DATABASE IF NOT EXISTS `admin123` DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- -----------------------------------------------------
-- Step 2: Use the Database
-- -----------------------------------------------------
USE `admin123`;

-- -----------------------------------------------------
-- Table `users`
-- Stores user information.
-- -----------------------------------------------------
CREATE TABLE IF NOT EXISTS `users` (
  `user_id` VARCHAR(255) PRIMARY KEY,
  `user_name` VARCHAR(255) NOT NULL,         -- "Name" from registration, made NOT NULL
  `email` VARCHAR(255) NOT NULL UNIQUE,
  `password_hash` VARCHAR(255) NOT NULL,   -- Store hashed passwords
  `role` ENUM('admin', 'user') DEFAULT 'user',
  `lab_name` VARCHAR(255) NOT NULL,          -- Made NOT NULL as per requirement
  `designation` VARCHAR(255) NOT NULL,       -- Made NOT NULL as per requirement
  `mobile_no` VARCHAR(20) NOT NULL UNIQUE,   -- Made NOT NULL and UNIQUE
  `registration_status` ENUM('pending', 'approved', 'rejected') DEFAULT 'pending',
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -----------------------------------------------------
-- Table `forms`
-- Stores the main form definitions.
-- -----------------------------------------------------
CREATE TABLE IF NOT EXISTS `forms` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `title` VARCHAR(255) NOT NULL,
  `description` TEXT,
  `created_by_user_id` VARCHAR(255),
  `is_archived` BOOLEAN DEFAULT FALSE,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (`created_by_user_id`) REFERENCES `users`(`user_id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -----------------------------------------------------
-- Table `form_fields`
-- Stores the individual fields for each form.
-- -----------------------------------------------------
CREATE TABLE IF NOT EXISTS `form_fields` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `form_id` INT NOT NULL,
  `client_field_id` VARCHAR(255) NOT NULL, -- Stores the original string ID from FormField.id from the client
  `label` VARCHAR(255) NOT NULL,
  `type` VARCHAR(50) NOT NULL,
  `placeholder` TEXT,
  `options` JSON, -- For dropdown, radio, checkbox options. Store as a JSON array of objects: [{"id": "opt1", "label": "Option 1", "value": "option_1"}, ...]
  `required` BOOLEAN DEFAULT FALSE,
  `order_index` INT DEFAULT 0, -- To maintain the order of fields as defined in the UI
  FOREIGN KEY (`form_id`) REFERENCES `forms`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -----------------------------------------------------
-- Table `form_submissions`
-- Stores each instance of a form being submitted.
-- -----------------------------------------------------
CREATE TABLE IF NOT EXISTS `form_submissions` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `form_id` INT NOT NULL,
  `submitted_by_user_id` VARCHAR(255), -- ID of the user who submitted the form, if logged in
  `submitted_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (`form_id`) REFERENCES `forms`(`id`) ON DELETE CASCADE,
  FOREIGN KEY (`submitted_by_user_id`) REFERENCES `users`(`user_id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -----------------------------------------------------
-- Table `form_submission_data`
-- Stores the actual data submitted for each field in a form submission.
-- -----------------------------------------------------
CREATE TABLE IF NOT EXISTS `form_submission_data` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `submission_id` INT NOT NULL,
  `field_client_id` VARCHAR(255) NOT NULL, -- Matches `client_field_id` from `form_fields` table for the specific form field
  `value` TEXT, -- The value submitted for the field. Stored as text, conversion might be needed on retrieval for specific types.
  FOREIGN KEY (`submission_id`) REFERENCES `form_submissions`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -----------------------------------------------------
-- Table `form_shares`
-- Manages which users have access to which forms and their permissions.
-- -----------------------------------------------------
CREATE TABLE IF NOT EXISTS `form_shares` (
  `share_id` INT AUTO_INCREMENT PRIMARY KEY,
  `form_id` INT NOT NULL,
  `user_id` VARCHAR(255) NOT NULL,
  `permission` VARCHAR(50) NOT NULL, -- e.g., 'submit', 'view_responses', 'edit_responses'
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (`form_id`) REFERENCES `forms`(`id`) ON DELETE CASCADE,
  FOREIGN KEY (`user_id`) REFERENCES `users`(`user_id`) ON DELETE CASCADE,
  UNIQUE KEY `unique_form_user_permission` (`form_id`, `user_id`, `permission`) -- Prevents duplicate share entries for the same permission
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- -----------------------------------------------------
-- Optional: Add Sample Data (for testing with mock users, ensure user_id matches mock data)
-- Update these if your mock user IDs change.
-- -----------------------------------------------------
-- INSERT IGNORE INTO `users` (`user_id`, `user_name`, `email`, `password_hash`, `role`, `lab_name`, `designation`, `mobile_no`, `registration_status`) VALUES
-- ('admin-user-123', 'Admin User', 'admin@formforge.com', '$2a$10$yourbcryptgeneratedhash', 'admin', 'Central Admin Lab', 'Chief Administrator', '1234567890', 'approved'),
-- ('regular-user-456', 'Regular User', 'user@formforge.com', '$2a$10$anotherbcryptgeneratedhash', 'user', 'Research Lab Alpha', 'Senior Scientist', '0987654321', 'approved');

-- -----------------------------------------------------
-- Optional: Add Indexes for Performance
-- -----------------------------------------------------
-- CREATE INDEX `idx_users_email` ON `users`(`email`);
-- CREATE INDEX `idx_users_mobile_no` ON `users`(`mobile_no`);
-- CREATE INDEX `idx_users_registration_status` ON `users`(`registration_status`);
-- CREATE INDEX `idx_forms_is_archived` ON `forms`(`is_archived`);
-- CREATE INDEX `idx_form_fields_form_id` ON `form_fields`(`form_id`);
-- CREATE INDEX `idx_form_submissions_form_id` ON `form_submissions`(`form_id`);
-- CREATE INDEX `idx_form_submission_data_submission_id` ON `form_submission_data`(`submission_id`);
-- CREATE INDEX `idx_form_submission_data_field_client_id` ON `form_submission_data`(`field_client_id`);
-- CREATE INDEX `idx_form_shares_form_id` ON `form_shares` (`form_id`);
-- CREATE INDEX `idx_form_shares_user_id` ON `form_shares` (`user_id`);

-- -----------------------------------------------------
-- End of DDL Script
-- -----------------------------------------------------
*/

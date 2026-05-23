-- Initial database setup for Omnichannel Messaging System
-- This file is executed when MySQL container starts for the first time

-- Create the database if it doesn't exist
CREATE DATABASE IF NOT EXISTS omnichannel CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- Grant privileges
GRANT ALL PRIVILEGES ON omnichannel.* TO 'omnichannel'@'%';
FLUSH PRIVILEGES;

-- Use the database
USE omnichannel;

-- Log successful initialization
SELECT 'Database initialized successfully' AS status;

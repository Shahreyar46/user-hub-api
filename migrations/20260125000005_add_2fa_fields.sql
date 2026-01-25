-- Migration: Add 2FA fields to users table
-- Created: 2026-01-25T16:25:02.000Z

-- Add Two-Factor Authentication fields to users table
ALTER TABLE users ADD COLUMN two_factor_secret TEXT;
ALTER TABLE users ADD COLUMN two_factor_enabled BOOLEAN DEFAULT 0;
ALTER TABLE users ADD COLUMN two_factor_backup_codes TEXT;

-- Create index for 2FA enabled users
CREATE INDEX IF NOT EXISTS idx_users_two_factor_enabled ON users(two_factor_enabled);
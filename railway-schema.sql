-- PostgreSQL schema for Railway
-- Run this SQL in Railway's database console or pgAdmin

CREATE TABLE IF NOT EXISTS waitlist (
  id SERIAL PRIMARY KEY,
  email VARCHAR(255) UNIQUE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  ip_address VARCHAR(45),
  user_agent TEXT
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_waitlist_email ON waitlist(email);
CREATE INDEX IF NOT EXISTS idx_waitlist_created_at ON waitlist(created_at);

-- Add some constraints
ALTER TABLE waitlist 
  ADD CONSTRAINT check_email_format 
  CHECK (email ~* '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$');

-- Optional: Add a comment to the table
COMMENT ON TABLE waitlist IS 'Email waitlist for Moonstarmail application';
COMMENT ON COLUMN waitlist.email IS 'User email address (unique)';
COMMENT ON COLUMN waitlist.created_at IS 'Timestamp when user signed up';
COMMENT ON COLUMN waitlist.ip_address IS 'IP address of the signup request';
COMMENT ON COLUMN waitlist.user_agent IS 'Browser user agent string';
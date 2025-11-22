-- Add custom_images column to players table
-- This will store an array of image URLs from Vercel Blob Storage

ALTER TABLE players 
ADD COLUMN IF NOT EXISTS custom_images text[] DEFAULT '{}';

-- Add index for better query performance
CREATE INDEX IF NOT EXISTS idx_players_custom_images ON players USING GIN(custom_images);


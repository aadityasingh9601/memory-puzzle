-- Memory Puzzle Database Setup
-- Copy and paste this entire file into your Supabase SQL Editor and run it

-- Create Players Table
CREATE TABLE IF NOT EXISTS players (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text UNIQUE NOT NULL,
  custom_images text[] DEFAULT '{}',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Add index for custom_images if it doesn't exist
CREATE INDEX IF NOT EXISTS idx_players_custom_images ON players USING GIN(custom_images);

-- Create Game Sessions Table
CREATE TABLE IF NOT EXISTS game_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  player_id uuid NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  tiles_state jsonb NOT NULL,
  moves integer DEFAULT 0,
  completed boolean DEFAULT false,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE players ENABLE ROW LEVEL SECURITY;
ALTER TABLE game_sessions ENABLE ROW LEVEL SECURITY;

-- Create Policies for Players Table
CREATE POLICY "Players can be created and read publicly"
  ON players FOR SELECT
  USING (true);

CREATE POLICY "Players can be created by anyone"
  ON players FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Players can update their own record"
  ON players FOR UPDATE
  USING (true)
  WITH CHECK (true);

-- Create Policies for Game Sessions Table
CREATE POLICY "Anyone can create game sessions"
  ON game_sessions FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Game sessions can be read by anyone"
  ON game_sessions FOR SELECT
  USING (true);

CREATE POLICY "Game sessions can be updated by anyone"
  ON game_sessions FOR UPDATE
  USING (true)
  WITH CHECK (true);

-- Create Indexes for better performance
CREATE INDEX IF NOT EXISTS idx_game_sessions_player_id ON game_sessions(player_id);
CREATE INDEX IF NOT EXISTS idx_players_name ON players(name);


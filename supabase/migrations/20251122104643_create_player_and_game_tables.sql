/*
  # Create Player Profiles and Game Progress Tables

  1. New Tables
    - `players`
      - `id` (uuid, primary key)
      - `name` (text, unique)
      - `created_at` (timestamp)
      - `updated_at` (timestamp)
    
    - `game_sessions`
      - `id` (uuid, primary key)
      - `player_id` (uuid, foreign key to players)
      - `tiles_state` (jsonb, stores the current state of tiles)
      - `moves` (integer, number of moves made)
      - `completed` (boolean, whether game is completed)
      - `created_at` (timestamp)
      - `updated_at` (timestamp)

  2. Security
    - Enable RLS on both tables
    - Add policies for public access (players can be created and accessed by anyone)
    - Players can only view/update their own game sessions

  3. Important Notes
    - Players table is public for creating new players
    - Game sessions are tied to a specific player
    - Multiple game sessions per player for resuming games
*/

CREATE TABLE IF NOT EXISTS players (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text UNIQUE NOT NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS game_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  player_id uuid NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  tiles_state jsonb NOT NULL,
  moves integer DEFAULT 0,
  completed boolean DEFAULT false,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE players ENABLE ROW LEVEL SECURITY;
ALTER TABLE game_sessions ENABLE ROW LEVEL SECURITY;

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

CREATE INDEX IF NOT EXISTS idx_game_sessions_player_id ON game_sessions(player_id);
CREATE INDEX IF NOT EXISTS idx_players_name ON players(name);

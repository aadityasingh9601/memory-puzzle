import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

if (!supabaseUrl || !supabaseAnonKey) {
  console.warn('Supabase environment variables are not set. Please configure NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export type Player = {
  id: string;
  name: string;
  custom_images?: string[] | null;
  created_at: string;
  updated_at: string;
};

export type GameSession = {
  id: string;
  player_id: string;
  tiles_state: Array<{
    id: number;
    image: string;
    isFlipped: boolean;
    isMatched: boolean;
  }>;
  moves: number;
  completed: boolean;
  created_at: string;
  updated_at: string;
};

export async function getOrCreatePlayer(name: string): Promise<Player> {
  if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error('Supabase is not configured. Please set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY environment variables.');
  }

  const { data: existingPlayer, error: selectError } = await supabase
    .from('players')
    .select('*')
    .eq('name', name)
    .maybeSingle();

  if (selectError && selectError.code !== 'PGRST116') {
    // Check if it's a table not found error
    if (selectError.message?.includes('Could not find the table') || selectError.code === '42P01') {
      throw new Error(
        'Database tables not found. Please run the migration SQL in your Supabase dashboard:\n' +
        '1. Go to your Supabase project dashboard\n' +
        '2. Navigate to SQL Editor\n' +
        '3. Copy and run the SQL from: supabase/migrations/20251122104643_create_player_and_game_tables.sql\n' +
        `Error: ${selectError.message}`
      );
    }
    throw new Error(`Failed to check for existing player: ${selectError.message}`);
  }

  if (existingPlayer) {
    return existingPlayer;
  }

  const { data: newPlayer, error } = await supabase
    .from('players')
    .insert([{ name }])
    .select()
    .single();

  if (error) {
    throw new Error(`Failed to create player: ${error.message}`);
  }
  if (!newPlayer) {
    throw new Error('Failed to create player: No data returned');
  }
  return newPlayer;
}

export async function getPlayerGameSessions(playerId: string): Promise<GameSession[]> {
  const { data, error } = await supabase
    .from('game_sessions')
    .select('*')
    .eq('player_id', playerId)
    .order('updated_at', { ascending: false });

  if (error) throw error;
  return data || [];
}

export async function saveGameSession(
  playerId: string,
  tilesState: GameSession['tiles_state'],
  moves: number,
  completed: boolean,
  sessionId?: string
): Promise<GameSession> {
  if (sessionId) {
    const { data, error } = await supabase
      .from('game_sessions')
      .update({
        tiles_state: tilesState,
        moves,
        completed,
        updated_at: new Date().toISOString(),
      })
      .eq('id', sessionId)
      .select()
      .single();

    if (error) throw error;
    return data;
  } else {
    const { data, error } = await supabase
      .from('game_sessions')
      .insert([
        {
          player_id: playerId,
          tiles_state: tilesState,
          moves,
          completed,
        },
      ])
      .select()
      .single();

    if (error) throw error;
    return data;
  }
}

export async function deleteGameSession(sessionId: string): Promise<void> {
  const { error } = await supabase
    .from('game_sessions')
    .delete()
    .eq('id', sessionId);

  if (error) throw error;
}

import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { GameSession } from '@/lib/supabase';
import { Play, Trash2, CheckCircle } from 'lucide-react';

interface SavedGamesProps {
  games: GameSession[];
  onResume: (sessionId: string) => void;
  onDelete: (sessionId: string) => void;
  isLoading: boolean;
}

export function SavedGames({ games, onResume, onDelete, isLoading }: SavedGamesProps) {
  const incompleteSessions = games.filter(g => !g.completed);
  const completedSessions = games.filter(g => g.completed);

  if (games.length === 0) {
    return null;
  }

  return (
    <div className="space-y-6">
      {incompleteSessions.length > 0 && (
        <div>
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-50 mb-3">
            In Progress
          </h3>
          <div className="space-y-2">
            {incompleteSessions.map((game) => (
              <Card key={game.id} className="p-4 bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800">
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <p className="text-sm font-medium text-slate-900 dark:text-slate-50">
                      {game.moves} moves
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-400">
                      Started {new Date(game.created_at).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      onClick={() => onResume(game.id)}
                      disabled={isLoading}
                      className="gap-1"
                    >
                      <Play className="w-4 h-4" />
                      Resume
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => onDelete(game.id)}
                      disabled={isLoading}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}

      {completedSessions.length > 0 && (
        <div>
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-50 mb-3">
            Completed
          </h3>
          <div className="space-y-2">
            {completedSessions.slice(0, 3).map((game) => (
              <Card key={game.id} className="p-4 bg-emerald-50 dark:bg-emerald-900/20 border-emerald-200 dark:border-emerald-800">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <CheckCircle className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    <div>
                      <p className="text-sm font-medium text-slate-900 dark:text-slate-50">
                        Completed in {game.moves} moves
                      </p>
                      <p className="text-xs text-slate-600 dark:text-slate-400">
                        {new Date(game.created_at).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => onDelete(game.id)}
                    disabled={isLoading}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

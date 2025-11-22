import { useState } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Loader2 } from 'lucide-react';

interface PlayerEntryProps {
  onPlayerSelect: (playerName: string) => void;
  isLoading?: boolean;
  error?: string | null;
}

export function PlayerEntry({ onPlayerSelect, isLoading = false, error: externalError }: PlayerEntryProps) {
  const [name, setName] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!name.trim()) {
      setError('Please enter your name');
      return;
    }

    if (name.length < 2) {
      setError('Name must be at least 2 characters');
      return;
    }

    if (name.length > 50) {
      setError('Name must be less than 50 characters');
      return;
    }

    setError('');
    onPlayerSelect(name.trim());
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-950 dark:to-slate-900 flex items-center justify-center p-4">
      <Card className="w-full max-w-md p-8 bg-white dark:bg-slate-800 shadow-lg">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-slate-900 dark:text-slate-50 mb-2">
            Memory Puzzle
          </h1>
          <p className="text-slate-600 dark:text-slate-400">
            Enter your name to get started
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="space-y-2">
            <Label htmlFor="name" className="text-slate-700 dark:text-slate-300">
              Your Name
            </Label>
            <Input
              id="name"
              type="text"
              placeholder="Enter your name"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setError('');
              }}
              onFocus={() => {
                setError('');
              }}
              disabled={isLoading}
              className="text-base"
              autoFocus
            />
            {error && (
              <p className="text-sm text-red-500 dark:text-red-400">{error}</p>
            )}
            {externalError && (
              <div className="text-sm text-red-500 dark:text-red-400 space-y-1">
                {externalError.split('\n').map((line, i) => (
                  <p key={i}>{line}</p>
                ))}
              </div>
            )}
          </div>

          <Button
            type="submit"
            disabled={isLoading}
            size="lg"
            className="w-full"
          >
            {isLoading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
            {isLoading ? 'Loading...' : 'Start Game'}
          </Button>
        </form>

        <p className="text-xs text-slate-500 dark:text-slate-400 text-center mt-6">
          Your progress will be saved automatically
        </p>
      </Card>
    </div>
  );
}

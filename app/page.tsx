'use client';

import { useState, useEffect } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { RotateCcw, Trophy, LogOut, Settings, Image as ImageIcon } from 'lucide-react';
import { PlayerEntry } from '@/components/player-entry';
import { SavedGames } from '@/components/saved-games';
import { ImageUpload } from '@/components/image-upload';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import {
  getOrCreatePlayer,
  getPlayerGameSessions,
  saveGameSession,
  deleteGameSession,
  type GameSession,
  type Player,
} from '@/lib/supabase';

const IMAGES = [
  '🎨', '🎭', '🎪', '🎯', '🎲', '🎸', '🎹', '🎺'
];

interface Tile {
  id: number;
  image: string;
  isFlipped: boolean;
  isMatched: boolean;
}

export default function Home() {
  const [player, setPlayer] = useState<Player | null>(null);
  const [playerLoading, setPlayerLoading] = useState(false);
  const [playerError, setPlayerError] = useState<string | null>(null);
  const [tiles, setTiles] = useState<Tile[]>([]);
  const [flippedIndices, setFlippedIndices] = useState<number[]>([]);
  const [moves, setMoves] = useState(0);
  const [isChecking, setIsChecking] = useState(false);
  const [gameWon, setGameWon] = useState(false);
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null);
  const [savedGames, setSavedGames] = useState<GameSession[]>([]);
  const [showSavedGames, setShowSavedGames] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [autoSaveScheduled, setAutoSaveScheduled] = useState(false);
  const [showImageUpload, setShowImageUpload] = useState(false);
  const [playerImages, setPlayerImages] = useState<string[]>([]);

  useEffect(() => {
    if (player) {
      loadSavedGames();
      // Load player's custom images
      if (player.custom_images && player.custom_images.length > 0) {
        setPlayerImages(player.custom_images);
      } else {
        setPlayerImages([]);
      }
    }
  }, [player]);

  // Initialize game when player images are loaded
  useEffect(() => {
    if (player && !currentSessionId) {
      // Only initialize if there's no active game session
      // Small delay to ensure playerImages state is updated
      const timer = setTimeout(() => {
        initializeGame();
      }, 100);
      return () => clearTimeout(timer);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [player, playerImages]);

  useEffect(() => {
    // Only auto-save if we have a session and game state, and not already saving/scheduled/checking
    if (player && currentSessionId && tiles.length > 0 && !autoSaveScheduled && !isSaving && !isChecking) {
      setAutoSaveScheduled(true);
      const timer = setTimeout(() => {
        performSave();
        setAutoSaveScheduled(false);
      }, 2000);

      return () => {
        clearTimeout(timer);
        setAutoSaveScheduled(false);
      };
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tiles, moves, gameWon, currentSessionId, player]);

  const loadSavedGames = async () => {
    if (!player) return;
    try {
      const games = await getPlayerGameSessions(player.id);
      setSavedGames(games);
    } catch (error) {
      console.error('Failed to load saved games:', error);
    }
  };

  const handlePlayerSelect = async (playerName: string) => {
    setPlayerLoading(true);
    setPlayerError(null);
    try {
      const selectedPlayer = await getOrCreatePlayer(playerName);
      setPlayer(selectedPlayer);
      // Load player's custom images
      if (selectedPlayer.custom_images && selectedPlayer.custom_images.length > 0) {
        setPlayerImages(selectedPlayer.custom_images);
      } else {
        setPlayerImages([]);
      }
    } catch (error: any) {
      console.error('Failed to create/get player:', error);
      const errorMessage = error?.message || 'Failed to start game. Please check your Supabase configuration.';
      setPlayerError(errorMessage);
    } finally {
      setPlayerLoading(false);
    }
  };

  const handleImagesUpdate = async (newImages: string[]) => {
    setPlayerImages(newImages);
    // Reload player data to get updated custom_images
    if (player) {
      try {
        const updatedPlayer = await getOrCreatePlayer(player.name);
        setPlayer(updatedPlayer);
        
        // Update playerImages state with the latest from database
        if (updatedPlayer.custom_images && updatedPlayer.custom_images.length > 0) {
          setPlayerImages(updatedPlayer.custom_images);
        }
        
        // If there's an active game, update tiles to use custom images
        if (currentSessionId && tiles.length > 0) {
          // Use the updated images from the database
          const imagesToUse = updatedPlayer.custom_images || newImages;
          if (imagesToUse && imagesToUse.length >= 8) {
            updateTilesWithCustomImages(imagesToUse);
          }
        } else if (!currentSessionId) {
          // Reinitialize game with new images if game hasn't started
          // Small delay to ensure state is updated
          setTimeout(() => {
            initializeGame();
          }, 200);
        }
      } catch (error) {
        console.error('Failed to reload player data:', error);
      }
    }
  };

  // Function to update existing tiles with custom images while preserving game state
  const updateTilesWithCustomImages = (customImages: string[]) => {
    if (customImages.length < 8 || tiles.length === 0) {
      // Not enough custom images or no tiles, keep current state
      return;
    }

    // Get unique images currently in use (both emojis and URLs)
    const currentImageSet = new Set(tiles.map(t => t.image));
    const isUsingEmojis = Array.from(currentImageSet).some(img => !img.startsWith('http'));
    
    if (!isUsingEmojis) {
      // Already using custom images, no need to update
      return;
    }

    // Create a mapping from old images to new custom images
    const selectedCustomImages = customImages.slice(0, 8);
    const oldImages = Array.from(currentImageSet).filter(img => !img.startsWith('http'));
    
    // Create mapping: old emoji -> new custom image
    const imageMapping = new Map<string, string>();
    oldImages.forEach((oldImg, index) => {
      if (index < selectedCustomImages.length) {
        imageMapping.set(oldImg, selectedCustomImages[index]);
      }
    });

    // Update tiles with custom images while preserving state
    const updatedTiles = tiles.map(tile => {
      const newImage = imageMapping.get(tile.image) || tile.image;
      return {
        ...tile,
        image: newImage,
      };
    });

    setTiles(updatedTiles);
    
    // Save the updated state asynchronously (don't await to avoid blocking)
    if (currentSessionId && player) {
      setTimeout(() => {
        performSave();
      }, 500);
    }
  };

  const performSave = async () => {
    if (!player || !currentSessionId || isSaving || isChecking) return;

    setIsSaving(true);
    try {
      // Ensure matched tiles have isFlipped set to true before saving
      const tilesToSave = tiles.map(tile => ({
        ...tile,
        // Matched tiles must always be flipped
        isFlipped: tile.isMatched ? true : tile.isFlipped,
      }));
      
      await saveGameSession(
        player.id,
        tilesToSave,
        moves,
        gameWon,
        currentSessionId
      );
      // Refresh saved games list after successful save
      await loadSavedGames();
    } catch (error) {
      console.error('Failed to save game:', error);
    } finally {
      setIsSaving(false);
    }
  };

  const initializeGame = () => {
    // Use custom images if available (need at least 8 for 8 pairs), otherwise use default emojis
    let imagesToUse: string[];
    
    // Get the most up-to-date custom images
    const currentPlayerImages = player?.custom_images || playerImages;
    console.log('Initializing game with custom images:', currentPlayerImages?.length || 0);
    
    if (currentPlayerImages && Array.isArray(currentPlayerImages) && currentPlayerImages.length >= 2) {
      // Use custom images - take first 2 and duplicate them
      const selectedImages = currentPlayerImages.slice(0, 8);
      imagesToUse = [...selectedImages, ...selectedImages];
      console.log('Using custom images for game');
    } else {
      // Use default emoji images
      imagesToUse = [...IMAGES, ...IMAGES];
      console.log('Using default emoji images');
    }

    const shuffled = imagesToUse
      .map((image, index) => ({
        id: index,
        image,
        isFlipped: false,
        isMatched: false,
      }))
      .sort(() => Math.random() - 0.5);

    setTiles(shuffled);
    setFlippedIndices([]);
    setMoves(0);
    setGameWon(false);
    setCurrentSessionId(null);
    setShowSavedGames(false);
  };

  const handleTileClick = async (index: number) => {
    if (
      isChecking ||
      tiles[index].isFlipped ||
      tiles[index].isMatched ||
      flippedIndices.length >= 2
    ) {
      return;
    }

    if (!currentSessionId && player) {
      try {
        const session = await saveGameSession(player.id, tiles, 0, false);
        setCurrentSessionId(session.id);
        // Refresh saved games list to show the new session
        await loadSavedGames();
      } catch (error) {
        console.error('Failed to create new session:', error);
        return;
      }
    }

    const newTiles = [...tiles];
    newTiles[index].isFlipped = true;
    setTiles(newTiles);

    const newFlippedIndices = [...flippedIndices, index];
    setFlippedIndices(newFlippedIndices);

    if (newFlippedIndices.length === 2) {
      const newMoves = moves + 1;
      setMoves(newMoves);
      checkForMatch(newFlippedIndices, newMoves);
    }
  };

  const checkForMatch = (indices: number[], currentMoves: number) => {
    setIsChecking(true);
    const [first, second] = indices;

    if (tiles[first].image === tiles[second].image) {
      setTimeout(() => {
        const newTiles = [...tiles];
        newTiles[first].isMatched = true;
        newTiles[first].isFlipped = true; // Ensure matched tiles stay flipped
        newTiles[second].isMatched = true;
        newTiles[second].isFlipped = true; // Ensure matched tiles stay flipped
        setTiles(newTiles);
        setFlippedIndices([]);
        setIsChecking(false);

        if (newTiles.every(tile => tile.isMatched)) {
          setGameWon(true);
          // Save immediately when game is won
          if (currentSessionId && player) {
            setTimeout(() => {
              saveGameSession(player.id, newTiles, currentMoves, true, currentSessionId)
                .then(() => loadSavedGames())
                .catch(error => console.error('Failed to save completed game:', error));
            }, 100);
          }
        }
      }, 600);
    } else {
      setTimeout(() => {
        const newTiles = [...tiles];
        newTiles[first].isFlipped = false;
        newTiles[second].isFlipped = false;
        setTiles(newTiles);
        setFlippedIndices([]);
        setIsChecking(false);
      }, 1000);
    }
  };

  if (!player) {
    return <PlayerEntry onPlayerSelect={handlePlayerSelect} isLoading={playerLoading} error={playerError} />;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-950 dark:to-slate-900">
      <div className="container mx-auto px-4 py-8 max-w-4xl">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-5xl font-bold text-slate-900 dark:text-slate-50 mb-1">
              Memory Puzzle
            </h1>
            <p className="text-slate-600 dark:text-slate-400 text-sm">
              Welcome, <span className="font-semibold">{player.name}</span>
            </p>
          </div>
          <div className="flex gap-2">
            <Dialog open={showImageUpload} onOpenChange={setShowImageUpload}>
              <DialogTrigger asChild>
                <Button
                  variant="outline"
                  size="sm"
                  className="gap-2"
                >
                  <ImageIcon className="w-4 h-4" />
                  Custom Images
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>Upload Custom Images</DialogTitle>
                </DialogHeader>
                <ImageUpload
                  playerId={player.id}
                  currentImages={playerImages}
                  onImagesUpdate={handleImagesUpdate}
                />
              </DialogContent>
            </Dialog>
            <Button
              onClick={() => setPlayer(null)}
              variant="outline"
              size="sm"
              className="gap-2"
            >
              <LogOut className="w-4 h-4" />
              Logout
            </Button>
          </div>
        </div>

        <div className="flex justify-between items-center mb-6 gap-4">
          <Card className="px-6 py-3 bg-white dark:bg-slate-800 shadow-sm">
            <div className="text-sm text-slate-600 dark:text-slate-400">Moves</div>
            <div className="text-2xl font-bold text-slate-900 dark:text-slate-50">{moves}</div>
          </Card>

          <div className="flex gap-2">
            {savedGames.length > 0 && (
              <Button
                onClick={() => setShowSavedGames(!showSavedGames)}
                variant="outline"
                size="lg"
              >
                {showSavedGames ? 'Hide' : 'Saved Games'} ({savedGames.length})
              </Button>
            )}
            <Button
              onClick={() => {
                // Force reload player data to get latest custom images before resetting
                if (player) {
                  getOrCreatePlayer(player.name)
                    .then(updatedPlayer => {
                      setPlayer(updatedPlayer);
                      if (updatedPlayer.custom_images && updatedPlayer.custom_images.length > 0) {
                        setPlayerImages(updatedPlayer.custom_images);
                      }
                      // Small delay to ensure state is updated
                      setTimeout(() => {
                        initializeGame();
                      }, 100);
                    })
                    .catch(error => {
                      console.error('Failed to refresh player:', error);
                      initializeGame();
                    });
                } else {
                  initializeGame();
                }
              }}
              variant="outline"
              size="lg"
              className="gap-2"
            >
              <RotateCcw className="w-4 h-4" />
              Reset
            </Button>
          </div>
        </div>

        {showSavedGames && (
          <Card className="p-6 mb-6 bg-white dark:bg-slate-800">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-50 mb-4">
              Your Games
            </h2>
            <SavedGames
              games={savedGames}
              onResume={async (sessionId) => {
                const game = savedGames.find(g => g.id === sessionId);
                if (game && player) {
                  // Refresh player data to get latest custom images
                  let currentPlayerImages: string[] = [];
                  try {
                    const refreshedPlayer = await getOrCreatePlayer(player.name);
                    setPlayer(refreshedPlayer);
                    if (refreshedPlayer.custom_images && refreshedPlayer.custom_images.length > 0) {
                      currentPlayerImages = refreshedPlayer.custom_images;
                      setPlayerImages(currentPlayerImages);
                    } else {
                      currentPlayerImages = playerImages;
                    }
                  } catch (error) {
                    console.error('Failed to refresh player data:', error);
                    currentPlayerImages = player?.custom_images || playerImages;
                  }

                  // Restore the game state - ensure matched tiles stay flipped
                  let restoredTiles = game.tiles_state.map(tile => ({
                    id: tile.id,
                    image: tile.image,
                    isMatched: tile.isMatched || false,
                    // Matched tiles must be flipped, unmatched tiles should be unflipped
                    isFlipped: tile.isMatched ? true : false,
                  }));
                  
                  // If player has custom images, use them to replace emojis
                  if (currentPlayerImages && currentPlayerImages.length >= 2) {
                    // Check if saved game was using emojis
                    const savedImages = new Set(restoredTiles.map(t => t.image));
                    const wasUsingEmojis = Array.from(savedImages).some(img => !img.startsWith('http'));
                    
                    if (wasUsingEmojis) {
                      // Map emojis to custom images
                      const selectedCustomImages = currentPlayerImages.slice(0, 8);
                      const oldEmojis = Array.from(savedImages).filter(img => !img.startsWith('http'));
                      
                      // Create mapping: map each unique emoji to a custom image
                      const imageMapping = new Map<string, string>();
                      oldEmojis.forEach((oldImg, index) => {
                        if (index < selectedCustomImages.length) {
                          imageMapping.set(oldImg, selectedCustomImages[index]);
                        }
                      });

                      console.log('Replacing emojis with custom images on resume:', imageMapping.size, 'mappings');

                      // Update ALL tiles to use custom images (both matched and unmatched)
                      restoredTiles = restoredTiles.map(tile => {
                        const customImage = imageMapping.get(tile.image);
                        return {
                          ...tile,
                          image: customImage || tile.image, // Use custom image if mapping exists, otherwise keep original
                        };
                      });
                    } else {
                      // Game already using custom images, keep them as-is
                      console.log('Resumed game already using custom images');
                    }
                  } else {
                    console.log('Not enough custom images on resume:', currentPlayerImages?.length || 0);
                  }
                  
                  setTiles(restoredTiles);
                  setMoves(game.moves);
                  setCurrentSessionId(sessionId);
                  setFlippedIndices([]); // Reset flipped indices for new turn
                  setGameWon(game.completed || false); // Restore game won state
                  setIsChecking(false); // Reset checking state
                  setShowSavedGames(false);
                  
                  // Refresh saved games to ensure we have the latest data
                  await loadSavedGames();
                }
              }}
              onDelete={async (sessionId) => {
                try {
                  await deleteGameSession(sessionId);
                  setSavedGames(savedGames.filter(g => g.id !== sessionId));
                } catch (error) {
                  console.error('Failed to delete game:', error);
                }
              }}
              isLoading={isSaving}
            />
          </Card>
        )}

        <div className="grid grid-cols-4 gap-4 mb-8">
          {tiles.map((tile, index) => (
            <button
              key={tile.id}
              onClick={() => handleTileClick(index)}
              disabled={tile.isMatched || tile.isFlipped || isChecking}
              className="aspect-square relative group"
            >
              <Card
                className={`w-full h-full flex items-center justify-center text-5xl cursor-pointer transition-all duration-500 transform ${
                  tile.isFlipped || tile.isMatched
                    ? 'rotate-y-180'
                    : 'hover:scale-105'
                } ${
                  tile.isMatched
                    ? 'bg-emerald-100 dark:bg-emerald-900/30 border-emerald-300 dark:border-emerald-700'
                    : tile.isFlipped
                    ? 'bg-blue-100 dark:bg-blue-900/30 border-blue-300 dark:border-blue-700'
                    : 'bg-gradient-to-br from-slate-200 to-slate-300 dark:from-slate-700 dark:to-slate-800 hover:from-slate-300 hover:to-slate-400 dark:hover:from-slate-600 dark:hover:to-slate-700'
                }`}
                style={{
                  transformStyle: 'preserve-3d',
                }}
              >
                {tile.isFlipped || tile.isMatched ? (
                  tile.image.startsWith('http') ? (
                    <img
                      src={tile.image}
                      alt="Tile"
                      className="w-full h-full object-cover animate-in zoom-in-50 duration-300"
                    />
                  ) : (
                    <span className="animate-in zoom-in-50 duration-300 text-5xl">
                      {tile.image}
                    </span>
                  )
                ) : (
                  <div className="w-12 h-12 bg-slate-400 dark:bg-slate-600 rounded-lg opacity-50" />
                )}
              </Card>
            </button>
          ))}
        </div>

        {gameWon && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50 animate-in fade-in duration-300">
            <Card className="p-8 max-w-md w-full text-center space-y-6 bg-white dark:bg-slate-800 shadow-2xl animate-in zoom-in-95 duration-500">
              <div className="w-20 h-20 bg-gradient-to-br from-yellow-400 to-orange-500 rounded-full flex items-center justify-center mx-auto">
                <Trophy className="w-10 h-10 text-white" />
              </div>
              <div>
                <h2 className="text-3xl font-bold text-slate-900 dark:text-slate-50 mb-2">
                  Congratulations!
                </h2>
                <p className="text-slate-600 dark:text-slate-400 text-lg">
                  You completed the puzzle in <span className="font-bold text-slate-900 dark:text-slate-50">{moves}</span> moves
                </p>
              </div>
              <Button
                onClick={initializeGame}
                size="lg"
                className="w-full gap-2"
              >
                <RotateCcw className="w-4 h-4" />
                Play Again
              </Button>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}

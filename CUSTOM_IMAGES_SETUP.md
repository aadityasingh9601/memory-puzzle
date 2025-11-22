# Custom Images Feature Setup

This document explains the custom images feature that has been added to the Memory Puzzle game.

## Features Implemented

### 1. Custom Image Upload
- Users can upload square images (same width and height)
- Maximum 16 images allowed (8 pairs for the game)
- Images are validated for:
  - File type (must be an image)
  - File size (max 5MB)
  - Dimensions (must be square)

### 2. Image Storage
- Images are stored in Vercel Blob Storage
- Image URLs are saved in the Supabase `players` table in the `custom_images` column
- Images are automatically loaded when a player resumes their game

### 3. Game Integration
- If a player has uploaded at least 8 custom images, the game uses those images instead of default emojis
- Custom images are used for that player only
- Saved games preserve the image references (URLs or emojis)

## Setup Instructions

### 1. Database Migration

Run the migration SQL in your Supabase dashboard:

```sql
-- Add custom_images column to players table
ALTER TABLE players 
ADD COLUMN IF NOT EXISTS custom_images text[] DEFAULT '{}';

-- Add index for better query performance
CREATE INDEX IF NOT EXISTS idx_players_custom_images ON players USING GIN(custom_images);
```

Or use the migration file: `supabase/migrations/20251123000000_add_custom_images_to_players.sql`

### 2. Environment Variables

Add the following environment variable to your `.env.local` file:

```env
# Vercel Blob Storage Token
BLOB_READ_WRITE_TOKEN=your_vercel_blob_token
```

To get your Vercel Blob token:
1. Go to your Vercel dashboard
2. Navigate to your project settings
3. Go to the "Storage" section
4. Create a new Blob store or use an existing one
5. Copy the `BLOB_READ_WRITE_TOKEN`

### 3. Next.js Configuration

The `next.config.js` has been updated to:
- Remove static export (to enable API routes)
- Add remote pattern for Vercel Blob images

### 4. API Routes

Two API routes have been created:
- `/api/upload-image` - Handles image uploads
- `/api/delete-image` - Handles image deletion

These routes use Edge Runtime for optimal performance with Vercel Blob.

## How It Works

1. **Upload Images**: Click the "Custom Images" button in the game interface to open the upload dialog
2. **Select Square Images**: Choose square images (same width and height) from your device
3. **Preview & Upload**: Preview the image before uploading
4. **Use in Game**: Once you have 8+ images, new games will automatically use your custom images
5. **Resume Games**: When you resume a saved game, it will use the same images that were used when the game was created

## File Structure

- `components/image-upload.tsx` - Image upload UI component
- `app/api/upload-image/route.ts` - Image upload API endpoint
- `app/api/delete-image/route.ts` - Image deletion API endpoint
- `supabase/migrations/20251123000000_add_custom_images_to_players.sql` - Database migration

## Notes

- Images are stored per player (user-specific)
- Maximum 16 images per player (8 pairs)
- Images must be square (same width and height)
- Image size limit: 5MB per image
- Custom images are only used if the player has uploaded at least 8 images
- Saved games preserve image references, so resuming a game will show the same images


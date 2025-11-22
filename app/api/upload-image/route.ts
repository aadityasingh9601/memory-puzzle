import { put } from '@vercel/blob';
import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export const runtime = 'edge'; // Use Edge Runtime for Vercel Blob

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';
const supabase = createClient(supabaseUrl, supabaseAnonKey);

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File;
    const playerId = formData.get('playerId') as string;

    if (!file) {
      return NextResponse.json(
        { error: 'No file provided' },
        { status: 400 }
      );
    }

    if (!playerId) {
      return NextResponse.json(
        { error: 'No player ID provided' },
        { status: 400 }
      );
    }

    // Validate file type
    if (!file.type.startsWith('image/')) {
      return NextResponse.json(
        { error: 'File must be an image' },
        { status: 400 }
      );
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      return NextResponse.json(
        { error: 'File size must be less than 5MB' },
        { status: 400 }
      );
    }

    // Note: Image dimension validation (square check) is done client-side
    // createImageBitmap is not available in Edge Runtime, so we rely on client validation

    // Generate unique filename
    const timestamp = Date.now();
    const filename = `${playerId}/${timestamp}-${file.name}`;

    // Upload to Vercel Blob Storage
    const blob = await put(filename, file, {
      access: 'public',
      token: process.env.BLOB_READ_WRITE_TOKEN,
    });

    // Update player's custom_images array in Supabase
    const { data: player, error: fetchError } = await supabase
      .from('players')
      .select('custom_images')
      .eq('id', playerId)
      .single();

    if (fetchError) {
      return NextResponse.json(
        { error: 'Failed to fetch player data' },
        { status: 500 }
      );
    }

    const currentImages = (player.custom_images as string[]) || [];
    const updatedImages = [...currentImages, blob.url];

    // Limit to 16 images (8 pairs for the game)
    const limitedImages = updatedImages.slice(0, 16);

    const { error: updateError } = await supabase
      .from('players')
      .update({ custom_images: limitedImages })
      .eq('id', playerId);

    if (updateError) {
      return NextResponse.json(
        { error: 'Failed to update player images' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      url: blob.url,
      images: limitedImages,
    });
  } catch (error: any) {
    console.error('Upload error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to upload image' },
      { status: 500 }
    );
  }
}


import { del } from '@vercel/blob';
import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export const runtime = 'edge';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';
const supabase = createClient(supabaseUrl, supabaseAnonKey);

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const imageUrl = searchParams.get('url');
    const playerId = searchParams.get('playerId');

    if (!imageUrl || !playerId) {
      return NextResponse.json(
        { error: 'Missing image URL or player ID' },
        { status: 400 }
      );
    }

    // Delete from Vercel Blob Storage
    try {
      await del(imageUrl, {
        token: process.env.BLOB_READ_WRITE_TOKEN,
      });
    } catch (blobError) {
      // Continue even if blob deletion fails (image might already be deleted)
      console.warn('Blob deletion warning:', blobError);
    }

    // Remove from player's custom_images array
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
    const updatedImages = currentImages.filter(url => url !== imageUrl);

    const { error: updateError } = await supabase
      .from('players')
      .update({ custom_images: updatedImages })
      .eq('id', playerId);

    if (updateError) {
      return NextResponse.json(
        { error: 'Failed to update player images' },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true, images: updatedImages });
  } catch (error: any) {
    console.error('Delete error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to delete image' },
      { status: 500 }
    );
  }
}


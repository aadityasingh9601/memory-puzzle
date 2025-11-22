'use client';

import { useState, useRef } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Loader2, Upload, X, Image as ImageIcon } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';

interface ImageUploadProps {
  playerId: string;
  currentImages: string[];
  onImagesUpdate: (images: string[]) => void;
}

export function ImageUpload({ playerId, currentImages, onImagesUpdate }: ImageUploadProps) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setError(null);

    // Validate file type
    if (!file.type.startsWith('image/')) {
      setError('Please select an image file');
      return;
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      setError('Image size must be less than 5MB');
      return;
    }

    // Create preview and validate dimensions
    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        if (img.width !== img.height) {
          setError('Image must be square (same width and height)');
          setPreview(null);
          return;
        }
        setPreview(event.target?.result as string);
      };
      img.onerror = () => {
        setError('Failed to load image');
        setPreview(null);
      };
      img.src = event.target?.result as string;
    };
    reader.readAsDataURL(file);
  };

  const handleUpload = async () => {
    const file = fileInputRef.current?.files?.[0];
    if (!file || !preview) {
      setError('Please select a valid square image');
      return;
    }

    if (currentImages.length >= 16) {
      setError('Maximum 16 images allowed (8 pairs for the game)');
      return;
    }

    setUploading(true);
    setError(null);

    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('playerId', playerId);

      const response = await fetch('/api/upload-image', {
        method: 'POST',
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to upload image');
      }

      onImagesUpdate(data.images);
      setPreview(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    } catch (err: any) {
      setError(err.message || 'Failed to upload image');
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (imageUrl: string) => {
    try {
      const response = await fetch(
        `/api/delete-image?url=${encodeURIComponent(imageUrl)}&playerId=${encodeURIComponent(playerId)}`,
        {
          method: 'DELETE',
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to delete image');
      }

      onImagesUpdate(data.images);
    } catch (err: any) {
      setError(err.message || 'Failed to delete image');
    }
  };

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="image-upload">Upload Custom Images (Square Images Only)</Label>
        <div className="flex gap-2">
          <Input
            id="image-upload"
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileSelect}
            disabled={uploading || currentImages.length >= 16}
            className="flex-1"
          />
          <Button
            onClick={handleUpload}
            disabled={!preview || uploading || currentImages.length >= 16}
            className="gap-2"
          >
            {uploading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Uploading...
              </>
            ) : (
              <>
                <Upload className="w-4 h-4" />
                Upload
              </>
            )}
          </Button>
        </div>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Upload square images (same width and height). Maximum 16 images (8 pairs).
          {currentImages.length > 0 && ` You have ${currentImages.length} image${currentImages.length !== 1 ? 's' : ''}.`}
        </p>
      </div>

      {preview && (
        <Card className="p-4 bg-slate-50 dark:bg-slate-900">
          <div className="flex items-center gap-4">
            <img
              src={preview}
              alt="Preview"
              className="w-20 h-20 object-cover rounded-lg"
            />
            <div className="flex-1">
              <p className="text-sm font-medium">Image Preview</p>
              <p className="text-xs text-slate-500">Click Upload to add this image</p>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setPreview(null);
                if (fileInputRef.current) {
                  fileInputRef.current.value = '';
                }
              }}
            >
              <X className="w-4 h-4" />
            </Button>
          </div>
        </Card>
      )}

      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {currentImages.length > 0 && (
        <div>
          <Label className="mb-2 block">Your Custom Images</Label>
          <div className="grid grid-cols-4 gap-2">
            {currentImages.map((url, index) => (
              <Card key={index} className="relative aspect-square overflow-hidden group">
                <img
                  src={url}
                  alt={`Custom image ${index + 1}`}
                  className="w-full h-full object-cover"
                />
                <Button
                  variant="destructive"
                  size="sm"
                  className="absolute top-1 right-1 opacity-0 group-hover:opacity-100 transition-opacity"
                  onClick={() => handleDelete(url)}
                >
                  <X className="w-3 h-3" />
                </Button>
              </Card>
            ))}
          </div>
        </div>
      )}

      {currentImages.length === 0 && (
        <Card className="p-8 text-center bg-slate-50 dark:bg-slate-900">
          <ImageIcon className="w-12 h-12 mx-auto mb-2 text-slate-400" />
          <p className="text-sm text-slate-500 dark:text-slate-400">
            No custom images yet. Upload square images to use them in your games!
          </p>
        </Card>
      )}
    </div>
  );
}


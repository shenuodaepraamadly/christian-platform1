-- Add hosting_provider column to videos table
-- This distinguishes between cloudinary-hosted and youtube-hosted videos

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'videos' AND column_name = 'hosting_provider'
  ) THEN
    ALTER TABLE public.videos ADD COLUMN hosting_provider text;
  END IF;
END $$;

-- Add constraint to ensure only valid hosting providers
ALTER TABLE public.videos 
DROP CONSTRAINT IF EXISTS videos_hosting_provider_check;

ALTER TABLE public.videos
ADD CONSTRAINT videos_hosting_provider_check
CHECK (hosting_provider IS NULL OR hosting_provider IN ('cloudinary', 'youtube'));

-- Add index for faster queries on hosting_provider
CREATE INDEX IF NOT EXISTS videos_hosting_provider_idx ON public.videos (hosting_provider);

-- Add description column for platform videos
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'videos' AND column_name = 'description'
  ) THEN
    ALTER TABLE public.videos ADD COLUMN description text;
  END IF;
END $$;

-- Add view_count column for platform videos
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'videos' AND column_name = 'view_count'
  ) THEN
    ALTER TABLE public.videos ADD COLUMN view_count integer DEFAULT 0;
  END IF;
END $$;

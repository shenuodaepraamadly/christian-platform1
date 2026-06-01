-- Add created_by column to videos table for audit trail
-- This tracks which admin added which video

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'videos' AND column_name = 'created_by'
  ) THEN
    ALTER TABLE public.videos ADD COLUMN created_by uuid REFERENCES auth.users (id) ON DELETE SET NULL;
  END IF;
END $$;

-- Add index for faster queries on created_by
CREATE INDEX IF NOT EXISTS videos_created_by_idx ON public.videos (created_by);

-- Add comment to document the purpose
COMMENT ON COLUMN public.videos.created_by IS 'User ID of the admin who created this video record (audit trail)';

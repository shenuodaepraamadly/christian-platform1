-- Add parent_comment_id field to comments table for nested replies
-- This enables YouTube-style nested comment threads

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'comments' AND column_name = 'parent_comment_id'
  ) THEN
    ALTER TABLE public.comments ADD COLUMN parent_comment_id uuid REFERENCES public.comments(id) ON DELETE CASCADE;
  END IF;
END $$;

-- Add index for faster queries on parent_comment_id
CREATE INDEX IF NOT EXISTS comments_parent_comment_id_idx ON public.comments (parent_comment_id);

-- Enable RLS on comments table if not already enabled
ALTER TABLE public.comments ENABLE ROW LEVEL SECURITY;

-- Policy: Users can read all comments
DROP POLICY IF EXISTS "Public read comments" ON public.comments;
CREATE POLICY "Public read comments"
  ON public.comments FOR SELECT
  TO authenticated, anon
  USING (true);

-- Policy: Users can insert their own comments
DROP POLICY IF EXISTS "Users insert own comments" ON public.comments;
CREATE POLICY "Users insert own comments"
  ON public.comments FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- Policy: Users can update their own comments
DROP POLICY IF EXISTS "Users update own comments" ON public.comments;
CREATE POLICY "Users update own comments"
  ON public.comments FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Policy: Users can delete their own comments
DROP POLICY IF EXISTS "Users delete own comments" ON public.comments;
CREATE POLICY "Users delete own comments"
  ON public.comments FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

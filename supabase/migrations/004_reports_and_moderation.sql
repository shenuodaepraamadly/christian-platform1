-- =============================================================================
-- AVA-HERMINA: Reports and Moderation System
-- TikTok/YouTube-style reporting with professional moderation features
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1) Update users table with moderation fields
-- -----------------------------------------------------------------------------

DO $$
BEGIN
  -- Add is_banned field if not exists
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'users' AND column_name = 'is_banned'
  ) THEN
    ALTER TABLE public.users ADD COLUMN is_banned boolean NOT NULL DEFAULT false;
  END IF;

  -- Add warnings_count field if not exists
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'users' AND column_name = 'warnings_count'
  ) THEN
    ALTER TABLE public.users ADD COLUMN warnings_count integer NOT NULL DEFAULT 0;
  END IF;

  -- Add banned_at field if not exists
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'users' AND column_name = 'banned_at'
  ) THEN
    ALTER TABLE public.users ADD COLUMN banned_at timestamptz;
  END IF;

  -- Add banned_by field if not exists
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'users' AND column_name = 'banned_by'
  ) THEN
    ALTER TABLE public.users ADD COLUMN banned_by uuid REFERENCES auth.users(id) ON DELETE SET NULL;
  END IF;

  -- Add ban_reason field if not exists
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'users' AND column_name = 'ban_reason'
  ) THEN
    ALTER TABLE public.users ADD COLUMN ban_reason text;
  END IF;
END $$;

-- Create indexes for moderation fields
CREATE INDEX IF NOT EXISTS users_is_banned_idx ON public.users (is_banned);
CREATE INDEX IF NOT EXISTS users_warnings_count_idx ON public.users (warnings_count);

-- -----------------------------------------------------------------------------
-- 2) Create or update reported_comments table
-- -----------------------------------------------------------------------------

DO $$
BEGIN
  -- Create table if not exists
  IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'reported_comments') THEN
    CREATE TABLE public.reported_comments (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      reporter_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
      reported_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
      comment_id uuid NOT NULL REFERENCES public.comments(id) ON DELETE CASCADE,
      reason text NOT NULL,
      custom_reason text,
      status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'reviewed', 'action_taken', 'dismissed')),
      created_at timestamptz NOT NULL DEFAULT now(),
      reviewed_at timestamptz,
      reviewed_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
      action_taken text,
      notes text
    );
  ELSE
    -- Add missing columns if table exists
    IF NOT EXISTS (
      SELECT 1 FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name = 'reported_comments' AND column_name = 'status'
    ) THEN
      ALTER TABLE public.reported_comments ADD COLUMN status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'reviewed', 'action_taken', 'dismissed'));
    END IF;

    IF NOT EXISTS (
      SELECT 1 FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name = 'reported_comments' AND column_name = 'custom_reason'
    ) THEN
      ALTER TABLE public.reported_comments ADD COLUMN custom_reason text;
    END IF;

    IF NOT EXISTS (
      SELECT 1 FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name = 'reported_comments' AND column_name = 'reviewed_at'
    ) THEN
      ALTER TABLE public.reported_comments ADD COLUMN reviewed_at timestamptz;
    END IF;

    IF NOT EXISTS (
      SELECT 1 FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name = 'reported_comments' AND column_name = 'reviewed_by'
    ) THEN
      ALTER TABLE public.reported_comments ADD COLUMN reviewed_by uuid REFERENCES auth.users(id) ON DELETE SET NULL;
    END IF;

    IF NOT EXISTS (
      SELECT 1 FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name = 'reported_comments' AND column_name = 'action_taken'
    ) THEN
      ALTER TABLE public.reported_comments ADD COLUMN action_taken text;
    END IF;

    IF NOT EXISTS (
      SELECT 1 FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name = 'reported_comments' AND column_name = 'notes'
    ) THEN
      ALTER TABLE public.reported_comments ADD COLUMN notes text;
    END IF;
  END IF;
END $$;

-- Create indexes for reported_comments
CREATE INDEX IF NOT EXISTS reported_comments_reporter_id_idx ON public.reported_comments (reporter_id);
CREATE INDEX IF NOT EXISTS reported_comments_reported_id_idx ON public.reported_comments (reported_id);
CREATE INDEX IF NOT EXISTS reported_comments_comment_id_idx ON public.reported_comments (comment_id);
CREATE INDEX IF NOT EXISTS reported_comments_status_idx ON public.reported_comments (status);
CREATE INDEX IF NOT EXISTS reported_comments_created_at_idx ON public.reported_comments (created_at DESC);

-- -----------------------------------------------------------------------------
-- 3) Enable RLS on reported_comments
-- -----------------------------------------------------------------------------

ALTER TABLE public.reported_comments ENABLE ROW LEVEL SECURITY;

-- Policy: Users can create reports
DROP POLICY IF EXISTS "Users can create reports" ON public.reported_comments;
CREATE POLICY "Users can create reports"
  ON public.reported_comments FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = reporter_id);

-- Policy: Users can read their own reports (for duplicate checking)
DROP POLICY IF EXISTS "Users can read own reports" ON public.reported_comments;
CREATE POLICY "Users can read own reports"
  ON public.reported_comments FOR SELECT
  TO authenticated
  USING (auth.uid() = reporter_id);

-- Policy: Content admins can read all reports
DROP POLICY IF EXISTS "Content admins can read all reports" ON public.reported_comments;
CREATE POLICY "Content admins can read all reports"
  ON public.reported_comments FOR SELECT
  TO authenticated
  USING (public.is_content_admin());

-- Policy: Content admins can update reports
DROP POLICY IF EXISTS "Content admins can update reports" ON public.reported_comments;
CREATE POLICY "Content admins can update reports"
  ON public.reported_comments FOR UPDATE
  TO authenticated
  USING (public.is_content_admin())
  WITH CHECK (public.is_content_admin());

-- Policy: Content admins can delete reports
DROP POLICY IF EXISTS "Content admins can delete reports" ON public.reported_comments;
CREATE POLICY "Content admins can delete reports"
  ON public.reported_comments FOR DELETE
  TO authenticated
  USING (public.is_content_admin());

-- -----------------------------------------------------------------------------
-- 4) Update RLS on users for moderation
-- -----------------------------------------------------------------------------

-- Policy: Content admins can update user ban status
DROP POLICY IF EXISTS "Content admins can moderate users" ON public.users;
CREATE POLICY "Content admins can moderate users"
  ON public.users FOR UPDATE
  TO authenticated
  USING (public.is_content_admin())
  WITH CHECK (
    public.is_content_admin()
    AND (
      is_banned IS DISTINCT FROM (SELECT is_banned FROM public.users WHERE id = auth.uid())
      OR warnings_count IS DISTINCT FROM (SELECT warnings_count FROM public.users WHERE id = auth.uid())
    )
  );

-- -----------------------------------------------------------------------------
-- 5) Function to increment user warnings
-- -----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.increment_user_warnings(user_id uuid, increment_by integer DEFAULT 1)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.users
  SET warnings_count = warnings_count + increment_by
  WHERE id = user_id;
END;
$$;

-- -----------------------------------------------------------------------------
-- 6) Function to ban user
-- -----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.ban_user(
  user_id uuid,
  ban_reason_param text,
  banned_by_param uuid
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.users
  SET 
    is_banned = true,
    banned_at = now(),
    banned_by = banned_by_param,
    ban_reason = ban_reason_param
  WHERE id = user_id;
END;
$$;

-- -----------------------------------------------------------------------------
-- 7) Function to unban user
-- -----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.unban_user(user_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.users
  SET 
    is_banned = false,
    banned_at = NULL,
    banned_by = NULL,
    ban_reason = NULL
  WHERE id = user_id;
END;
$$;

-- -----------------------------------------------------------------------------
-- 8) Grant execute permissions on moderation functions
-- -----------------------------------------------------------------------------
-- SECURITY: Only system_admin should execute moderation functions
-- These are called via API routes with proper role checks, not directly by users

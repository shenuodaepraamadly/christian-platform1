-- =============================================================================
-- AVA-HERMINA: Add permissions JSONB column and update role names
-- Run in Supabase SQL Editor
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1) Add permissions JSONB column to users table
-- -----------------------------------------------------------------------------
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'users' AND column_name = 'permissions'
  ) THEN
    ALTER TABLE public.users
      ADD COLUMN permissions jsonb NOT NULL DEFAULT '{}'::jsonb;
  END IF;
END $$;

-- -----------------------------------------------------------------------------
-- 2) Update role constraint to support new role names
-- -----------------------------------------------------------------------------
-- First, migrate existing roles to new naming convention
UPDATE public.users SET role = 'admin' WHERE role = 'employee';

-- Drop and recreate the constraint with new role names
ALTER TABLE public.users DROP CONSTRAINT IF EXISTS users_role_check;
ALTER TABLE public.users
  ADD CONSTRAINT users_role_check
  CHECK (role IN ('user', 'admin', 'system-admin'));

-- -----------------------------------------------------------------------------
-- 3) Update helper functions to use new role names
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.is_content_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.current_user_role() IN ('admin', 'system-admin');
$$;

CREATE OR REPLACE FUNCTION public.is_system_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.current_user_role() = 'system-admin';
$$;

-- -----------------------------------------------------------------------------
-- 4) Update RLS policies to use new role names
-- -----------------------------------------------------------------------------
DROP POLICY IF EXISTS "System admin update user roles" ON public.users;
CREATE POLICY "System admin update user roles"
  ON public.users FOR UPDATE
  TO authenticated
  USING (public.is_system_admin())
  WITH CHECK (
    public.is_system_admin()
    AND role IN ('user', 'admin', 'system-admin')
  );

-- -----------------------------------------------------------------------------
-- 5) Create index on permissions for faster queries
-- -----------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS users_permissions_idx ON public.users USING gin(permissions);

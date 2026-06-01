-- =============================================================================
-- AVA-HERMINA: Admin RBAC, platform_settings, storage, and RLS
-- Run in Supabase SQL Editor (safe to re-run: uses IF NOT EXISTS / DO blocks)
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1) Roles on public.users
-- -----------------------------------------------------------------------------
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'users' AND column_name = 'role'
  ) THEN
    ALTER TABLE public.users
      ADD COLUMN role text NOT NULL DEFAULT 'user';
  END IF;
END $$;

-- Normalize legacy values before adding constraint
UPDATE public.users SET role = 'user' WHERE role IS NULL OR role NOT IN ('user', 'employee', 'system_admin');

ALTER TABLE public.users DROP CONSTRAINT IF EXISTS users_role_check;
ALTER TABLE public.users
  ADD CONSTRAINT users_role_check
  CHECK (role IN ('user', 'employee', 'system_admin'));

-- Optional email mirror for admin user tables (synced from auth.users)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'users' AND column_name = 'email'
  ) THEN
    ALTER TABLE public.users ADD COLUMN email text;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS users_role_idx ON public.users (role);
CREATE INDEX IF NOT EXISTS users_email_idx ON public.users (lower(email));

-- -----------------------------------------------------------------------------
-- 2) platform_settings (singleton theme row)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.platform_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  primary_color text NOT NULL DEFAULT '221.2 83.2% 53.3%',
  secondary_color text NOT NULL DEFAULT '210 40% 96.1%',
  accent_color text NOT NULL DEFAULT '210 40% 96.1%',
  updated_at timestamptz NOT NULL DEFAULT now(),
  updated_by uuid REFERENCES auth.users (id) ON DELETE SET NULL
);

INSERT INTO public.platform_settings (primary_color, secondary_color, accent_color)
SELECT '221.2 83.2% 53.3%', '210 40% 96.1%', '210 40% 96.1%'
WHERE NOT EXISTS (SELECT 1 FROM public.platform_settings LIMIT 1);

ALTER TABLE public.platform_settings ENABLE ROW LEVEL SECURITY;

-- -----------------------------------------------------------------------------
-- 3) Helper: current user's role (security definer)
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(
    (SELECT role FROM public.users WHERE id = auth.uid()),
    'user'
  );
$$;

CREATE OR REPLACE FUNCTION public.is_content_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.current_user_role() IN ('employee', 'system_admin');
$$;

CREATE OR REPLACE FUNCTION public.is_system_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.current_user_role() = 'system_admin';
$$;

-- -----------------------------------------------------------------------------
-- 4) Sync auth.users -> public.users (email + metadata name)
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_auth_user_upsert()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  display_name text;
BEGIN
  display_name := trim(concat_ws(' ',
    NEW.raw_user_meta_data->>'first_name',
    NEW.raw_user_meta_data->>'father_name'
  ));

  INSERT INTO public.users (id, email, name, role)
  VALUES (
    NEW.id,
    NEW.email,
    NULLIF(display_name, ''),
    'user'
  )
  ON CONFLICT (id) DO UPDATE SET
    email = EXCLUDED.email,
    name = COALESCE(public.users.name, EXCLUDED.name);

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_upsert
  AFTER INSERT OR UPDATE OF email, raw_user_meta_data ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_auth_user_upsert();

-- Backfill emails for existing users
UPDATE public.users u
SET email = a.email
FROM auth.users a
WHERE u.id = a.id AND (u.email IS NULL OR u.email = '');

-- -----------------------------------------------------------------------------
-- 5) Storage buckets
-- -----------------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('avatars', 'avatars', true, 5242880, ARRAY['image/jpeg','image/png','image/webp','image/gif']),
  ('covers', 'covers', true, 10485760, ARRAY['image/jpeg','image/png','image/webp']),
  ('thumbnails', 'thumbnails', true, 10485760, ARRAY['image/jpeg','image/png','image/webp']),
  ('pdfs', 'pdfs', true, 52428800, ARRAY['application/pdf'])
ON CONFLICT (id) DO NOTHING;

-- -----------------------------------------------------------------------------
-- 6) RLS: platform_settings
-- -----------------------------------------------------------------------------
DROP POLICY IF EXISTS "Anyone can read platform settings" ON public.platform_settings;
CREATE POLICY "Anyone can read platform settings"
  ON public.platform_settings FOR SELECT
  TO authenticated, anon
  USING (true);

DROP POLICY IF EXISTS "System admin updates platform settings" ON public.platform_settings;
CREATE POLICY "System admin updates platform settings"
  ON public.platform_settings FOR UPDATE
  TO authenticated
  USING (public.is_system_admin())
  WITH CHECK (public.is_system_admin());

-- -----------------------------------------------------------------------------
-- 7) RLS: users (system admin read/update roles)
-- -----------------------------------------------------------------------------
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users read own profile" ON public.users;
CREATE POLICY "Users read own profile"
  ON public.users FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

DROP POLICY IF EXISTS "Users update own profile" ON public.users;
CREATE POLICY "Users update own profile"
  ON public.users FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id AND role = (SELECT role FROM public.users WHERE id = auth.uid()));

DROP POLICY IF EXISTS "System admin read all users" ON public.users;
CREATE POLICY "System admin read all users"
  ON public.users FOR SELECT
  TO authenticated
  USING (public.is_system_admin());

DROP POLICY IF EXISTS "System admin update user roles" ON public.users;
CREATE POLICY "System admin update user roles"
  ON public.users FOR UPDATE
  TO authenticated
  USING (public.is_system_admin())
  WITH CHECK (
    public.is_system_admin()
    AND role IN ('user', 'employee', 'system_admin')
  );

-- -----------------------------------------------------------------------------
-- 8) RLS: content tables (employee + system_admin write; public read published)
-- -----------------------------------------------------------------------------
ALTER TABLE public.fathers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.books ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.videos ENABLE ROW LEVEL SECURITY;

-- Fathers: public read
DROP POLICY IF EXISTS "Public read fathers" ON public.fathers;
CREATE POLICY "Public read fathers"
  ON public.fathers FOR SELECT
  TO authenticated, anon
  USING (true);

DROP POLICY IF EXISTS "Content admin manage fathers" ON public.fathers;
CREATE POLICY "Content admin manage fathers"
  ON public.fathers FOR ALL
  TO authenticated
  USING (public.is_content_admin())
  WITH CHECK (public.is_content_admin());

-- Books
DROP POLICY IF EXISTS "Public read published books" ON public.books;
CREATE POLICY "Public read published books"
  ON public.books FOR SELECT
  TO authenticated, anon
  USING (is_published = true OR public.is_content_admin());

DROP POLICY IF EXISTS "Content admin manage books" ON public.books;
CREATE POLICY "Content admin manage books"
  ON public.books FOR ALL
  TO authenticated
  USING (public.is_content_admin())
  WITH CHECK (public.is_content_admin());

-- Videos
DROP POLICY IF EXISTS "Public read published videos" ON public.videos;
CREATE POLICY "Public read published videos"
  ON public.videos FOR SELECT
  TO authenticated, anon
  USING (is_published = true OR public.is_content_admin());

DROP POLICY IF EXISTS "Content admin manage videos" ON public.videos;
CREATE POLICY "Content admin manage videos"
  ON public.videos FOR ALL
  TO authenticated
  USING (public.is_content_admin())
  WITH CHECK (public.is_content_admin());

-- -----------------------------------------------------------------------------
-- 9) Storage policies (content admins upload; public read)
-- -----------------------------------------------------------------------------
DROP POLICY IF EXISTS "Public read storage" ON storage.objects;
CREATE POLICY "Public read storage"
  ON storage.objects FOR SELECT
  TO authenticated, anon
  USING (bucket_id IN ('avatars', 'covers', 'thumbnails', 'pdfs'));

DROP POLICY IF EXISTS "Content admin upload storage" ON storage.objects;
CREATE POLICY "Content admin upload storage"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id IN ('avatars', 'covers', 'thumbnails', 'pdfs')
    AND public.is_content_admin()
  );

DROP POLICY IF EXISTS "Content admin update storage" ON storage.objects;
CREATE POLICY "Content admin update storage"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (
    bucket_id IN ('avatars', 'covers', 'thumbnails', 'pdfs')
    AND public.is_content_admin()
  );

DROP POLICY IF EXISTS "Content admin delete storage" ON storage.objects;
CREATE POLICY "Content admin delete storage"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id IN ('avatars', 'covers', 'thumbnails', 'pdfs')
    AND public.is_content_admin()
  );

-- -----------------------------------------------------------------------------
-- 10) videos.video_url (if missing)
-- -----------------------------------------------------------------------------
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'videos' AND column_name = 'video_url'
  ) THEN
    ALTER TABLE public.videos ADD COLUMN video_url text;
  END IF;
END $$;

-- -----------------------------------------------------------------------------
-- 11) Promote first system admin (REPLACE with your email)
-- -----------------------------------------------------------------------------
-- UPDATE public.users SET role = 'system_admin' WHERE email = 'your@email.com';

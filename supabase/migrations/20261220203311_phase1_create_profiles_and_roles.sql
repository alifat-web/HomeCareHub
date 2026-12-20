/*
# Create profiles and role infrastructure (Phase 1)

1. New Tables
- `profiles`: one row per registered user.
  - `id` (uuid, primary key, references auth.users ON DELETE CASCADE) — same id as the auth user.
  - `full_name` (text, optional) — display name, taken from signup metadata.
  - `phone` (text, optional) — contact phone.
  - `avatar_url` (text, optional) — profile photo url.
  - `role` (text, not null, default 'customer', CHECK customer/worker/admin) — server-side role.
  - `is_suspended` (boolean, not null, default false) — account suspension flag, admin-controlled.
  - `created_at`, `updated_at` (timestamptz) — timestamps.

2. Indexes
- Partial unique index `profiles_single_admin_idx` on `profiles(role) WHERE role = 'admin'` — makes a second admin row impossible at the index level.
- `profiles_role_idx` on `profiles(role)` for admin user management listing.

3. Functions (all SECURITY DEFINER, all with fixed `SET search_path = public, auth`)
- `handle_new_user()`: trigger function on auth.users AFTER INSERT; unconditionally creates the profiles row with role 'customer' (never reads user-supplied role data). Runs as the table owner, so browser INSERT privileges on profiles are NOT required.
- `is_admin()`: true only when the caller's profile row has role 'admin' AND is not suspended.
- `is_worker()`: true only when the caller's profile row has role 'worker' AND is not suspended.

4. Security
- RLS enabled on `profiles`.
- SELECT policy: users see their own profile; admins see all profiles (needed for user management).
- UPDATE policy: owner-only, with explicit `is_suspended = false` checks in USING and WITH CHECK, as requested.
- No INSERT or DELETE policy for browser roles: profiles rows are created only by the signup trigger (definer) and removed only by auth user deletion (cascade).
- Privileges: all table-level privileges revoked from anon/authenticated first; then SELECT granted to authenticated; column-level UPDATE granted for (full_name, phone, avatar_url) only — role, is_suspended, and id are not updatable through the API.
- Function execution: EXECUTE revoked from PUBLIC and anon; granted to authenticated only.

5. Important notes
- Exactly one admin: enforced by the partial unique index. The admin account is provisioned manually (Supabase Dashboard user creation + one-time SQL inserting the profiles row with role 'admin'); the index accepts the first admin row and rejects any second one, including re-runs.
- No destructive operations; existing catalog tables untouched.
- Safe to re-run: IF NOT EXISTS / DROP POLICY IF EXISTS / CREATE OR REPLACE used throughout.
*/

-- 1. Table
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text,
  phone text,
  avatar_url text,
  role text NOT NULL DEFAULT 'customer' CHECK (role IN ('customer', 'worker', 'admin')),
  is_suspended boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 2. Indexes
CREATE UNIQUE INDEX IF NOT EXISTS profiles_single_admin_idx
  ON public.profiles (role)
  WHERE role = 'admin';

CREATE INDEX IF NOT EXISTS profiles_role_idx ON public.profiles (role);

-- 3. Functions
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data ->> 'full_name', ''))
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public, auth
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
      AND profiles.is_suspended = false
  );
$$;

CREATE OR REPLACE FUNCTION public.is_worker()
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public, auth
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE profiles.id = auth.uid()
      AND profiles.role = 'worker'
      AND profiles.is_suspended = false
  );
$$;

-- 4. Trigger: create a profile for every new auth user
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- updated_at maintenance on profile edits
CREATE OR REPLACE FUNCTION public.touch_profiles_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS profiles_touch_updated_at ON public.profiles;

CREATE TRIGGER profiles_touch_updated_at
BEFORE UPDATE ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.touch_profiles_updated_at();

-- 5. Privileges: revoke everything, then grant the minimum
REVOKE ALL ON public.profiles FROM anon, authenticated;

GRANT SELECT ON public.profiles TO authenticated;
GRANT UPDATE (full_name, phone, avatar_url) ON public.profiles TO authenticated;

REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.is_admin() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.is_worker() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_worker() TO authenticated;
-- handle_new_user is invoked by the trigger as the owner; no EXECUTE grant needed.

-- 6. RLS
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
CREATE POLICY "Users can view own profile"
ON public.profiles FOR SELECT
TO authenticated
USING (auth.uid() = id OR public.is_admin());

DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
CREATE POLICY "Users can update own profile"
ON public.profiles FOR UPDATE
TO authenticated
USING (auth.uid() = id AND is_suspended = false)
WITH CHECK (auth.uid() = id AND is_suspended = false);
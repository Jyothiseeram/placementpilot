-- Phase 3: profiles_and_auth migration (local file only — not yet applied)
-- Reconciles and supersedes draft supabase/snippets/public.profiles.sql.

-- 1. Profiles table
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users (id) ON DELETE CASCADE,
  full_name TEXT NOT NULL CHECK (char_length(btrim(full_name)) > 0),
  college_name TEXT,
  graduation_year INTEGER CHECK (
    graduation_year IS NULL
    OR (graduation_year BETWEEN 1990 AND 2100)
  ),
  role TEXT NOT NULL DEFAULT 'student' CHECK (role IN ('student', 'admin')),
  branch TEXT,
  avatar_url TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_profiles_role ON public.profiles (role);
CREATE INDEX idx_profiles_role_active ON public.profiles (role, is_active);

-- 2. Timestamp maintenance trigger function
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
BEGIN
  NEW.updated_at := pg_catalog.now();
  RETURN NEW;
END;
$$;

ALTER FUNCTION public.set_updated_at() OWNER TO postgres;

-- 3. Automatic profile provisioning on auth.users signup
-- Always assigns role = 'student' and is_active = true; ignores any client role metadata.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_full_name TEXT;
  v_college_name TEXT;
  v_grad_year_raw TEXT;
  v_grad_year INTEGER;
BEGIN
  v_full_name := COALESCE(
    NULLIF(btrim(NEW.raw_user_meta_data ->> 'full_name'), ''),
    NULLIF(split_part(COALESCE(NEW.email, ''), '@', 1), ''),
    'Student'
  );

  v_college_name := NULLIF(btrim(NEW.raw_user_meta_data ->> 'college_name'), '');
  v_grad_year_raw := NULLIF(btrim(NEW.raw_user_meta_data ->> 'graduation_year'), '');

  IF v_grad_year_raw IS NOT NULL AND v_grad_year_raw ~ '^\d{4}$' THEN
    v_grad_year := v_grad_year_raw::INTEGER;
    IF v_grad_year < 1990 OR v_grad_year > 2100 THEN
      v_grad_year := NULL;
    END IF;
  ELSE
    v_grad_year := NULL;
  END IF;

  INSERT INTO public.profiles (
    id,
    full_name,
    college_name,
    graduation_year,
    role,
    is_active
  )
  VALUES (
    NEW.id,
    v_full_name,
    v_college_name,
    v_grad_year,
    'student',
    true
  )
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$;

ALTER FUNCTION public.handle_new_user() OWNER TO postgres;

-- 4. Role and account-status helper functions (SECURITY DEFINER avoids RLS recursion)
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = auth.uid()
      AND role = 'admin'
      AND is_active = true
  );
$$;

ALTER FUNCTION public.is_admin() OWNER TO postgres;

CREATE OR REPLACE FUNCTION public.assert_active_user()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = auth.uid()
      AND is_active = true
  );
$$;

ALTER FUNCTION public.assert_active_user() OWNER TO postgres;

-- 5. Privileged-column protection trigger (SECURITY INVOKER — no GUC bypass)
-- Because this trigger runs SECURITY INVOKER, current_user reflects the executing
-- role ('authenticated' for direct PostgREST/SQL client updates vs. 'postgres' /
-- 'supabase_admin' / 'service_role' for trusted DB operations and scoped DEFINER RPCs).
-- Even when current_user is a privileged owner role, if auth.uid() is set (i.e.
-- operating on behalf of a JWT caller), the trigger independently verifies
-- public.is_admin() and blocks self-modification.
CREATE OR REPLACE FUNCTION public.protect_profile_privileged_columns()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
BEGIN
  IF NEW.id IS DISTINCT FROM OLD.id THEN
    RAISE EXCEPTION 'profiles.id is immutable'
      USING ERRCODE = '42501';
  END IF;

  IF (NEW.role IS DISTINCT FROM OLD.role)
     OR (NEW.is_active IS DISTINCT FROM OLD.is_active) THEN
    IF current_user NOT IN ('postgres', 'supabase_admin', 'service_role') THEN
      RAISE EXCEPTION 'Insufficient privilege to modify role or active status'
        USING ERRCODE = '42501';
    END IF;

    IF auth.uid() IS NOT NULL THEN
      IF NOT public.is_admin() THEN
        RAISE EXCEPTION 'Admin privileges required to modify role or active status'
          USING ERRCODE = '42501';
      END IF;

      IF NEW.id = auth.uid() THEN
        RAISE EXCEPTION 'Administrators cannot modify their own role or active status'
          USING ERRCODE = '42501';
      END IF;
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

ALTER FUNCTION public.protect_profile_privileged_columns() OWNER TO postgres;

-- 6. Narrowly scoped admin RPCs for authorized role and activation management
CREATE OR REPLACE FUNCTION public.admin_set_user_role(
  target_user_id UUID,
  new_role TEXT
)
RETURNS TABLE (
  id UUID,
  role TEXT,
  is_active BOOLEAN,
  updated_at TIMESTAMPTZ
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required'
      USING ERRCODE = '42501';
  END IF;

  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Admin privileges required'
      USING ERRCODE = '42501';
  END IF;

  IF target_user_id IS NULL THEN
    RAISE EXCEPTION 'target_user_id is required'
      USING ERRCODE = '22023';
  END IF;

  IF target_user_id = auth.uid() THEN
    RAISE EXCEPTION 'Administrators cannot modify their own role'
      USING ERRCODE = '42501';
  END IF;

  IF new_role IS NULL OR new_role NOT IN ('student', 'admin') THEN
    RAISE EXCEPTION 'Invalid role: must be student or admin'
      USING ERRCODE = '22023';
  END IF;

  RETURN QUERY
  UPDATE public.profiles AS p
  SET role = new_role
  WHERE p.id = target_user_id
  RETURNING p.id, p.role, p.is_active, p.updated_at;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Target user profile not found'
      USING ERRCODE = 'P0002';
  END IF;
END;
$$;

ALTER FUNCTION public.admin_set_user_role(UUID, TEXT) OWNER TO postgres;

CREATE OR REPLACE FUNCTION public.admin_set_user_active(
  target_user_id UUID,
  next_active BOOLEAN
)
RETURNS TABLE (
  id UUID,
  role TEXT,
  is_active BOOLEAN,
  updated_at TIMESTAMPTZ
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required'
      USING ERRCODE = '42501';
  END IF;

  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Admin privileges required'
      USING ERRCODE = '42501';
  END IF;

  IF target_user_id IS NULL THEN
    RAISE EXCEPTION 'target_user_id is required'
      USING ERRCODE = '22023';
  END IF;

  IF target_user_id = auth.uid() THEN
    RAISE EXCEPTION 'Administrators cannot modify their own active status'
      USING ERRCODE = '42501';
  END IF;

  IF next_active IS NULL THEN
    RAISE EXCEPTION 'next_active must be a boolean'
      USING ERRCODE = '22023';
  END IF;

  RETURN QUERY
  UPDATE public.profiles AS p
  SET is_active = next_active
  WHERE p.id = target_user_id
  RETURNING p.id, p.role, p.is_active, p.updated_at;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Target user profile not found'
      USING ERRCODE = 'P0002';
  END IF;
END;
$$;

ALTER FUNCTION public.admin_set_user_active(UUID, BOOLEAN) OWNER TO postgres;

-- 7. Triggers
CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW
EXECUTE FUNCTION public.handle_new_user();

CREATE TRIGGER trg_profiles_set_updated_at
BEFORE UPDATE ON public.profiles
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_profiles_protect_privileged_columns
BEFORE UPDATE ON public.profiles
FOR EACH ROW
EXECUTE FUNCTION public.protect_profile_privileged_columns();

-- 8. Row Level Security & Policies
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY profiles_select_own
ON public.profiles
FOR SELECT
TO authenticated
USING (auth.uid() = id);

CREATE POLICY profiles_select_admin
ON public.profiles
FOR SELECT
TO authenticated
USING (public.is_admin());

CREATE POLICY profiles_update_own
ON public.profiles
FOR UPDATE
TO authenticated
USING (auth.uid() = id AND public.assert_active_user())
WITH CHECK (auth.uid() = id AND public.assert_active_user());

-- 9. Explicit Table, Column & Function Grants / Revokes
REVOKE ALL ON TABLE public.profiles FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.profiles TO authenticated;
GRANT UPDATE (
  full_name,
  college_name,
  graduation_year,
  branch,
  avatar_url
) ON TABLE public.profiles TO authenticated;
GRANT ALL ON TABLE public.profiles TO service_role;

REVOKE ALL ON FUNCTION public.set_updated_at() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.protect_profile_privileged_columns() FROM PUBLIC, anon, authenticated;

REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated;

REVOKE ALL ON FUNCTION public.assert_active_user() FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.assert_active_user() TO authenticated;

REVOKE ALL ON FUNCTION public.admin_set_user_role(UUID, TEXT) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.admin_set_user_role(UUID, TEXT) TO authenticated;

REVOKE ALL ON FUNCTION public.admin_set_user_active(UUID, BOOLEAN) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.admin_set_user_active(UUID, BOOLEAN) TO authenticated;

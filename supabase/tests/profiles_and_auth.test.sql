-- Phase 3 RLS & Auth Security Tests (pgTAP)
-- Local test file only — NOT YET EXECUTED against any database.
-- Run with `supabase test db` only after owner authorizes applying migrations locally.

BEGIN;

SELECT plan(44);

-- Test identities
-- Student A: 11111111-1111-1111-1111-111111111111 (complete optional metadata + forged role attempt)
-- Student B: 22222222-2222-2222-2222-222222222222 (missing/empty optional metadata)
-- Admin:     33333333-3333-3333-3333-333333333333 (bootstrapped as postgres)

INSERT INTO auth.users (
  id,
  instance_id,
  aud,
  role,
  email,
  encrypted_password,
  email_confirmed_at,
  raw_user_meta_data,
  created_at,
  updated_at
)
VALUES
  (
    '11111111-1111-1111-1111-111111111111',
    '00000000-0000-0000-0000-000000000000',
    'authenticated',
    'authenticated',
    'student.a@example.edu',
    'not-a-real-hash',
    now(),
    '{"full_name": "Student Alpha", "college_name": "NIT Test", "graduation_year": "2027", "role": "admin"}'::jsonb,
    now(),
    now()
  ),
  (
    '22222222-2222-2222-2222-222222222222',
    '00000000-0000-0000-0000-000000000000',
    'authenticated',
    'authenticated',
    'student.b@example.edu',
    'not-a-real-hash',
    now(),
    '{"full_name": "Student Beta", "college_name": "", "graduation_year": ""}'::jsonb,
    now(),
    now()
  ),
  (
    '33333333-3333-3333-3333-333333333333',
    '00000000-0000-0000-0000-000000000000',
    'authenticated',
    'authenticated',
    'admin.user@example.edu',
    'not-a-real-hash',
    now(),
    '{"full_name": "Platform Admin"}'::jsonb,
    now(),
    now()
  );

-- Owner-controlled admin bootstrap (postgres role with auth.uid() IS NULL)
SELECT set_config('request.jwt.claims', '{}', true);
SELECT set_config('request.jwt.claim.sub', '', true);
SELECT set_config('request.jwt.claim.role', '', true);
UPDATE public.profiles
SET role = 'admin'
WHERE id = '33333333-3333-3333-3333-333333333333';

-- ============================================================================
-- Case 11: Signup trigger safely handles missing optional metadata & forged role
-- ============================================================================
SELECT is(
  (SELECT role FROM public.profiles WHERE id = '11111111-1111-1111-1111-111111111111'),
  'student',
  'Case 11a: handle_new_user ignores forged role metadata and assigns student'
);

SELECT ok(
  EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = '22222222-2222-2222-2222-222222222222'
      AND full_name = 'Student Beta'
      AND college_name IS NULL
      AND graduation_year IS NULL
      AND role = 'student'
      AND is_active = true
  ),
  'Case 11b: handle_new_user safely stores NULL for empty optional college_name and graduation_year'
);

-- ============================================================================
-- Case 1: Anonymous access denial (Security layer: REVOKE ALL on table & functions)
-- ============================================================================
RESET ROLE;
SELECT set_config('request.jwt.claims', '{}', true);
SELECT set_config('request.jwt.claim.sub', '', true);
SELECT set_config('request.jwt.claim.role', 'anon', true);
SET LOCAL ROLE anon;

SELECT throws_like(
  $$SELECT id FROM public.profiles$$,
  'permission denied%',
  'Case 1a [Table REVOKE]: Anonymous cannot SELECT public.profiles'
);

SELECT throws_like(
  $$INSERT INTO public.profiles (id, full_name) VALUES ('99999999-9999-9999-9999-999999999999', 'Anon User')$$,
  'permission denied%',
  'Case 1b [Table REVOKE]: Anonymous cannot INSERT into public.profiles'
);

SELECT throws_like(
  $$UPDATE public.profiles SET full_name = 'Anon Tamper'$$,
  'permission denied%',
  'Case 1c [Table REVOKE]: Anonymous cannot UPDATE public.profiles'
);

SELECT throws_like(
  $$DELETE FROM public.profiles$$,
  'permission denied%',
  'Case 1d [Table REVOKE]: Anonymous cannot DELETE from public.profiles'
);

SELECT throws_like(
  $$SELECT public.is_admin()$$,
  'permission denied%',
  'Case 1e [Function REVOKE]: Anonymous cannot invoke public.is_admin()'
);

SELECT throws_like(
  $$SELECT public.assert_active_user()$$,
  'permission denied%',
  'Case 1f [Function REVOKE]: Anonymous cannot invoke public.assert_active_user()'
);

SELECT throws_like(
  $$SELECT * FROM public.admin_set_user_role('11111111-1111-1111-1111-111111111111', 'admin')$$,
  'permission denied%',
  'Case 1g [Function REVOKE]: Anonymous cannot invoke public.admin_set_user_role()'
);

SELECT throws_like(
  $$SELECT * FROM public.admin_set_user_active('11111111-1111-1111-1111-111111111111', false)$$,
  'permission denied%',
  'Case 1h [Function REVOKE]: Anonymous cannot invoke public.admin_set_user_active()'
);

-- ============================================================================
-- Cases 2–7: Student A permissions, isolation, grants, RPC auth, and GUC immunity
-- ============================================================================
RESET ROLE;
SELECT set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);
SELECT set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', true);
SELECT set_config('request.jwt.claim.role', 'authenticated', true);
SET LOCAL ROLE authenticated;

SELECT is(
  (SELECT full_name FROM public.profiles WHERE id = '11111111-1111-1111-1111-111111111111'),
  'Student Alpha',
  'Case 2a [RLS profiles_select_own]: Student A can read own profile'
);

SELECT lives_ok(
  $$UPDATE public.profiles
    SET full_name = 'Student Alpha Updated',
        college_name = 'NIT Updated',
        graduation_year = 2028,
        branch = 'Computer Science & Engineering',
        avatar_url = 'https://example.com/avatar.png'
    WHERE id = '11111111-1111-1111-1111-111111111111'$$,
  'Case 2b [Column GRANT + RLS]: Student A can update permitted profile columns'
);

SELECT throws_like(
  $$INSERT INTO public.profiles (id, full_name) VALUES ('99999999-9999-9999-9999-999999999999', 'Forged Profile')$$,
  'permission denied%',
  'Case 2c [Table REVOKE]: Authenticated student cannot INSERT directly into public.profiles'
);

SELECT throws_like(
  $$DELETE FROM public.profiles WHERE id = '11111111-1111-1111-1111-111111111111'$$,
  'permission denied%',
  'Case 2d [Table REVOKE]: Authenticated student cannot DELETE directly from public.profiles'
);

SELECT is_empty(
  $$SELECT id FROM public.profiles WHERE id = '22222222-2222-2222-2222-222222222222'$$,
  'Case 3 [RLS profiles_select_own]: Student A cannot read Student B profile'
);

SELECT is_empty(
  $$UPDATE public.profiles
    SET full_name = 'Tampered'
    WHERE id = '22222222-2222-2222-2222-222222222222'
    RETURNING id$$,
  'Case 4 [RLS profiles_update_own]: Student A cannot modify Student B profile'
);

SELECT throws_like(
  $$UPDATE public.profiles SET role = 'admin' WHERE id = '11111111-1111-1111-1111-111111111111'$$,
  'permission denied%',
  'Case 5a [Column GRANT]: Student A cannot update own role column directly'
);

SELECT throws_ok(
  $$SELECT * FROM public.admin_set_user_role('11111111-1111-1111-1111-111111111111', 'admin')$$,
  '42501',
  'Admin privileges required',
  'Case 5b [RPC is_admin()]: Student A cannot call admin_set_user_role'
);

SELECT throws_like(
  $$UPDATE public.profiles SET is_active = false WHERE id = '11111111-1111-1111-1111-111111111111'$$,
  'permission denied%',
  'Case 6a [Column GRANT]: Student A cannot update own is_active column directly'
);

SELECT throws_ok(
  $$SELECT * FROM public.admin_set_user_active('11111111-1111-1111-1111-111111111111', false)$$,
  '42501',
  'Admin privileges required',
  'Case 6b [RPC is_admin()]: Student A cannot call admin_set_user_active'
);

-- Case 7: Custom GUC spoofing cannot bypass column grants or RPC authorization
SELECT set_config('app.bypass_profile_guard', 'true', true);
SELECT set_config('app.is_admin', 'true', true);

SELECT throws_like(
  $$UPDATE public.profiles SET role = 'admin' WHERE id = '11111111-1111-1111-1111-111111111111'$$,
  'permission denied%',
  'Case 7a [Column GRANT]: Student A cannot bypass direct role protection via custom GUCs'
);

SELECT throws_ok(
  $$SELECT * FROM public.admin_set_user_role('11111111-1111-1111-1111-111111111111', 'admin')$$,
  '42501',
  'Admin privileges required',
  'Case 7b [RPC is_admin()]: Student A cannot bypass admin_set_user_role via custom GUCs'
);

SELECT throws_ok(
  $$SELECT * FROM public.admin_set_user_active('11111111-1111-1111-1111-111111111111', false)$$,
  '42501',
  'Admin privileges required',
  'Case 7c [RPC is_admin()]: Student A cannot bypass admin_set_user_active via custom GUCs'
);

-- Post-rejection data integrity verification under postgres
RESET ROLE;
SELECT set_config('request.jwt.claims', '{}', true);
SELECT set_config('request.jwt.claim.sub', '', true);
SELECT set_config('request.jwt.claim.role', '', true);

SELECT ok(
  EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = '11111111-1111-1111-1111-111111111111'
      AND full_name = 'Student Alpha Updated'
      AND role = 'student'
      AND is_active = true
  ),
  'Integrity A: Student A role and is_active remain intact after rejected escalation attempts'
);

SELECT is(
  (SELECT full_name FROM public.profiles WHERE id = '22222222-2222-2222-2222-222222222222'),
  'Student Beta',
  'Integrity B: Student B full_name remains unchanged after rejected cross-user UPDATE'
);

-- ============================================================================
-- Cases 8–10: Admin read, authorized RPC updates, and self-modification blocks
-- ============================================================================
SELECT set_config('request.jwt.claims', '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated"}', true);
SELECT set_config('request.jwt.claim.sub', '33333333-3333-3333-3333-333333333333', true);
SELECT set_config('request.jwt.claim.role', 'authenticated', true);
SET LOCAL ROLE authenticated;

SELECT is(
  (SELECT count(*)::INTEGER FROM public.profiles WHERE id IN (
    '11111111-1111-1111-1111-111111111111',
    '22222222-2222-2222-2222-222222222222',
    '33333333-3333-3333-3333-333333333333'
  )),
  3,
  'Case 8 [RLS profiles_select_admin]: Admin can read all profiles'
);

SELECT is(
  (SELECT role FROM public.admin_set_user_role('22222222-2222-2222-2222-222222222222', 'admin')),
  'admin',
  'Case 9a [RPC admin_set_user_role]: Admin can promote Student B'
);

SELECT is(
  (SELECT is_active FROM public.admin_set_user_active('22222222-2222-2222-2222-222222222222', false)),
  false,
  'Case 9b [RPC admin_set_user_active]: Admin can deactivate promoted user B'
);

SELECT throws_ok(
  $$SELECT * FROM public.admin_set_user_role('33333333-3333-3333-3333-333333333333', 'student')$$,
  '42501',
  'Administrators cannot modify their own role',
  'Case 10a [RPC self-guard]: Admin cannot demote themselves'
);

SELECT throws_ok(
  $$SELECT * FROM public.admin_set_user_active('33333333-3333-3333-3333-333333333333', false)$$,
  '42501',
  'Administrators cannot modify their own active status',
  'Case 10b [RPC self-guard]: Admin cannot deactivate themselves'
);

RESET ROLE;
SELECT set_config('request.jwt.claims', '{}', true);
SELECT set_config('request.jwt.claim.sub', '', true);
SELECT set_config('request.jwt.claim.role', '', true);

SELECT ok(
  EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = '33333333-3333-3333-3333-333333333333'
      AND role = 'admin'
      AND is_active = true
  ),
  'Integrity C: Admin role and is_active remain unchanged after self-modification rejections'
);

-- ============================================================================
-- Case 9c–9h: Deactivated administrator loses admin authorization & RPC access
-- ============================================================================
SELECT set_config('request.jwt.claims', '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}', true);
SELECT set_config('request.jwt.claim.sub', '22222222-2222-2222-2222-222222222222', true);
SELECT set_config('request.jwt.claim.role', 'authenticated', true);
SET LOCAL ROLE authenticated;

SELECT is(
  public.is_admin(),
  false,
  'Case 9c [Helper is_admin()]: Deactivated admin loses is_admin() authorization'
);

SELECT is(
  public.assert_active_user(),
  false,
  'Case 9d [Helper assert_active_user()]: Deactivated user fails assert_active_user()'
);

SELECT throws_ok(
  $$SELECT * FROM public.admin_set_user_role('11111111-1111-1111-1111-111111111111', 'admin')$$,
  '42501',
  'Admin privileges required',
  'Case 9e [RPC is_admin()]: Deactivated admin is denied admin_set_user_role'
);

SELECT throws_ok(
  $$SELECT * FROM public.admin_set_user_active('11111111-1111-1111-1111-111111111111', false)$$,
  '42501',
  'Admin privileges required',
  'Case 9f [RPC is_admin()]: Deactivated admin is denied admin_set_user_active'
);

SELECT is_empty(
  $$UPDATE public.profiles
    SET full_name = 'Should Fail Inactive'
    WHERE id = '22222222-2222-2222-2222-222222222222'
    RETURNING id$$,
  'Case 9g [RLS profiles_update_own]: Deactivated user cannot update own profile'
);

SELECT ok(
  EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = '22222222-2222-2222-2222-222222222222'
      AND role = 'admin'
      AND is_active = false
  ),
  'Case 9h [RLS profiles_select_own]: Deactivated user can still read own role and is_active status'
);

-- ============================================================================
-- Trigger Isolation Tests: Exercise protect_profile_privileged_columns()
-- independently of column-level GRANT checks (rolled back at end of test)
-- ============================================================================
RESET ROLE;
SELECT set_config('request.jwt.claims', '{}', true);
SELECT set_config('request.jwt.claim.sub', '', true);
SELECT set_config('request.jwt.claim.role', '', true);

-- T1: id immutability enforced by BEFORE UPDATE trigger even for postgres
SELECT throws_ok(
  $$UPDATE public.profiles SET id = '99999999-9999-9999-9999-999999999999' WHERE id = '11111111-1111-1111-1111-111111111111'$$,
  '42501',
  'profiles.id is immutable',
  'Trigger T1 [protect_profile_privileged_columns]: id is immutable even for postgres'
);

-- T2: Trigger independently rejects non-admin JWT even under postgres execution context
SELECT set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);
SELECT set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', true);
SELECT set_config('request.jwt.claim.role', 'authenticated', true);

SELECT throws_ok(
  $$UPDATE public.profiles SET role = 'admin' WHERE id = '11111111-1111-1111-1111-111111111111'$$,
  '42501',
  'Admin privileges required to modify role or active status',
  'Trigger T2 [protect_profile_privileged_columns]: Rejects non-admin auth.uid() even when current_user is postgres'
);

-- T3: Trigger independently rejects admin self-modification even if called outside RPC
SELECT set_config('request.jwt.claims', '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated"}', true);
SELECT set_config('request.jwt.claim.sub', '33333333-3333-3333-3333-333333333333', true);
SELECT set_config('request.jwt.claim.role', 'authenticated', true);

SELECT throws_ok(
  $$UPDATE public.profiles SET role = 'student' WHERE id = '33333333-3333-3333-3333-333333333333'$$,
  '42501',
  'Administrators cannot modify their own role or active status',
  'Trigger T3 [protect_profile_privileged_columns]: Rejects admin self-modification even when current_user is postgres'
);

-- T4–T6: Temporarily widen column UPDATE grant inside this rolled-back test
-- transaction so authenticated Student A reaches the SECURITY INVOKER trigger directly.
SELECT set_config('request.jwt.claims', '{}', true);
SELECT set_config('request.jwt.claim.sub', '', true);
SELECT set_config('request.jwt.claim.role', '', true);
GRANT UPDATE (role, is_active, id) ON TABLE public.profiles TO authenticated;

SELECT set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);
SELECT set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', true);
SELECT set_config('request.jwt.claim.role', 'authenticated', true);
SET LOCAL ROLE authenticated;
SELECT set_config('app.bypass_profile_guard', 'true', true);

SELECT throws_ok(
  $$UPDATE public.profiles SET role = 'admin' WHERE id = '11111111-1111-1111-1111-111111111111'$$,
  '42501',
  'Insufficient privilege to modify role or active status',
  'Trigger T4 [protect_profile_privileged_columns]: Rejects authenticated role change + custom GUC even if column grant were widened'
);

SELECT throws_ok(
  $$UPDATE public.profiles SET is_active = false WHERE id = '11111111-1111-1111-1111-111111111111'$$,
  '42501',
  'Insufficient privilege to modify role or active status',
  'Trigger T5 [protect_profile_privileged_columns]: Rejects authenticated is_active change even if column grant were widened'
);

SELECT throws_ok(
  $$UPDATE public.profiles SET id = '99999999-9999-9999-9999-999999999999' WHERE id = '11111111-1111-1111-1111-111111111111'$$,
  '42501',
  'profiles.id is immutable',
  'Trigger T6 [protect_profile_privileged_columns]: Rejects authenticated id change even if column grant were widened'
);

RESET ROLE;
REVOKE UPDATE (role, is_active, id) ON TABLE public.profiles FROM authenticated;
SELECT set_config('request.jwt.claims', '{}', true);
SELECT set_config('request.jwt.claim.sub', '', true);
SELECT set_config('request.jwt.claim.role', '', true);

SELECT ok(
  EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = '11111111-1111-1111-1111-111111111111'
      AND role = 'student'
      AND is_active = true
  ) AND EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = '22222222-2222-2222-2222-222222222222'
      AND role = 'admin'
      AND is_active = false
      AND full_name = 'Student Beta'
  ) AND EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = '33333333-3333-3333-3333-333333333333'
      AND role = 'admin'
      AND is_active = true
  ),
  'Integrity D: All profile rows match expected post-test state after trigger rejections'
);

SELECT * FROM finish();

ROLLBACK;

# Phase 3 Static SQL Security Review (`docs/PHASE_3_SQL_REVIEW.md`)

**Date:** 2026-12-15  
**Branch:** `phase-3/auth`  
**Status:** Final static review complete (no SQL executed, no database contacted, migration and test files unmodified during review).

**Files Reviewed in Full:**
- [20261215180000_profiles_and_auth.sql](file:///d:/placementpilot/supabase/migrations/20261215180000_profiles_and_auth.sql) (`351` lines)
- [profiles_and_auth.test.sql](file:///d:/placementpilot/supabase/tests/profiles_and_auth.test.sql) (`494` lines, `44` assertions)

---

## 1. File-by-File Review

### 1.1 [20261215180000_profiles_and_auth.sql](file:///d:/placementpilot/supabase/migrations/20261215180000_profiles_and_auth.sql)
- **Lines 5–22 (`public.profiles` & indexes):** Defines `id` (`UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE`), non-blank `full_name`, nullable `college_name`, nullable `graduation_year` (`1990..2100`), `role` (`'student' | 'admin'`, default `'student'`), nullable `branch` and `avatar_url`, `is_active` (`BOOLEAN NOT NULL DEFAULT true`), `created_at`, `updated_at`, and two role/activity indexes.
- **Lines 25–174 (Trigger & helper functions):** Implements `set_updated_at()`, `handle_new_user()`, `is_admin()`, `assert_active_user()`, and `protect_profile_privileged_columns()`. Every function specifies `SET search_path = ''`, explicit `OWNER TO postgres`, and schema-qualified objects (`public.profiles`, `auth.uid()`, `pg_catalog.now()`).
- **Lines 177–285 (Admin RPCs):** Implements `admin_set_user_role(UUID, TEXT)` and `admin_set_user_active(UUID, BOOLEAN)` with `SECURITY DEFINER`, `SET search_path = ''`, `OWNER TO postgres`, static parameterized `UPDATE`s, `auth.uid()` presence check, `public.is_admin()` check, self-modification prohibition, allow-list validation, and `NOT FOUND` handling.
- **Lines 288–351 (Triggers, RLS, Grants):** Attaches triggers on `auth.users` and `public.profiles`, enables RLS, creates 3 policies (`profiles_select_own`, `profiles_select_admin`, `profiles_update_own`), revokes default privileges from `PUBLIC, anon, authenticated`, grants `SELECT` and column-restricted `UPDATE` to `authenticated`, grants `ALL` on `public.profiles` to `service_role`, revokes `EXECUTE` on trigger functions from `PUBLIC, anon, authenticated`, and revokes `EXECUTE` on helper/admin functions from `PUBLIC, anon, authenticated, service_role` before granting `EXECUTE` strictly to `authenticated`.

### 1.2 [profiles_and_auth.test.sql](file:///d:/placementpilot/supabase/tests/profiles_and_auth.test.sql)
- **Lines 5–70 (Fixture setup):** Runs inside `BEGIN ... ROLLBACK` with `SELECT plan(44);`, inserts 3 test rows into `auth.users` (firing `on_auth_user_created`), and performs owner bootstrap (`postgres`, `auth.uid() IS NULL`) on the admin user.
- **Lines 72–494 (44 assertions):** Covers signup metadata & forged role handling (`Case 11a–11b`), anonymous table & RPC denial (`Case 1a–1h`), Student A permissions, `INSERT`/`DELETE` denial, Student B isolation, column grants, RPC denial, and custom GUC immunity (`Case 2–7`, `Integrity A–B`), Admin read, promotion/deactivation RPCs, and self-modification blocks (`Case 8–10`, `Integrity C`), deactivated-admin isolation including `Case 9h` verifying both `role = 'admin'` and `is_active = false` (`Case 9c–9h`), and direct trigger-isolation tests (`Trigger T1–T6`, `Integrity D`).

---

## 2. Function Security Table

| Function | Volatility / Mode | `search_path` | Owner | Dynamic SQL? | Object Qualification | `EXECUTE` Grants / Revokes |
|---|---|---|---|---|---|---|
| `public.set_updated_at()` | `VOLATILE`, `SECURITY INVOKER` | `''` | `postgres` | No | `pg_catalog.now()` | Revoked from `PUBLIC, anon, authenticated` |
| `public.handle_new_user()` | `VOLATILE`, `SECURITY DEFINER` | `''` | `postgres` | No | `public.profiles` (`btrim`, `split_part` in `pg_catalog`) | Revoked from `PUBLIC, anon, authenticated` |
| `public.is_admin()` | `STABLE`, `SECURITY DEFINER` | `''` | `postgres` | No | `public.profiles`, `auth.uid()` | Revoked from `PUBLIC, anon, authenticated, service_role`; granted to `authenticated` |
| `public.assert_active_user()` | `STABLE`, `SECURITY DEFINER` | `''` | `postgres` | No | `public.profiles`, `auth.uid()` | Revoked from `PUBLIC, anon, authenticated, service_role`; granted to `authenticated` |
| `public.protect_profile_privileged_columns()` | `VOLATILE`, `SECURITY INVOKER` | `''` | `postgres` | No | `public.is_admin()`, `auth.uid()` | Revoked from `PUBLIC, anon, authenticated` |
| `public.admin_set_user_role(UUID, TEXT)` | `VOLATILE`, `SECURITY DEFINER` | `''` | `postgres` | No | `public.profiles`, `public.is_admin()`, `auth.uid()` | Revoked from `PUBLIC, anon, authenticated, service_role`; granted to `authenticated` |
| `public.admin_set_user_active(UUID, BOOLEAN)` | `VOLATILE`, `SECURITY DEFINER` | `''` | `postgres` | No | `public.profiles`, `public.is_admin()`, `auth.uid()` | Revoked from `PUBLIC, anon, authenticated, service_role`; granted to `authenticated` |

---

## 3. Trigger Authorization & `service_role` Permission Analysis

1. **Execution Context (`SECURITY INVOKER`):** `protect_profile_privileged_columns()` runs with the calling context's `current_user`.
   - Direct `authenticated` PostgREST/SQL updates have `current_user = 'authenticated'` (regardless of custom GUCs).
   - `admin_set_user_role` / `admin_set_user_active` (`SECURITY DEFINER`, `OWNER TO postgres`) run with `current_user = 'postgres'` while retaining `auth.uid()` from the JWT claim.
2. **Immutable `id` (Line 145):** `NEW.id IS DISTINCT FROM OLD.id` raises `42501` unconditionally for all callers, including `postgres`.
3. **Authorized `SECURITY DEFINER` RPC & Self-Modification Protection:** Both admin RPCs verify `auth.uid() IS NOT NULL`, `public.is_admin()`, and `target_user_id <> auth.uid()`. Inside the trigger, when `current_user IN ('postgres', 'supabase_admin', 'service_role')` and `auth.uid() IS NOT NULL`, the trigger independently re-verifies `public.is_admin()` and `NEW.id <> auth.uid()`.
4. **`service_role` Permission Analysis:**
   - **Trigger execution:** PostgreSQL checks `EXECUTE` on trigger functions only at `CREATE TRIGGER` time, not at runtime when `INSERT`/`UPDATE` fires a trigger. Revoking `EXECUTE` on helper or trigger functions does not break triggers during normal `service_role` DML.
   - **Normal `service_role` operations (`auth.uid() IS NULL`):** `service_role` holds `BYPASSRLS` in Supabase, so RLS policies (`profiles_select_admin`, `profiles_update_own`) are skipped and do not call `is_admin()` or `assert_active_user()`. On `UPDATE`, `protect_profile_privileged_columns()` skips `IF auth.uid() IS NOT NULL`, so `service_role` updates to `role`/`is_active` succeed without invoking `is_admin()`.
   - **Edge case — `service_role` with impersonated `auth.uid()` (`auth.uid() IS NOT NULL`):** Because `protect_profile_privileged_columns()` is `SECURITY INVOKER`, if `current_user = 'service_role'` and `request.jwt.claim.sub` is explicitly set while updating `role` or `is_active`, the trigger attempts to call `public.is_admin()`, which would fail with `permission denied for function is_admin` because `EXECUTE` on `is_admin()` is revoked from `service_role`. Normal `service_role` usage (`auth.uid() IS NULL`) does not hit this path.

---

## 4. RLS & Grants Analysis

- **Own-profile `SELECT` & `UPDATE`:** `profiles_select_own` (`auth.uid() = id`) allows reading own `is_active` status; `profiles_update_own` (`auth.uid() = id AND public.assert_active_user()`) restricts active users to their own row, while `GRANT UPDATE (full_name, college_name, graduation_year, branch, avatar_url)` limits editable columns.
- **Admin `SELECT`:** `profiles_select_admin` (`public.is_admin()`) enables active admins to read all profiles without RLS recursion because `is_admin()` is `SECURITY DEFINER` (`OWNER TO postgres`).
- **Cross-student isolation & Anonymous denial:** `REVOKE ALL ON TABLE public.profiles FROM PUBLIC, anon, authenticated` + `TO authenticated` policies deny `anon` entirely and isolate Student A from Student B. No `INSERT` or `DELETE` grants or policies exist for `anon` or `authenticated`.

---

## 5. Test Coverage Matrix (`supabase/tests/profiles_and_auth.test.sql` — `44` Assertions)

| Assertions (Lines) | Role / Context | Requirement Tested | Layer Verified |
|---|---|---|---|
| `Case 11a–11b` (L75–93) | `postgres` (`auth.users` insert) | Ignored forged `role: 'admin'`; empty optional metadata → `NULL` | `handle_new_user()` trigger |
| `Case 1a–1d` (L104–126) | `anon` | Anonymous `SELECT`, `INSERT`, `UPDATE`, `DELETE` denied | Table `REVOKE ALL` (`throws_like 'permission denied%'`) |
| `Case 1e–1h` (L128–150) | `anon` | Anonymous `is_admin()`, `assert_active_user()`, `admin_set_user_role()`, `admin_set_user_active()` denied | Function `REVOKE ALL` (`throws_like 'permission denied%'`) |
| `Case 2a–2b` (L161–176) | `authenticated` (Student A) | Own-row `SELECT` and `UPDATE` of 5 permitted columns | `profiles_select_own`, `profiles_update_own`, column `GRANT` |
| `Case 2c–2d` (L178–188) | `authenticated` (Student A) | Direct `INSERT` and `DELETE` denied | Table `REVOKE ALL` (`throws_like 'permission denied%'`) |
| `Case 3–4` (L190–201) | `authenticated` (Student A) | Cross-student `SELECT` and `UPDATE` return 0 rows | RLS `profiles_select_own`, `profiles_update_own` |
| `Case 5a–6b` (L203–227) | `authenticated` (Student A) | Direct `role`/`is_active` `UPDATE` denied; admin RPCs denied | Column `GRANT` (`permission denied%`); RPC `is_admin()` (`42501`) |
| `Case 7a–7c` (L233–251) | `authenticated` (Student A + GUCs) | `app.bypass_profile_guard` / `app.is_admin` cannot bypass direct `UPDATE` or RPCs | Column `GRANT` + RPC `is_admin()` |
| `Integrity A–B` (L259–275) | `postgres` | Student A `role`/`is_active` and Student B `full_name` unaltered | Post-rejection row state |
| `Case 8–10b` (L285–319) | `authenticated` (Admin) | Read all 3 profiles; promote/deactivate `2222...`; self-modification blocked | `profiles_select_admin`, scoped RPCs, self-guard |
| `Integrity C` (L326–335) | `postgres` | Admin `role` and `is_active` unaltered | Post-rejection row state |
| `Case 9c–9h` (L345–388) | `authenticated` (Deactivated `2222...`) | `is_admin()=false`, `assert_active_user()=false`, RPCs denied, own `UPDATE` empty, own `SELECT` verifies `role='admin' AND is_active=false` | Helper functions, RPCs, `profiles_update_own`, `profiles_select_own` |
| `Trigger T1–T6` (L400–463) | `postgres` / widened `authenticated` + GUC | Directly tests `id` immutability, non-admin `auth.uid()`, admin self-mod, and `authenticated` `role`/`is_active`/`id` trigger rejection | `protect_profile_privileged_columns()` (`SECURITY INVOKER`) |
| `Integrity D` (L471–490) | `postgres` | All 3 profile rows match expected post-test state | Post-trigger-test row state |

---

## 6. Remaining Observations & Unresolved Risks

1. **Runtime validation not yet executed (High operational priority):** `20261215180000_profiles_and_auth.sql` and `profiles_and_auth.test.sql` have not been executed against Postgres 17 / GoTrue `v2.198.0`; `auth.users` fixture columns and `pgtap` pass status remain unverified until `supabase test db` / `supabase db push` is authorized.
2. **Trigger function `service_role` revoke uniformity (Informational):** Lines 337–339 revoke `EXECUTE` on `set_updated_at()`, `handle_new_user()`, and `protect_profile_privileged_columns()` from `PUBLIC, anon, authenticated` without listing `service_role` (trigger functions cannot be invoked as normal SQL functions anyway).
3. **`service_role` impersonation edge case (Low / Informational):** As analyzed in Section 3, revoking `is_admin()` from `service_role` is safe for standard `service_role` calls (`auth.uid() IS NULL`), but would raise `permission denied for function is_admin` if a `service_role` session ever set `auth.uid()` while updating `role` or `is_active`.
4. **Uncovered negative edge cases in pgTAP (Low):** Invalid `new_role` (`'superadmin'`), `NULL` or missing `target_user_id`, non-numeric `graduation_year` metadata (`'abc'`), direct `service_role` DML behavior, and standalone deactivation of a `'student'` (separately from promoted user `2222...`) are not explicitly asserted.
5. **Minor SQL qualification uniformity (Informational):** Lines 7, 54, 55, 59, 60 use `btrim`, `char_length`, `split_part` without `pg_catalog.` prefix (safe as `pg_catalog` built-ins).

# Phase 3 Local-Only Pre-Migration Security Review

**Date:** 2026-12-15  
**Branch:** `phase-3/auth` (based on `6dfc4db`)  
**Scope:** Local-only configuration audit, `profiles_and_auth` security design review, and frontend architecture readiness check. No cloud requests, migrations, Edge Functions, or auth code changes were executed.

---

## 1. Local Configuration Verification

### Verified Facts (Observed on Disk)

| File | Verified Status | Findings vs. Required Dev Settings |
|---|---|---|
| `.env.example` | Compliant | Defines `VITE_SUPABASE_URL=` and `VITE_SUPABASE_PUBLISHABLE_KEY=` with explicit warnings against `service_role` keys. |
| `.env.local` | **Mismatch** | Only `.env.example` and `.env.local` exist. Masked inspection of `.env.local` confirms: no `SERVICE_ROLE` / `SECRET` key or `sb_secret_` prefix is present, **but** `VITE_SUPABASE_URL` is a 22-character non-cloud URL (`matchesLinkedRef=False`, matching the local `http://127.0.0.1:54321` recorded in `docs/AUDIT_REPORT.md`) and `VITE_SUPABASE_PUBLISHABLE_KEY` is still an unpopulated 26-character placeholder (`populated=False`). |
| `supabase/.temp/` | Linked metadata present | `project-ref`: `abeqqcpnxhcmbzevezac`; `linked-project.json`: `PlacementPilot` (`cli-latest`: `v3.4.0`). Live cloud validation was not run in this local-only review. |
| `supabase/config.jsonc` | **Mismatch** | `project_id` is `"placementpilot"`, `site_url` is `"http://127.0.0.1:3000"`, `additional_redirect_urls` is `["https://127.0.0.1:3000"]`, `auth.minimum_password_length` is `6`, and `auth.email.enable_confirmations` is `false`. Target dev settings require `http://localhost:5173`, `/auth/callback`, `/reset-password`, min password length `8`, and email confirmation `true`. `supabase/config.toml` does not exist. |
| `package.json` | Compliant | Uses `npm` + `package-lock.json`; includes `@supabase/supabase-js` (`^2.119.2`), `@tanstack/react-query` (`^5.108.4`), `zustand` (`^5.1.0`), `react-router-dom` (`^7.18.7`), `sonner` (`^2.0.8`), `lucide-react` (`^1.83.0`), and `react-hook-form` (`^7.93.0`, installed `7.93.0`). |
| `.gitignore` | Compliant | Ignores `.env`, `.env.local`, `.env.*.local`, `*.local`, `!.env.example`, `supabase/.temp`, and `supabase/.branches`. |

> [!WARNING]
> **Action Required Before Live Testing:** Although owner confirmation noted `.env.local` was configured, the on-disk `.env.local` inspected during this review still holds the 22-character local URL and 26-character placeholder key. Populate `.env.local` locally with the cloud `dev` `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` before testing live auth flows.

---

## 2. Migration Security Findings (`public.profiles.sql` vs. Phase 3 Requirements)

**Verified Facts (`supabase/snippets/public.profiles.sql`):**
1. **Signup Failure Risk:** `college_name TEXT NOT NULL` and `graduation_year INTEGER NOT NULL`, while `handle_new_user()` directly casts `(NEW.raw_user_meta_data ->> 'graduation_year')::INTEGER`. Because `Signup.jsx` treats both as optional, omitted or `""` values will crash `auth.users` signup.
2. **Missing Columns:** Lacks `role`, `branch`, `avatar_url`, `is_active`, and `updated_at` (expected by `src/shared/types/entities.js`, `DEC-007`, and `assert_active_user()`).
3. **Privilege Escalation Risk if `role` Is Added Naively:** The existing `FOR UPDATE` policy uses `USING (auth.uid() = id) WITH CHECK (auth.uid() = id)` with no column-level restriction or guard trigger—allowing any student to promote themselves to `'admin'` via PostgREST `PATCH` if `role` is added.
4. **Missing Explicit Grants & Role Isolation:** No `REVOKE ALL` / explicit `GRANT` statements (violating Rule 28), no `is_admin()` or `assert_active_user()` helpers, and no admin read policy.

---

## 3. Privileged-Column Protection Design (`protect_profile_privileged_columns()`)

### Proposed Solution
Use **two independent layers** so students can never alter `id`, `role`, or `is_active`:

1. **Layer 1 — PostgreSQL Column-Level Privileges:**
   - `REVOKE ALL ON TABLE public.profiles FROM PUBLIC, anon, authenticated;`
   - `GRANT SELECT ON TABLE public.profiles TO authenticated;`
   - `GRANT UPDATE (full_name, college_name, graduation_year, branch, avatar_url) ON TABLE public.profiles TO authenticated;`
   - Any direct PostgREST `PATCH` from an `authenticated` client that includes `role`, `is_active`, or `id` fails at the SQL privilege layer before RLS or triggers run.

2. **Layer 2 — `SECURITY INVOKER` `BEFORE UPDATE` Trigger (`protect_profile_privileged_columns()`):**
   - **Important:** Declare this trigger **`SECURITY INVOKER`** (with `SET search_path = ''`), **not** `SECURITY DEFINER`, so `current_user` accurately reflects the executing database role (`authenticated` for PostgREST user requests vs. `postgres` / `supabase_admin` / `service_role` for trusted DB operations and `SECURITY DEFINER` RPCs).
   - **Immutable `id`:** Always reject `NEW.id IS DISTINCT FROM OLD.id` for all callers.
   - **Distinguishing the three caller types when `NEW.role IS DISTINCT FROM OLD.role` or `NEW.is_active IS DISTINCT FROM OLD.is_active`:**
     - **Ordinary authenticated student:** `current_user = 'authenticated'` (and `app.bypass_profile_guard` is unset) -> **Rejected** (`RAISE EXCEPTION`).
     - **Trusted database-side provisioning (Supabase SQL Editor / migrations / `service_role`):** `current_user IN ('postgres', 'supabase_admin', 'service_role')` AND `auth.uid() IS NULL` -> **Allowed** (enables safe manual admin bootstrap and server provisioning).
     - **Authorized administrator via `SECURITY DEFINER` RPC:** Implemented in `20261215180000_profiles_and_auth.sql` **without any custom GUC bypass**: inside the `SECURITY INVOKER` trigger, when `current_user IN ('postgres', 'supabase_admin', 'service_role')` and `auth.uid() IS NOT NULL`, the trigger independently verifies `public.is_admin()` and `NEW.id <> auth.uid()`. This avoids custom GUC spoofing altogether.

---

## 4. Admin Role-Management Design (Scoped RPC)

### Proposed Solution
Because column grants block direct `UPDATE (role, is_active)` from `authenticated` sessions, administrators manage roles/active status through narrowly scoped `SECURITY DEFINER` RPCs (`SET search_path = ''`), e.g.:
- `public.admin_set_user_role(target_user_id UUID, new_role TEXT)`
- `public.admin_set_user_active(target_user_id UUID, next_active BOOLEAN)`

Each RPC enforces:
1. **Authentication check:** `IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Authentication required' USING ERRCODE = '42501'; END IF;`
2. **Administrator check:** `IF NOT public.is_admin() THEN RAISE EXCEPTION 'Admin privileges required' USING ERRCODE = '42501'; END IF;`
3. **Self-modification guard:** `IF target_user_id = auth.uid() THEN RAISE EXCEPTION 'Administrators cannot alter their own role or active status'; END IF;`
4. **Input & target validation:** Explicit non-null `target_user_id`, strict allow-list (`new_role IN ('student', 'admin')` or non-null boolean `next_active`), and `IF NOT FOUND THEN RAISE EXCEPTION 'Target profile not found' USING ERRCODE = 'P0002'; END IF;`.
5. **No dynamic SQL:** Uses static parameterized `UPDATE public.profiles ... WHERE id = target_user_id`, wrapped cleanly with transaction-local `app.bypass_profile_guard` set/reset.
6. **Restricted execution:**
   - `REVOKE ALL ON FUNCTION public.admin_set_user_role(UUID, TEXT) FROM PUBLIC, anon, authenticated;`
   - `GRANT EXECUTE ON FUNCTION public.admin_set_user_role(UUID, TEXT) TO authenticated;`
   - (Same for `admin_set_user_active`.)
7. **Auditability:** Updates `updated_at` automatically via `set_updated_at()`, returns `{ id, role, is_active, updated_at }`, and leaves structured `audit_logs` table creation to Phase 14 per Rule 26 (object timing).

---

## 5. RLS Policy & Function Security Review

### Proposed Functions (`SET search_path = ''`, owned by `postgres`)
| Function | Security Mode | Purpose & Execution Grants |
|---|---|---|
| `public.set_updated_at()` | `INVOKER` | Sets `NEW.updated_at = pg_catalog.now()` on `BEFORE UPDATE`. |
| `public.handle_new_user()` | `DEFINER` | `AFTER INSERT ON auth.users`; safely parses `full_name`, nullable `college_name`, and `NULLIF` + `^\d{4}$`-checked nullable `graduation_year`; hardcodes `role = 'student'`. `REVOKE ALL FROM PUBLIC, anon, authenticated`. |
| `public.is_admin()` | `DEFINER` (`STABLE`) | Queries `public.profiles` for `id = auth.uid() AND role = 'admin' AND is_active = true`. `REVOKE ALL FROM PUBLIC, anon; GRANT EXECUTE TO authenticated`. |
| `public.assert_active_user()` | `DEFINER` (`STABLE`) | Queries `public.profiles` for `id = auth.uid() AND is_active = true`. `REVOKE ALL FROM PUBLIC, anon; GRANT EXECUTE TO authenticated`. |
| `public.protect_profile_privileged_columns()` | `INVOKER` | `BEFORE UPDATE ON public.profiles`; enforces immutable `id` and guards `role`/`is_active`. |

### Policy & Recursion Analysis
- **Recursion Prevention:** `profiles_select_admin` calls `public.is_admin()`, which reads `public.profiles`. Making `is_admin()` and `assert_active_user()` `SECURITY DEFINER` (owned by `postgres`) bypasses RLS inside the helper lookup and prevents infinite policy recursion.
- **Deactivated User Handling:**
  - `profiles_select_own`: `FOR SELECT TO authenticated USING (auth.uid() = id)` — intentionally allows a signed-in deactivated user to read their own `is_active = false` flag so the frontend can display an inactive-account notice and sign them out, while `is_admin()` and `assert_active_user()` return `false` for deactivated accounts.
  - `profiles_select_admin`: `FOR SELECT TO authenticated USING (public.is_admin())`.
  - `profiles_update_own`: `FOR UPDATE TO authenticated USING (auth.uid() = id AND public.assert_active_user()) WITH CHECK (auth.uid() = id AND public.assert_active_user())`.
  - **No `INSERT` or `DELETE` policies** for `anon` or `authenticated` (provisioned only by `handle_new_user()`, deleted only via `auth.users` cascade).
  - **No broad `profiles_update_admin` direct-table policy needed in Phase 3:** Privileged admin updates (`role`, `is_active`) run through the scoped RPCs rather than allowing direct PostgREST writes to other users' personal fields.
- **Identity Matrix (Expected Behavior):**
  - **Anonymous (`anon`):** Zero table/function privileges; all reads/writes denied.
  - **Student A:** Can `SELECT` and `UPDATE` non-privileged columns of own active profile; cannot read/update Student B; cannot update `role`, `is_active`, or `id`; cannot call admin RPCs.
  - **Student B:** Same isolation against Student A.
  - **Admin:** Can `SELECT` all profiles and call `admin_set_user_role` / `admin_set_user_active` for other users.

---

## 6. Admin Bootstrap Procedure (Owner-Controlled)

No client-side admin promotion, hardcoded credentials, public admin signup, or unauthenticated endpoint is permitted.

1. Register the initial admin account via `/signup` (or create it in Supabase Dashboard → Authentication → Users) and confirm its email. `handle_new_user()` creates its `public.profiles` row with `role = 'student'`.
2. In **Supabase Dashboard → SQL Editor** (runs as database owner `postgres` with `auth.uid() IS NULL`), execute:
   ```sql
   UPDATE public.profiles p
   SET role = 'admin'
   FROM auth.users u
   WHERE p.id = u.id
     AND u.email = '<verified-owner-email>';
   ```
3. Confirm `SELECT id, full_name, role, is_active FROM public.profiles WHERE role = 'admin';` shows the expected user.
4. Sign out and sign back in on the frontend so `AuthProvider` refreshes the profile role.

---

## 7. Remaining Security & Operational Risks

1. **On-disk `.env.local` not yet updated for cloud `dev`:** Live auth integration cannot run until `.env.local` has the real `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`.
2. **Unresolved project DNS observed earlier:** Previous read-only check showed `abeqqcpnxhcmbzevezac.supabase.co` did not resolve; confirm the exact `VITE_SUPABASE_URL` from your Supabase Dashboard before linking/pushing migrations.
3. **`supabase/config.jsonc` local drift:** Must be aligned (`5173` URLs, min password `8`, confirmations `true`) if local Supabase CLI testing is used, and `config.jsonc` vs `config.toml` reconciled per `DEC-025`.
4. **Route guard placement for `/reset-password` and `/auth/callback`:** Both currently sit inside `<PublicOnlyRoute>` in `src/app/router.jsx` and must be moved outside `<PublicOnlyRoute>` (remaining inside `<AuthLayout>`) so recovery/confirmation sessions are not redirected away prematurely.

---

## 8. Recommended Migration Structure

1. **Migration file (Phase 3, not yet created):** `supabase/migrations/<YYYYMMDDHHMMSS>_profiles_and_auth.sql` containing:
   - `public.profiles` table + constraints
   - `public.set_updated_at()`, `public.handle_new_user()`, `public.is_admin()`, `public.assert_active_user()`, `public.protect_profile_privileged_columns()`
   - `public.admin_set_user_role(UUID, TEXT)` and `public.admin_set_user_active(UUID, BOOLEAN)`
   - Triggers on `auth.users` and `public.profiles`
   - `ENABLE ROW LEVEL SECURITY` + 3 policies (`profiles_select_own`, `profiles_select_admin`, `profiles_update_own`)
   - Explicit `REVOKE ALL` and `GRANT` statements for tables, columns, and functions
2. **Verification test file (Phase 3):** `supabase/tests/profiles_rls.test.js` testing Anonymous, Student A, Student B, and Admin identities.
3. **Leave `supabase/snippets/public.profiles.sql` untouched** (or document it as superseded by the timestamped migration).

---

## 9. Frontend Implementation Readiness

**Verified Architecture Readiness:**
- `src/lib/queryClient.js` and `src/shared/supabaseRegistry.js` (`setSupabaseClient`, `getSupabase`, `resetSupabaseClient`) are in place.
- `eslint.config.js` enforces the `src/shared/` boundary (blocking `@supabase/supabase-js`, browser globals, `import.meta`, and non-relative imports inside `src/shared/`).
- `src/shared/constants/queryKeys.js` (`queryKeys.auth.session`, `queryKeys.auth.profile`), `src/shared/errors.js` (`AppError`, `toAppError`), `src/shared/utils/validators.js`, `src/shared/constants/limits.js` (`PASSWORD_MIN_LENGTH: 8`), `src/stores/uiStore.js`, and `react-hook-form@^7.93.0` are ready.
- `scripts/check-js-only.js` enforces `.js`/`.jsx` only.
- Existing Phase 0–2 public pages, `src/components/ui/` primitives, and `AuthLayout` remain intact.

**Planned Frontend Modules (Not Yet Implemented):**
- `src/lib/supabaseClient.js` (+ minimal re-export update in `src/services/supabase.js`) calling `setSupabaseClient()`
- `src/stores/authStore.js` (Zustand auth/session/profile/recovery state)
- `src/shared/services/authService.js`, `src/shared/services/profileService.js`, `src/shared/hooks/useProfile.js` (using `getSupabase()` only)
- `AuthProvider` (`src/app/providers.jsx`) + `src/hooks/useAuth.js` (session hydration, `onAuthStateChange`, inactive-user & expired-session handling)
- `Signup`, `Login`, `ForgotPassword` (`react-hook-form` + `validators.js`), plus `CheckEmail`, `AuthCallback`, `ResetPassword`
- `ProtectedRoute`, `AdminRoute`, `PublicOnlyRoute`, router adjustment for `/reset-password` & `/auth/callback`, and Logout UI in `Navbar`, `StudentLayout`, `AdminLayout`.

---

## 10. Owner Decisions Still Required

1. **Local `.env.local` & Project URL:** Please confirm why on-disk `.env.local` still shows the 22-character local URL and placeholder key, and update `.env.local` locally with your cloud `dev` `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` (without pasting secrets into chat).
2. **`profiles_update_admin` Policy Scope:** Confirm keeping admin mutations on other users' `role`/`is_active` strictly inside the scoped RPCs (`admin_set_user_role`, `admin_set_user_active`) in Phase 3, rather than adding a broad direct-table `FOR UPDATE` admin RLS policy.
3. **Approval to Proceed:** Authorize creating `supabase/migrations/<timestamp>_profiles_and_auth.sql` (and updating `supabase/config.jsonc` / `config.toml` reconciliation) as the next step.

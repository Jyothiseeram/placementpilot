# Database Schema, Conventions & Security (`docs/DATABASE.md`)

> [!IMPORTANT]
> **Deployment Status:** **APPLIED LOCALLY (Not Deployed to Cloud).**  
> Migrations `20261215180000_profiles_and_auth.sql`, `20261216130000_core_backend_schema.sql`, `20261217120000_aptitude_answer_keys_and_rpc.sql`, `20261217120500_fix_submit_aptitude_greatest.sql`, `20261220120000_harden_aptitude_evaluation.sql`, and `20261220121000_fix_guard_aptitude_attempt_update_order.sql` are applied to the local Supabase PostgreSQL `17.12` stack (`127.0.0.1:54322`), and all 3 pgTAP suites (`97/97` assertions) pass locally. Remote cloud deployment remains untouched.

---

## 1. Migrations Inventory & Conventions

| Migration File | Phase | Status | Summary |
|---|---|---|---|
| [20261215180000_profiles_and_auth.sql](file:///d:/placementpilot/supabase/migrations/20261215180000_profiles_and_auth.sql) | Phase 3 | **Applied locally** | Creates `public.profiles`, auth/timestamp/privileged-column triggers, `is_admin()` & `assert_active_user()`, scoped admin RPCs, RLS policies, and explicit grants. Supersedes draft [public.profiles.sql](file:///d:/placementpilot/supabase/snippets/public.profiles.sql). |
| [20261216130000_core_backend_schema.sql](file:///d:/placementpilot/supabase/migrations/20261216130000_core_backend_schema.sql) | Phase 5 | **Applied locally** | Adds `student_preferences`, `roadmaps`, `roadmap_items`, `student_roadmap_progress`, `questions`, `practice_attempts`, and `bookmarks` with constraints, indexes, minimal triggers, RLS policies, and least-privilege grants. |
| [20261217120000_aptitude_answer_keys_and_rpc.sql](file:///d:/placementpilot/supabase/migrations/20261217120000_aptitude_answer_keys_and_rpc.sql) | Phase 11 | **Applied locally** | Adds RLS-protected `public.aptitude_answer_keys`, revokes authenticated `SELECT` on `questions.answer_explanation`, enforces server-side aptitude scoring via `guard_aptitude_attempt_integrity()`, and defines `submit_aptitude_answer()` & `get_aptitude_question_feedback()` `SECURITY DEFINER` RPCs. |
| [20261217120500_fix_submit_aptitude_greatest.sql](file:///d:/placementpilot/supabase/migrations/20261217120500_fix_submit_aptitude_greatest.sql) | Phase 11 | **Applied locally** | Forward fix replacing `pg_catalog.greatest(...)` with SQL keyword `GREATEST(...)` in `public.submit_aptitude_answer()`. |
| [20261220120000_harden_aptitude_evaluation.sql](file:///d:/placementpilot/supabase/migrations/20261220120000_harden_aptitude_evaluation.sql) | Phase 11 | **Applied locally** | Adds `practice_attempts.is_correct` & `evaluated_at` (`chk_practice_attempts_eval_consistency`), `chk_questions_aptitude_no_answer_keys`, `validate_aptitude_answer_key()` & `guard_aptitude_question_options_with_key()` triggers, advisory lock in `submit_aptitude_answer()`, and draft-bypass prevention in `get_aptitude_question_feedback()`. |
| [20261220121000_fix_guard_aptitude_attempt_update_order.sql](file:///d:/placementpilot/supabase/migrations/20261220121000_fix_guard_aptitude_attempt_update_order.sql) | Phase 11 | **Applied locally** | Forward fix ordering `OLD.evaluated_at` / `OLD.is_correct` immutability checks before `NEW.*` checks in `guard_aptitude_attempt_integrity()`. |

### Established Migration Conventions
1. **Filename Format:** Timestamped UTC files `supabase/migrations/<YYYYMMDDHHMMSS>_<snake_case_description>.sql` generated/managed via Supabase CLI (`v3.4.0`).
2. **Forward-Only Immutability:** Never delete or rewrite migrations that have been committed/applied; add new timestamped migrations for schema changes.
3. **Configuration Source of Truth:** [config.jsonc](file:///d:/placementpilot/supabase/config.jsonc) (`project_id = "placementpilot"`, `db.major_version = 17`, `db.migrations.enabled = true`).
4. **Security Baseline on Every Table & Function:**
   - Enable RLS (`ALTER TABLE ... ENABLE ROW LEVEL SECURITY`) on every `public` table.
   - Start with `REVOKE ALL ON TABLE ... FROM PUBLIC, anon, authenticated;` and grant only explicit minimal privileges (`SELECT`, column-scoped `UPDATE`, etc.).
   - Every function specifies `SET search_path = ''`, explicit `OWNER TO postgres`, schema-qualified object names (`public.*`, `pg_catalog.*`, `auth.uid()`), and explicit `REVOKE ALL` / `GRANT EXECUTE` rules.
   - Triggers/functions are added only where SQL constraints/RLS cannot enforce the invariant (timestamp maintenance, auth signup provisioning, privileged column protection, `roadmaps.item_count` sync, and `completed_at` sync).
5. **Verification Pairing:** Every migration is paired with a transactional pgTAP suite (`BEGIN ... ROLLBACK`) in `supabase/tests/`.

---

## 2. Entity-Relationship Overview

```mermaid
erDiagram
  auth_users ||--|| profiles : "1:1 (CASCADE)"
  profiles ||--o| student_preferences : "1:0..1 (CASCADE)"
  profiles ||--o{ roadmaps : "created_by (SET NULL)"
  profiles ||--o{ questions : "created_by (SET NULL)"
  roadmaps ||--o{ roadmap_items : "1:N (CASCADE)"
  roadmaps ||--o{ student_roadmap_progress : "1:N (CASCADE)"
  roadmap_items ||--o{ student_roadmap_progress : "1:N (CASCADE)"
  profiles ||--o{ student_roadmap_progress : "1:N (CASCADE)"
  profiles ||--o{ practice_attempts : "1:N (CASCADE)"
  questions ||--o{ practice_attempts : "1:N (CASCADE)"
  profiles ||--o{ bookmarks : "1:N (CASCADE)"
  questions ||--o{ bookmarks : "0..N (CASCADE)"
  roadmap_items ||--o{ bookmarks : "0..N (CASCADE)"
```

---

## 3. Schema Design (`public` Tables)

### 3.1 `public.profiles` *(Migration `20261215180000`)*
| Column | Type | Nullable | Default / Constraints |
|---|---|---|---|
| `id` | `UUID` | No | `PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE` |
| `full_name` | `TEXT` | No | `CHECK (char_length(btrim(full_name)) > 0)` |
| `college_name` | `TEXT` | Yes | Optional at signup |
| `graduation_year` | `INTEGER` | Yes | `CHECK (graduation_year IS NULL OR (graduation_year BETWEEN 1990 AND 2100))` |
| `role` | `TEXT` | No | `'student'`, `CHECK (role IN ('student', 'admin'))` |
| `branch` | `TEXT` | Yes | — |
| `avatar_url` | `TEXT` | Yes | — |
| `is_active` | `BOOLEAN` | No | `true` |
| `created_at` | `TIMESTAMPTZ` | No | `now()` |
| `updated_at` | `TIMESTAMPTZ` | No | `now()` |

- **Indexes:** `idx_profiles_role (role)`, `idx_profiles_role_active (role, is_active)`.

### 3.2 `public.student_preferences` *(Migration `20261216130000`)*
| Column | Type | Nullable | Default / Constraints |
|---|---|---|---|
| `user_id` | `UUID` | No | `PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE` |
| `target_role` | `TEXT` | Yes | `CHECK (target_role IS NULL OR char_length(btrim(target_role)) BETWEEN 1 AND 100)` |
| `target_graduation_month` | `SMALLINT` | Yes | `CHECK (target_graduation_month IS NULL OR target_graduation_month BETWEEN 1 AND 12)` |
| `preferred_domains` | `TEXT[]` | No | `'{}'`, `CHECK (preferred_domains <@ ARRAY['coding','aptitude','technical','hr','system-design']::TEXT[])` |
| `daily_study_minutes` | `INTEGER` | No | `60`, `CHECK (daily_study_minutes BETWEEN 10 AND 720)` |
| `onboarding_completed` | `BOOLEAN` | No | `false` |
| `created_at` / `updated_at` | `TIMESTAMPTZ` | No | `now()` |

- **Indexes:** `idx_student_preferences_onboarding (onboarding_completed)`.

### 3.3 `public.roadmaps` & `public.roadmap_items` *(Migration `20261216130000`)*
- **`public.roadmaps`**:
  - `id UUID PRIMARY KEY DEFAULT gen_random_uuid()`, `slug TEXT NOT NULL UNIQUE` (`^[a-z0-9]+(?:-[a-z0-9]+)*$`), `title TEXT NOT NULL`, `description TEXT NOT NULL DEFAULT ''`, `domain` (`coding` | `aptitude` | `technical` | `hr` | `system-design`), `target_role`, `difficulty` (`easy` | `medium` | `hard`, default `'easy'`), `duration_weeks` (`1..104`), `item_count INTEGER NOT NULL DEFAULT 0 CHECK (item_count >= 0)`, `is_published BOOLEAN NOT NULL DEFAULT false`, `created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL`, `created_at`, `updated_at`.
  - **Indexes:** `idx_roadmaps_published_domain (is_published, domain, difficulty)`, partial `idx_roadmaps_created_by (created_by) WHERE created_by IS NOT NULL`.
- **`public.roadmap_items`**:
  - `id UUID PRIMARY KEY DEFAULT gen_random_uuid()`, `roadmap_id UUID NOT NULL REFERENCES public.roadmaps(id) ON DELETE CASCADE`, `title`, `description`, `domain`, `difficulty`, `estimated_minutes` (`1..1200`, default `30`), `sort_order` (`>= 0`), `resource_url` (`^https?://` when non-null), `created_at`, `updated_at`.
  - **Constraints & Indexes:** `UNIQUE (roadmap_id, sort_order)`, `UNIQUE (id, roadmap_id)` (supports composite FK validation), `idx_roadmap_items_roadmap_order (roadmap_id, sort_order)`.

### 3.4 `public.student_roadmap_progress` *(Migration `20261216130000`)*
- `id UUID PRIMARY KEY DEFAULT gen_random_uuid()`, `user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE`, `roadmap_id UUID NOT NULL REFERENCES public.roadmaps(id) ON DELETE CASCADE`, `roadmap_item_id UUID NOT NULL`, `status` (`not_started` | `in_progress` | `completed`, default `'not_started'`), `notes`, `completed_at`, `created_at`, `updated_at`.
- **Constraints & Indexes:**
  - Composite FK `(roadmap_item_id, roadmap_id) REFERENCES public.roadmap_items(id, roadmap_id) ON DELETE CASCADE` (guarantees `roadmap_id` matches the item's parent roadmap without a trigger).
  - `UNIQUE (user_id, roadmap_item_id)`.
  - `idx_student_roadmap_progress_user_roadmap (user_id, roadmap_id, status)`.

### 3.5 `public.questions` & `public.practice_attempts` *(Migration `20261216130000`)*
- **`public.questions`**:
  - `id UUID PRIMARY KEY DEFAULT gen_random_uuid()`, `slug TEXT NOT NULL UNIQUE`, `title`, `prompt`, `domain`, `difficulty`, `company_tag`, `options JSONB`, `answer_explanation`, `is_published BOOLEAN NOT NULL DEFAULT false`, `created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL`, `created_at`, `updated_at`.
  - **Indexes:** `idx_questions_published_domain_diff (is_published, domain, difficulty)`, partial `idx_questions_company_tag (company_tag) WHERE company_tag IS NOT NULL`.
- **`public.practice_attempts`**:
  - `id UUID PRIMARY KEY DEFAULT gen_random_uuid()`, `user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE`, `question_id UUID NOT NULL REFERENCES public.questions(id) ON DELETE CASCADE`, `status` (`attempted` | `solved` | `reviewed`, default `'attempted'`), `score SMALLINT CHECK (score IS NULL OR score BETWEEN 0 AND 100)`, `is_correct BOOLEAN DEFAULT NULL`, `evaluated_at TIMESTAMPTZ DEFAULT NULL`, `time_spent_seconds INTEGER NOT NULL DEFAULT 0 CHECK (time_spent_seconds >= 0)`, `submitted_answer TEXT`, `created_at`, `updated_at`.
  - **Constraints & Indexes:** `chk_practice_attempts_eval_consistency` (verified evaluations require `is_correct` + `evaluated_at` paired with `solved`/`100` or `attempted`/`0`; drafts keep both `NULL`), `idx_practice_attempts_user_created (user_id, created_at DESC)`, `idx_practice_attempts_user_question (user_id, question_id)`, partial `idx_practice_attempts_user_question_eval (user_id, question_id, evaluated_at DESC) WHERE evaluated_at IS NOT NULL`.
- **`public.aptitude_answer_keys`** *(Migrations `20261217120000`, `20261220120000`)*:
  - `question_id UUID PRIMARY KEY REFERENCES public.questions(id) ON DELETE CASCADE`, `correct_option_id TEXT NOT NULL CHECK (char_length(btrim(correct_option_id)) BETWEEN 1 AND 40)`, `explanation TEXT NOT NULL DEFAULT ''`, `created_at`, `updated_at`.
  - Trigger `trg_aptitude_answer_keys_validate_option` verifies `question_id` belongs to `domain = 'aptitude'` and `correct_option_id` matches a choice ID in `questions.options`; `trg_questions_guard_aptitude_key` prevents orphaning an existing key when updating `questions.options`.

### 3.6 `public.bookmarks` *(Migration `20261216130000`)*
- `id UUID PRIMARY KEY DEFAULT gen_random_uuid()`, `user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE`, `target_type` (`question` | `roadmap_item`), `question_id UUID REFERENCES public.questions(id) ON DELETE CASCADE`, `roadmap_item_id UUID REFERENCES public.roadmap_items(id) ON DELETE CASCADE`, `private_note TEXT`, `created_at`, `updated_at`.
- **Constraints & Indexes:**
  - `chk_bookmarks_exactly_one_target`: enforces polymorphic exclusivity (`question` XOR `roadmap_item`).
  - Partial unique indexes: `uq_bookmarks_user_question (user_id, question_id) WHERE question_id IS NOT NULL` and `uq_bookmarks_user_roadmap_item (user_id, roadmap_item_id) WHERE roadmap_item_id IS NOT NULL`.
  - `idx_bookmarks_user_created (user_id, created_at DESC)`.

---

## 4. Functions & Triggers

| Object | Mode & `search_path` | Purpose & Why Necessary |
|---|---|---|
| `public.set_updated_at()` | `SECURITY INVOKER`, `''` | Shared `BEFORE UPDATE` trigger maintaining `updated_at := pg_catalog.now()` across `profiles`, `student_preferences`, `roadmaps`, `roadmap_items`, `student_roadmap_progress`, `questions`, `practice_attempts`, and `bookmarks`. |
| `public.handle_new_user()` | `SECURITY DEFINER`, `''` | `AFTER INSERT ON auth.users` trigger provisioning `public.profiles` with forced `'student'` role and `is_active = true`. |
| `public.is_admin()` / `public.assert_active_user()` | `STABLE SECURITY DEFINER`, `''` | RLS helpers bypassing table RLS recursion cleanly (`OWNER TO postgres`). |
| `public.protect_profile_privileged_columns()` | `SECURITY INVOKER`, `''` | Blocks `id`, `role`, and `is_active` tampering on `public.profiles` independently of column grants. |
| `public.admin_set_user_role` / `public.admin_set_user_active` | `SECURITY DEFINER`, `''` | Scoped admin RPCs with `is_admin()` and self-modification guards. |
| `public.sync_roadmap_item_count()` | `SECURITY DEFINER`, `''` | `AFTER INSERT OR DELETE OR UPDATE OF roadmap_id ON public.roadmap_items`; keeps `roadmaps.item_count` consistent even when `anon`/`authenticated` lack `UPDATE` on `roadmaps`. |
| `public.sync_progress_completed_at()` | `SECURITY INVOKER`, `''` | `BEFORE INSERT OR UPDATE OF status ON public.student_roadmap_progress`; automatically timestamps `completed_at` when `'completed'` and clears it otherwise. |

---

## 5. Security Architecture (RLS & Least-Privilege Grants)

1. **Default-Deny Privileges:** Every table revokes all privileges from `PUBLIC`, `anon`, and `authenticated` before granting exact table/column permissions.
2. **Column-Level Immutability:**
   - `public.profiles`: `authenticated` can update only `(full_name, college_name, graduation_year, branch, avatar_url)`.
   - `public.student_preferences`: `authenticated` can update only `(target_role, target_graduation_month, preferred_domains, daily_study_minutes, onboarding_completed)`.
   - `public.student_roadmap_progress`: `authenticated` can update only `(status, notes)` (cannot rewrite `user_id`, `roadmap_id`, `roadmap_item_id`, or `completed_at`).
   - `public.practice_attempts`: `authenticated` can update only `(status, score, time_spent_seconds, submitted_answer)`.
   - `public.bookmarks`: `authenticated` can update only `(private_note)`.
3. **Active-Account & Draft Isolation:**
   - All student writes (`INSERT` / `UPDATE` / `DELETE`) and `questions` reads require `public.assert_active_user()`.
   - Students can record progress, attempts, and bookmarks only against `is_published = true` roadmaps/questions (`WITH CHECK` enforces parent publication state).
   - `anon` can read only published `roadmaps` and their `roadmap_items`; `questions` and all student tables are denied to `anon`.
   - Admins (`public.is_admin()`) can manage `roadmaps`, `roadmap_items`, and `questions` (including drafts) and read student records for support/moderation.

---

## 6. Local Configuration & Validation Status

- **CLI & Stack:** Supabase CLI `3.4.0` (cached locally), Docker Postgres `17.12` running on `127.0.0.1:54322`, API/Kong on `127.0.0.1:54321`, Studio on `127.0.0.1:54323`, Mailpit on `127.0.0.1:54324`.
- **Reconciliation Completed (Phase 5.1 / 5.2):** Legacy untracked objects were backed up (`supabase/.temp/`) and cleaned before applying `20261215180000` and `20261216130000` cleanly (`supabase migration list --local` confirms both applied). `db.seed.enabled` is set to `false` in [config.jsonc](file:///d:/placementpilot/supabase/config.jsonc).
- **Local Data Note (Phase 7 Audit):** Curriculum & activity tables (`roadmaps`, `roadmap_items`, `student_roadmap_progress`, `questions`, `practice_attempts`, `bookmarks`, `student_preferences`) currently contain `0` seeded rows locally.
- **Environment:** `.env.local` is git-ignored and configured to point exclusively to `http://127.0.0.1:54321` with the local publishable key.

---

## 7. Security Test Coverage

- [profiles_and_auth.test.sql](file:///d:/placementpilot/supabase/tests/profiles_and_auth.test.sql) (`44` pgTAP assertions — **PASS locally**).
- [core_backend_schema.test.sql](file:///d:/placementpilot/supabase/tests/core_backend_schema.test.sql) (`24` pgTAP assertions — **PASS locally**):
  - `roadmaps.item_count` trigger increment/decrement.
  - `anon` read-only access to published `roadmaps`/`roadmap_items` and denial on `questions`, `student_preferences`, `practice_attempts`, and `bookmarks`.
  - Student self-access, `completed_at` trigger automation, unpublished-target rejection, polymorphic bookmark constraint, column-grant immutability, and cross-student isolation.
  - Admin read access to draft items.
- [aptitude_evaluation.test.sql](file:///d:/placementpilot/supabase/tests/aptitude_evaluation.test.sql) (`29` pgTAP assertions — **PASS locally**, `97/97` total assertions):
  - Verifies `chk_questions_aptitude_no_answer_keys`, `validate_aptitude_answer_key()`, and that `anon` and students cannot query `aptitude_answer_keys` or `questions.answer_explanation`.
  - Verifies students cannot forge `solved`/`score`/`is_correct`/`evaluated_at`, mutate verified aptitude attempts, or use unverified draft records to bypass `get_aptitude_question_feedback()`.
  - Verifies `submit_aptitude_answer()` validates active user, published aptitude domain, valid choices, clamps negative elapsed time, grades atomically, and enforces per-user ownership and isolation on `practice_attempts` and `get_aptitude_question_feedback()`.
- **Roadmap Curriculum & Company Integration Migrations:**
  - `20261224120000_roadmap_topics_and_curriculum.sql`: Extends `roadmap_items` (`slug`, `category`, `learning_objectives`, `learning_content`, `canonical_skill_id`) and `questions` (`roadmap_item_id`, `canonical_skill_id`), seeds shared Aptitude (22 topics, 22 MCQs) and Technical (35 topics, 18 conceptual Q&As) roadmaps + 6 coding problems, and adds 6 canonical skills.
  - `20261224120500_grant_question_topic_columns.sql`: Grants column-level `SELECT (roadmap_item_id, canonical_skill_id)` on `public.questions` to `authenticated` while keeping `answer_explanation` restricted.
  - `20261224150000_company_applications_dedup_and_uniqueness.sql`: Safely consolidates duplicate `company_applications` rows preserving the most complete record and adds concurrency-safe unique index `uq_company_applications_user_identity`.
- [roadmap_curriculum_integration.test.sql](file:///d:/placementpilot/supabase/tests/roadmap_curriculum_integration.test.sql) (`14` pgTAP assertions — **PASS locally**, `206/206` total across all 7 pgTAP files): verifies seeded Aptitude/Technical topic counts, `questions.answer_explanation` column protection, `student_roadmap_progress` ownership/isolation, and cross-company shared skill references.

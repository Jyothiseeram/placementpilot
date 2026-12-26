# Architecture and Project Decisions (`docs/DECISIONS.md`)

Recorded decisions starting from Blueprint Section 37 and Phase 0 audit findings. Updates are append-only by date/phase.

---

## 1. Blueprint Defaults Adopted at Baseline (Section 37)

| ID | Date | Phase | Topic | Decision | Status | Requires Owner Approval Later? |
|---|---|---|---|---|---|---|
| DEC-001 | 2026-11-29 | 0 | Bundler | Keep existing Vite (`vite` v8.3.8) | Adopted | Only if not Vite (verified Vite) |
| DEC-002 | 2026-11-29 | 0 | CSS approach | Follow existing CSS convention (`index.css`, `App.css`, per-component/page CSS) plus `tokens.css` in Phase 1 | Adopted | No |
| DEC-003 | 2026-11-29 | 0 | Component library | None; build Section 14.6 design system in `src/components/ui/` | Adopted | Ask before adding any UI kit |
| DEC-004 | 2026-11-29 | 0 | Routing | `react-router-dom` (v7.18.6 installed) with lazy routes added in Phase 1/2 | Adopted | No |
| DEC-005 | 2026-11-29 | 0 | Language policy | Plain JavaScript (`.js`) and JSX (`.jsx`) only; JSDoc typedefs in `src/shared/types/entities.js`; no TypeScript | Adopted | No (binding rule) |
| DEC-006 | 2026-11-29 | 0 | Supabase environment | Cloud `dev` project with Supabase CLI migrations (no local Docker stack required) | Adopted | Ask only if Docker is preferred |
| DEC-007 | 2026-11-29 | 0 | Role model | `profiles.role` | Adopted | No |
| DEC-008 | 2026-11-29 | 0 | Public roadmap preview | Published roadmap summaries visible to anonymous users | Adopted | No (owner may veto) |
| DEC-009 | 2026-11-29 | 0 | Avatar storage bucket | Public read | Adopted | No |
| DEC-010 | 2026-11-29 | 0 | Shared code location | `src/shared/` created from Phase 1 (Section 14.2.1), relative imports only | Adopted | No |
| DEC-011 | 2026-11-29 | 0 | Forms and validation | `react-hook-form` with built-in validation rules; no `zod` or resolvers | Adopted | No |
| DEC-012 | 2026-11-29 | 0 | Toasts and icons | `sonner` (Phase 1) and `lucide-react` (v1.80.0 already installed) | Adopted | No |
| DEC-013 | 2026-11-29 | 0 | Markdown rendering | `react-markdown` only, no raw HTML | Adopted | No |
| DEC-014 | 2026-11-29 | 0 | Charts | `recharts` on web; simple native bars on mobile | Adopted | No |
| DEC-015 | 2026-11-29 | 0 | Date and number formatting | Native `Intl` helpers; no date library | Adopted | No |
| DEC-016 | 2026-11-29 | 0 | Resume PDF export | Browser print with print stylesheet | Adopted | Ask before adding a PDF library |
| DEC-017 | 2026-11-29 | 0 | CSV vs JSON imports | Prefer JSON import in Phase 14; keep dependencies minimal | Adopted | No |
| DEC-018 | 2026-11-29 | 0 | Relocating existing files | Not allowed without per-file owner approval; keep all pre-existing files in place and add new Section 23 folders around them | Adopted | **Yes**, per file |
| DEC-019 | 2026-11-29 | 0 | Coding practice delivery | Phase 7A / 10A (without code execution) first; Phase 7B / 10B (Judge0 behind `_shared/judge.js`, Python/JS/C++/Java) only after owner approval | Phase 10A approved; 10B pending | **Yes** before 10B (paid/cost) |
| DEC-020 | 2026-11-29 | 0 | Mock interview format | Phase 12A self-assessed first; Phase 12B AI feedback only after owner chooses provider and approves cost | Pending 12B | **Yes** before 12B |
| DEC-021 | 2026-11-29 | 0 | Hosting & SMTP (Phase 16) | Vercel + Resend or Brevo free tier | Pending 16 | **Yes** at Phase 16 (domain, plan, sender domain) |
| DEC-022 | 2026-11-29 | 0 | Security & monitoring (Phase 15+) | Sentry free tier, Cloudflare Turnstile before launch, TOTP MFA for admins (`aal2` inside `is_admin()` optional) | Pending 15 | **Yes** (`aal2` policy, owner accounts) |
| DEC-023 | 2026-11-29 | 0 | Mobile repo layout & release (Phase 17–18) | Option A (`mobile/` folder), view-only coding unless 7B live, 14-day Backend Stability Gate (min 7) | Pending Gate | **Yes** (layout confirmation, gate sign-off, iOS scope) |

---

## 2. Phase 0 Audit Decisions

| ID | Date | Phase | Topic | Decision & Rationale | Status |
|---|---|---|---|---|---|
| DEC-024 | 2026-11-29 | 0 | Pre-existing `src/services/supabase.js` and `src/routes/AppRoutes.jsx` preservation | Keep both files in place during Phase 0. Phase 1/3 will reconcile `src/app/router.jsx` and `src/lib/supabaseClient.js` either by wrapping/re-exporting or updating imports cleanly with minimal diffs and owner-approved preservation notes. | Proposed for Phase 1 & 3 |
| DEC-025 | 2026-11-29 | 0 | Pre-existing `supabase/` local artifacts (`config.jsonc`, `snippets/public.profiles.sql`) | Keep untouched in Phase 0. Phase 3 (`npx supabase init` / cloud `dev` linking) will reconcile `config.jsonc` vs `config.toml` and convert/move schema definitions into timestamped `supabase/migrations/*.sql` files with explicit RLS and grants. | Proposed for Phase 3 |
| DEC-026 | 2026-11-29 | 0 | Stray 0-byte root files (`cd`, `common`, `dir`) and empty `assets/` directory | Preserve untouched in Phase 0 (`baseline-pre-blueprint` commit) per preservation rules; flag for owner approval to remove in a clean maintenance commit after Phase 0 sign-off. | Flagged for owner |
| DEC-027 | 2026-11-29 | 0 | Node version pinning (`.nvmrc`) | Omit `.nvmrc` in Phase 0 because `package.json` specifies no `engines` constraint and the project builds/lints cleanly on Node LTS (`v26.13.1`). | Adopted |
| DEC-028 | 2026-11-29 | 0 | Windows Git `core.autocrlf` | Local environment currently has `core.autocrlf=true`, which conflicts with `.gitattributes` (`* text=auto eol=lf`). Added `.gitattributes` in Phase 0 and recommend owner sets `git config --global core.autocrlf false` per Section 24.2 Step 2. | Documented |

---

## 3. Phase 1 Decisions

| ID | Date | Phase | Topic | Decision & Rationale | Status |
|---|---|---|---|---|---|
| DEC-029 | 2026-11-29 | 1 | `react/no-danger` enforcement without extra dependency | Enforced `dangerouslySetInnerHTML` prohibition via ESLint's built-in `no-restricted-syntax` rule (`JSXAttribute[name.name="dangerouslySetInnerHTML"]`) instead of installing `eslint-plugin-react` outside the Phase 1 approved package list. | Adopted |
| DEC-030 | 2026-11-29 | 1 | `PublicLayout` and `AppRoutes` preservation | Preserved `src/layouts/PublicLayout.jsx` and `src/routes/AppRoutes.jsx` at their baseline paths; `src/components/layout/PublicLayout.jsx` re-exports `../../layouts/PublicLayout.jsx`, and `src/routes/AppRoutes.jsx` delegates to `src/app/router.jsx`. | Adopted |
| DEC-031 | 2026-11-29 | 1 | `.pp-*` class namespace for new UI primitives | Scoped all new `src/components/ui/`, `src/components/common/`, and layout shell classes under `.pp-*` and loaded `src/styles/tokens.css` before `src/index.css` so existing landing/signup styles remain 100% unchanged. | Adopted |
| DEC-032 | 2026-11-29 | 1 | Supporting `/signup` alongside `/register` | Mounted `Signup.jsx` on both `/register` (preserving existing Navbar/Home links) and `/signup` (matching Section 23 / Phase 1 verification routes). | Adopted |
| DEC-033 | 2026-12-05 | 1 | Owner-approved root and `@types/*` cleanup | Removed zero-byte root files (`cd`, `common`, `dir`), empty `assets/` directory, and `@types/react` + `@types/react-dom` devDependencies per owner approval and Section 12 JS-only rules. | Adopted |

---

## 4. Phase 10A Decisions

| ID | Date | Phase | Topic | Decision & Rationale | Status |
|---|---|---|---|---|---|
| DEC-034 | 2026-12-17 | 10A | Coding Practice without live code execution (`Phase 10A` / `10B` split) | Per owner approval of Option A (updating `DEC-019`): deliver `/app/practice/coding` and `/app/practice/coding/:slug` using a zero-dependency accessible code editor (no Monaco), existing `questions` (`domain = 'coding'`) and `practice_attempts` tables (no new migrations), and honest `"Execution provider not configured"` states instead of simulated verdicts. Live Judge0 execution, RLS-restricted `coding_test_cases` migration, and Edge Function `judge-submit` are deferred to **Phase 10B** pending explicit owner approval of execution infrastructure. | Adopted |

---

## 5. Phase 11 Decisions

| ID | Date | Phase | Topic | Decision & Rationale | Status |
|---|---|---|---|---|---|
| DEC-035 | 2026-12-17 | 11 | Protected `aptitude_answer_keys` + `SECURITY DEFINER` grading RPC (`Option 1`) | Because `questions_select_published` granted authenticated students `SELECT` on all columns of `public.questions`, client-side grading would leak answer keys and explanations before submission. Per owner-approved Option 1: created `public.aptitude_answer_keys` (admin-only RLS), revoked authenticated `SELECT` on `questions.answer_explanation`, added `guard_aptitude_attempt_integrity()` trigger, and exposed `submit_aptitude_answer()` and `get_aptitude_question_feedback()` PostgreSQL `SECURITY DEFINER` RPCs (`SET search_path = ''`, `OWNER TO postgres`). | Adopted |
| DEC-036 | 2026-12-20 | 11 | Verified evaluation columns (`is_correct`, `evaluated_at`) on `practice_attempts` | Because `practice_attempts.status = 'attempted'` is shared by unverified coding drafts (`score IS NULL`) and evaluated incorrect aptitude attempts (`score = 0`), added nullable `is_correct BOOLEAN` and `evaluated_at TIMESTAMPTZ` columns (`chk_practice_attempts_eval_consistency`) set exclusively inside `submit_aptitude_answer()`. This prevents draft-record bypasses of `get_aptitude_question_feedback()`, protects evaluated attempts against client `UPDATE` tampering, and isolates unique solved aptitude counts cleanly from repeated attempts. | Adopted |

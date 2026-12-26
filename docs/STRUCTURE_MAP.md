# Project Structure Map (`docs/STRUCTURE_MAP.md`)

Maps every target path in Blueprint **Section 23** to the actual location in `D:\placementpilot` as of Phase 0.  
**Rule (Section 36.2 Rule 23):** Pre-existing files keep their current locations and names unless the owner explicitly approves a `git mv` relocation. New folders are added around what exists.

---

## Root Files & Folders

| Section 23 Target | Actual Existing Path | Status | Notes |
|---|---|---|---|
| `.github/workflows/ci.yml` | — | New (Phase 15) | CI workflow (`npm ci`, lint, test, check:js-only, build) |
| `docs/` | `docs/` | Created in Phase 0 | Audit, status, decisions, rules, structure map, baseline screenshots |
| `docs/baseline/` | `docs/baseline/` | Created in Phase 0 | 9 baseline PNG screenshots (`home`, `register`, `login` at `360`, `768`, `1280` px) |
| `public/` | `public/` (`favicon.svg`, `icons.svg`) | Existing | Keep in place; `robots.txt` added in Phase 16 |
| `scripts/` | `scripts/check-js-only.js` | Created in Phase 1 | `check-js-only.js` (Phase 1); `sync-shared.js` (Phase 17) |
| `tests/` | `tests/setup.js` | Created in Phase 1 | Test setup (`@testing-library/jest-dom/vitest`) |
| `.env.example` | `.env.example` | Created in Phase 0 | Empty `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` |
| `.env.local` | `.env.local` | Existing (git-ignored) | Contains placeholder local values (`http://127.0.0.1...`, `your_local_publi...`) |
| `.gitignore` | `.gitignore` | Existing (updated Phase 0) | Ensures `node_modules`, `dist`, `.env*`, `!.env.example`, `.DS_Store`, `supabase/.temp`, `supabase/.branches` are ignored |
| `.gitattributes` | `.gitattributes` | Created in Phase 0 | `* text=auto eol=lf` |
| `.nvmrc` | — | Omitted (Phase 0) | Not needed; `package.json` has no `engines` requirement |
| `eslint.config.js` | `eslint.config.js` | Existing | Flat ESLint config for `**/*.{js,jsx}` |
| `vite.config.js` | `vite.config.js` | Created in Phase 1 | Configures `@vitejs/plugin-react` and Vitest (`jsdom`, `tests/setup.js`) |
| `index.html` | `index.html` | Existing | Loads `/src/main.jsx` (note: contains duplicate viewport meta tag) |
| `package.json` | `package.json` | Existing | Scripts: `dev`, `build`, `lint`, `preview` |
| `package-lock.json` | `package.json` / `package-lock.json` | Existing | Lock file present |
| `README.md` | `README.md` | Existing (updated Phase 0) | Updated from Vite template README to document setup & `docs/` |
| `vercel.json` | — | New (Phase 16) | SPA rewrite & headers |
| *(Stray root items)* | `assets/` (empty), `cd` (0B), `common` (0B), `dir` (0B) | Removed (2026-12-05) | Preserved in `baseline-pre-blueprint`; removed with owner approval during Phase 1 finalization |

---

## `src/` Mapping

| Section 23 Target | Actual Existing Path | Status | Notes |
|---|---|---|---|
| `src/main.jsx` | `src/main.jsx` | Existing | Mounts `<App />` into `#root`; imports `index.css` and `App.css` |
| `src/App.jsx` | `src/App.jsx` | Existing | Wraps `<AppRoutes />` in `<div className="app">` |
| `src/app/` (`providers.jsx`, `router.jsx`, `routes.js`, `guards/`) | `src/app/` + `src/routes/AppRoutes.jsx` | Created in Phase 1 (existing preserved) | `src/app/` holds providers, lazy router, routes, and pass-through guards; `src/routes/AppRoutes.jsx` delegates to `AppRouter`. |
| `src/shared/` | `src/shared/` | Created in Phase 1 | Platform-neutral code (`supabaseRegistry.js`, `errors.js`, `services/`, `hooks/`, `constants/`, `utils/`, `types/entities.js`) |
| `src/lib/` (`supabaseClient.js`, `queryClient.js`, etc.) | `src/lib/queryClient.js` + `src/services/supabase.js` | Partial (`queryClient.js` Phase 1) | `queryClient.js` created in Phase 1; `supabaseClient.js` + `setSupabaseClient` wiring happens in Phase 3. |
| `src/hooks/` | `src/hooks/` (`useAuth.js`, `useDebounce.js`, `useMediaQuery.js`, `usePageTitle.js`) | Created in Phase 1 | Web-only browser hooks |
| `src/stores/` | `src/stores/uiStore.js` | Created in Phase 1 | Zustand UI store (`authStore.js` Phase 3, `practiceStore.js` Phase 7) |
| `src/data/` | `src/data/sampleRoadmaps.js` | Created in Phase 2 | `sampleRoadmaps.js` (4 static sample roadmaps; deleted in Phase 6) |
| `src/components/ui/` | `src/components/ui/` | Created in Phase 1 | All 21 Section 14.6 design system primitives + co-located CSS |
| `src/components/common/` | `src/components/common/` | Populated in Phase 1 | `ErrorBoundary`, `ComingSoon`, `PageLoader`, `EmptyState`, `ErrorState` |
| `src/components/layout/` | `src/components/layout/` + `src/layouts/PublicLayout.jsx` | Created in Phase 1 (existing preserved) | `PublicLayout.jsx` in `src/components/layout/` re-exports `src/layouts/PublicLayout.jsx`; `AuthLayout`, `StudentLayout`, `AdminLayout` added in `src/components/layout/`. |
| `src/components/landing/` | `src/components/landing/` + hero inside `Home.jsx` | Created in Phase 2 | Preserved Hero, DashboardPreviewCard, and FloatingCard in `Home.jsx`; added `ProblemSection`, `FeaturesGrid`, `HowItWorksSection`, `RoadmapPreviewSection`, `ReadinessPreviewSection`, `CtaSection`, `landingData.js`, and `LandingSections.css`. |
| `src/components/{dashboard,roadmap,practice,...}/` | — | New (Phases 4–14) | Feature-domain components |
| `src/pages/public/` | `src/pages/public/{Home,Features,Roadmaps,RoadmapPreview,About,NotFound}.jsx` | Updated in Phase 2 | `Home`, `Features`, `Roadmaps`, `RoadmapPreview`, `About`, `NotFound` implemented; `Terms` & `Privacy` added in Phase 16. |
| `src/pages/public/Practice.jsx` (target) | `src/pages/student/Practice.jsx` | Updated in Phase 2 (path preserved) | Kept in `src/pages/student/Practice.jsx` per preservation rule; implements the public Practice marketing page for `/practice`. |
| `src/pages/auth/` | `src/pages/auth/{Signup,Login,ForgotPassword}.jsx` + `Signup.css` | Updated in Phase 2 (UI only) | `Signup`, `Login`, and `ForgotPassword` UI shells with inline validation and password toggles; Supabase auth wiring starts in Phase 3. |
| `src/pages/student/` | `src/pages/student/Practice.jsx` | Existing (1 stub) | Remaining student pages new in Phases 4–13 |
| `src/pages/admin/` | — | New (Phase 14) | Admin pages |
| `src/styles/` | `src/styles/tokens.css`, `src/index.css`, `src/App.css`, plus `Navbar.css`, `Home.css`, `Signup.css` | Created `tokens.css` (existing preserved) | `src/styles/tokens.css` added in Phase 1 and imported before `index.css`; pre-existing stylesheets preserved untouched. |
| `src/assets/` | `src/assets/` (`hero.png`, `react.svg`, `vite.svg`) | Existing (extra folder) | Contains image/SVG assets from initial Vite/landing setup |

---

## `supabase/` & `mobile/` Mapping

| Section 23 Target | Actual Existing Path | Status | Notes |
|---|---|---|---|
| `supabase/config.toml` | `supabase/config.jsonc` | Reconciled (Phase 3) | Authoritative CLI v3.4.0 JSONC config updated for dev Auth (`localhost:5173`, redirects, min password `8`, confirmations `true`). |
| `supabase/migrations/` | `supabase/migrations/20261215180000_profiles_and_auth.sql` | Created locally (Phase 3, not applied) | Supersedes draft `supabase/snippets/public.profiles.sql` with RLS, triggers, helpers, scoped admin RPCs, and explicit grants. |
| `supabase/seed.sql`, `seed-data/`, `tests/`, `functions/` | `supabase/tests/profiles_and_auth.test.sql` + pending Phases 3–15 | Partial (`profiles_and_auth.test.sql` Phase 3, not executed) | pgTAP RLS & auth trigger tests created locally; functions/seed pending later steps/phases. |
| `mobile/` | — | New (Phase 17) | Blocked until Phase 16 + Backend Stability Gate (Section 26) pass |

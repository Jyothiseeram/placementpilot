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
| `scripts/` | — | New (Phase 1 / 17) | `check-js-only.js` (Phase 1), `sync-shared.js` (Phase 17) |
| `tests/` | — | New (Phase 1) | Test setup and shared fixtures only |
| `.env.example` | `.env.example` | Created in Phase 0 | Empty `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` |
| `.env.local` | `.env.local` | Existing (git-ignored) | Contains placeholder local values (`http://127.0.0.1...`, `your_local_publi...`) |
| `.gitignore` | `.gitignore` | Existing (updated Phase 0) | Ensures `node_modules`, `dist`, `.env*`, `!.env.example`, `.DS_Store`, `supabase/.temp`, `supabase/.branches` are ignored |
| `.gitattributes` | `.gitattributes` | Created in Phase 0 | `* text=auto eol=lf` |
| `.nvmrc` | — | Omitted (Phase 0) | Not needed; `package.json` has no `engines` requirement |
| `eslint.config.js` | `eslint.config.js` | Existing | Flat ESLint config for `**/*.{js,jsx}` |
| `vite.config.js` | — | New (Phase 1) | Not present yet; Vite v8 runs with default React/Rolldown behavior |
| `index.html` | `index.html` | Existing | Loads `/src/main.jsx` (note: contains duplicate viewport meta tag) |
| `package.json` | `package.json` | Existing | Scripts: `dev`, `build`, `lint`, `preview` |
| `package-lock.json` | `package.json` / `package-lock.json` | Existing | Lock file present |
| `README.md` | `README.md` | Existing (updated Phase 0) | Updated from Vite template README to document setup & `docs/` |
| `vercel.json` | — | New (Phase 16) | SPA rewrite & headers |
| *(Stray root items)* | `assets/` (empty), `cd` (0B), `common` (0B), `dir` (0B) | Existing (unplanned) | Preserved in baseline; flagged for owner cleanup approval |

---

## `src/` Mapping

| Section 23 Target | Actual Existing Path | Status | Notes |
|---|---|---|---|
| `src/main.jsx` | `src/main.jsx` | Existing | Mounts `<App />` into `#root`; imports `index.css` and `App.css` |
| `src/App.jsx` | `src/App.jsx` | Existing | Wraps `<AppRoutes />` in `<div className="app">` |
| `src/app/` (`providers.jsx`, `router.jsx`, `routes.js`, `guards/`) | `src/routes/AppRoutes.jsx` | Partial / Reconcile in Phase 1 | Currently `AppRoutes.jsx` defines routes (`/`, `/register`, `/login`). Add `src/app/` around it or bridge cleanly in Phase 1. |
| `src/shared/` | — | New (Phase 1) | Platform-neutral code (`supabaseRegistry.js`, `errors.js`, `services/`, `hooks/`, `constants/`, `utils/`, `types/entities.js`) |
| `src/lib/` (`supabaseClient.js`, `queryClient.js`, etc.) | `src/services/supabase.js` | Partial / Reconcile in Phase 1 & 3 | `src/services/supabase.js` creates the Supabase client from `VITE_SUPABASE_*`. Keep in place until Phase 1/3 reconciles it with `src/lib/supabaseClient.js` and `src/shared/supabaseRegistry.js`. |
| `src/hooks/` | — | New (Phase 1) | Web-only hooks (`useAuth.js`, `useDebounce.js`, etc.) |
| `src/stores/` | — | New (Phase 1) | Zustand stores (`authStore.js`, `uiStore.js`, `practiceStore.js`) |
| `src/data/` | — | New (Phase 2) | `sampleRoadmaps.js` (Phase 2 only; deleted in Phase 6) |
| `src/components/ui/` | — | New (Phase 1) | Design system primitives (`Button`, `Input`, `Modal`, etc.) |
| `src/components/common/` | `src/components/common/` (empty dir) | Existing (empty) | Ready for `ErrorBoundary`, `ComingSoon`, `PageLoader`, `ErrorState`, `EmptyState` in Phase 1 |
| `src/components/layout/` | `src/layouts/PublicLayout.jsx`, `src/components/Navbar.jsx`, `src/components/Navbar.css`, `src/components/Footer.jsx` | Existing (different folder) | `PublicLayout.jsx` lives in `src/layouts/`; `Navbar` & `Footer` live in `src/components/`. Keep in place; add new layouts in `src/components/layout/` or `src/layouts/` consistently (reconciled in Phase 1). |
| `src/components/landing/` | Inline inside `src/pages/public/Home.jsx` & `Home.css` | Partial | Hero, Dashboard preview card, and Floating motivational card currently live directly inside `Home.jsx`. Phase 1/2 may extract reusable pieces additively while preserving classes/appearance. |
| `src/components/{dashboard,roadmap,practice,...}/` | — | New (Phases 4–14) | Feature-domain components |
| `src/pages/public/` | `src/pages/public/Home.jsx`, `Home.css`, `About.jsx`, `Features.jsx`, `Roadmaps.jsx` | Existing (partial) | `Home.jsx` implemented; `About`, `Features`, `Roadmaps` are stubs and **not wired** in `AppRoutes.jsx`. `RoadmapPreview`, `Terms`, `Privacy`, `NotFound` are new in Phase 1/2. |
| `src/pages/public/Practice.jsx` (target) | `src/pages/student/Practice.jsx` | Existing in `src/pages/student/` | Currently a 9-line stub in `src/pages/student/Practice.jsx` and not wired in `AppRoutes.jsx`. Keep file in place; Phase 1/2 wires `/practice` public preview or Phase 7 student practice as planned. |
| `src/pages/auth/` | `src/pages/auth/Signup.jsx`, `Signup.css`, `Login.jsx` | Existing (partial) | `Signup.jsx` is UI-only; `Login.jsx` is a 9-line stub. `ForgotPassword`, `ResetPassword`, `AuthCallback`, `CheckEmail` are new in Phase 3. |
| `src/pages/student/` | `src/pages/student/Practice.jsx` | Existing (1 stub) | Remaining student pages new in Phases 4–13 |
| `src/pages/admin/` | — | New (Phase 14) | Admin pages |
| `src/styles/` | `src/index.css`, `src/App.css`, plus `Navbar.css`, `Home.css`, `Signup.css` | Existing at `src/` root & co-located | Existing global resets/tokens live in `src/index.css` & `src/App.css`. Add `src/styles/tokens.css` in Phase 1 and reconcile conflicting `:root` variables carefully without breaking baseline visuals. |
| `src/assets/` | `src/assets/` (`hero.png`, `react.svg`, `vite.svg`) | Existing (extra folder) | Contains image/SVG assets from initial Vite/landing setup |

---

## `supabase/` & `mobile/` Mapping

| Section 23 Target | Actual Existing Path | Status | Notes |
|---|---|---|---|
| `supabase/config.toml` | `supabase/config.jsonc` | Existing (JSONC format) | Local Supabase CLI config present (`project_id: "placementpilot"`). Reconcile in Phase 3. |
| `supabase/migrations/` | `supabase/snippets/public.profiles.sql` | Existing snippet only | No `migrations/` folder yet. Snippet contains a draft `public.profiles` table + trigger; Phase 3 will create proper timestamped migrations. |
| `supabase/seed.sql`, `seed-data/`, `tests/`, `functions/` | — | New (Phases 3–15) | Created in their respective phases |
| `mobile/` | — | New (Phase 17) | Blocked until Phase 16 + Backend Stability Gate (Section 26) pass |

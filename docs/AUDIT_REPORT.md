# Phase 0 Audit Report (`docs/AUDIT_REPORT.md`)

**Date:** 2026-11-29  
**Baseline commit:** `f7c13f4` (`chore: baseline before blueprint work`, tagged `baseline-pre-blueprint` on `main`)  
**Scope:** Read-only inspection and live runtime verification of `D:\placementpilot` against Blueprint Section 11 and Section 23. No application code or styling was edited during this audit.

---

## 1. Environment and Tooling

| Check | Finding |
|---|---|
| `node -v` | `v26.13.1` |
| `npm -v` | `11.20.0` |
| `git --version` | `git version 2.56.0.windows.4` |
| Git repository | Yes (`origin` = `https://github.com/Jyothiseeram/placementpilot.git`). Prior commits on `main`: `d1709ff` (`first commit`), `1c030b8` (`landing page created`). At Phase 0 start, `main` had uncommitted changes migrating static HTML/CSS/JS to React + Vite + Supabase; these were committed as `f7c13f4` and tagged `baseline-pre-blueprint` before any Phase 0 file was created. |
| Git config note | `git config user.name` = `Jyothiseeram`, `user.email` = `jyothiseeram624@gmail.com`, **`core.autocrlf` = `true`** (note: Section 24.2 recommends `false` because `.gitattributes` enforces LF). |
| `package.json` name & meta | `"name": "placementpilot"`, `"private": true`, `"version": "0.0.0"`, `"type": "module"` |
| `package.json` scripts | `"dev": "vite"`, `"build": "vite build"`, `"lint": "eslint ."`, `"preview": "vite preview"` (`test` and `check:js-only` do not exist yet; added in Phase 1). |
| Dependencies | `@supabase/supabase-js`: `^2.119.2`, `lucide-react`: `^1.80.0`, `react`: `^19.3.1`, `react-dom`: `^19.3.1`, `react-router-dom`: `^7.18.6` |
| DevDependencies | `@eslint/js`: `^10.0.1`, `@types/react`: `^19.3.0`, `@types/react-dom`: `^19.3.0`, `@vitejs/plugin-react`: `^6.1.2`, `eslint`: `^10.14.0`, `eslint-plugin-react-hooks`: `^7.1.1`, `eslint-plugin-react-refresh`: `^0.5.7`, `globals`: `^17.13.0`, `vite`: `^8.3.6` |
| Bundler | Vite (`vite v8.3.8` installed). **No `vite.config.js` file exists** in root (Vite runs using defaults). No Create React App leftovers (`react-scripts` absent). |
| Lock file | `package-lock.json` present. |
| ESLint & Prettier | `eslint.config.js` present (flat config targeting `**/*.{js,jsx}` with `@eslint/js`, `react-hooks`, `react-refresh`). No Prettier config present (scheduled for Phase 1). |
| `.gitignore` (baseline) | Baseline `.gitignore` included `node_modules`, `dist`, `dist-ssr`, `*.local`, `.DS_Store`; `supabase/.gitignore` ignored `.branches`, `.temp`. Root `.gitignore` lacked explicit `.env`, `.env.local`, `.env.*.local`, `!.env.example`, `supabase/.temp`, `supabase/.branches` — updated in Phase 0 on `phase-0/audit-setup`. |

---

## 2. Language Compliance

- **TypeScript file scan** (excluding `node_modules`, `.git`, `dist`) for `.ts`, `.tsx`, `tsconfig*.json`, `*.d.ts`: **0 hits**.
- **File extensions:** All components and pages use `.jsx`; `src/services/supabase.js` uses `.js`.
- **Template artifact noted:** `package.json` `devDependencies` includes `@types/react` (`^19.3.0`) and `@types/react-dom` (`^19.3.0`) from the Vite template. Kept untouched in Phase 0; can be retained for IDE/JSDoc hints or reviewed with the owner.

---

## 3. Structure and Routing

### 3.1 Actual Baseline Folder Tree (Depth 3, excluding `node_modules` & `.git`)

```text
D:\placementpilot\
├─ assets\                         (empty)
├─ public\
│  ├─ favicon.svg
│  └─ icons.svg
├─ src\
│  ├─ assets\                      (hero.png, react.svg, vite.svg)
│  ├─ components\
│  │  ├─ common\                   (empty)
│  │  ├─ Footer.jsx
│  │  ├─ Navbar.css
│  │  └─ Navbar.jsx
│  ├─ layouts\
│  │  └─ PublicLayout.jsx
│  ├─ pages\
│  │  ├─ auth\                     (Login.jsx, Signup.css, Signup.jsx)
│  │  ├─ public\                   (About.jsx, Features.jsx, Home.css, Home.jsx, Roadmaps.jsx)
│  │  └─ student\                  (Practice.jsx)
│  ├─ routes\
│  │  └─ AppRoutes.jsx
│  ├─ services\
│  │  └─ supabase.js
│  ├─ App.css
│  ├─ App.jsx
│  ├─ index.css
│  └─ main.jsx
├─ supabase\
│  ├─ .branches\                   (ignored)
│  ├─ .temp\                       (ignored)
│  ├─ snippets\
│  │  └─ public.profiles.sql
│  ├─ .gitignore
│  └─ config.jsonc
├─ .env.local                      (git-ignored)
├─ .gitignore
├─ cd                              (0-byte stray file)
├─ common                          (0-byte stray file)
├─ dir                             (0-byte stray file)
├─ eslint.config.js
├─ index.html
├─ package-lock.json
├─ package.json
└─ README.md
```

### 3.2 Entry Files

- `index.html`: Standard Vite HTML entry loading `/src/main.jsx`. **Defect:** contains a duplicate `<meta name="viewport" content="width=device-width, initial-scale=1.0" />` (lines 5–9).
- `src/main.jsx`: Imports `index.css` then `App.css`, renders `<React.StrictMode><App /></React.StrictMode>` into `#root`.
- `src/App.jsx`: Wraps `<AppRoutes />` inside `<div className="app">`.

### 3.3 Routing & Links

- **Router:** `react-router-dom` (`v7.18.6`) using `<BrowserRouter>` in `src/routes/AppRoutes.jsx`.
- **Mounted routes:**
  - `/` -> `<PublicLayout />` -> `<Home />`
  - `/register` -> `<Signup />` (outside `PublicLayout`, no Navbar/Footer)
  - `/login` -> `<Login />` (outside `PublicLayout`, no Navbar/Footer)
- **Broken / Unwired Links:**
  - `Navbar.jsx` links to `/features`, `/roadmaps`, `/practice`, and `/about`, **none of which are registered in `AppRoutes.jsx`**. Navigating to any of them renders a completely blank page (`<div class="app"></div>`).
  - `Home.jsx` has `<a href="/register">Get Started →</a>` (causes full-page reload instead of SPA `<Link to="/register">`) and `<a href="#features">Explore Features</a>` (updates URL to `/#features`, but there is **no `#features` element** on `Home.jsx`, so clicking does nothing).

### 3.4 Listed Pages Status

| Page | File Exists? | Wired in `AppRoutes.jsx`? | Actual Content |
|---|---|---|---|
| Home | Yes (`src/pages/public/Home.jsx`) | Yes (`/`) | Full hero section, dashboard preview card, floating card |
| Features | Yes (`src/pages/public/Features.jsx`) | **No** | 10-line stub (`<h1>Features</h1>` + 1 `<p>`) |
| Roadmaps | Yes (`src/pages/public/Roadmaps.jsx`) | **No** | 9-line stub (`<h1>Learning Roadmaps</h1>`) |
| Practice | Yes (`src/pages/student/Practice.jsx`) | **No** | 9-line stub (`<h1>Practice</h1>`) |
| About | Yes (`src/pages/public/About.jsx`) | **No** | 9-line stub (`<h1>About PlacementPilot</h1>`) |
| Login | Yes (`src/pages/auth/Login.jsx`) | Yes (`/login`) | 9-line stub (`<h1>Login</h1>`) |
| Signup | Yes (`src/pages/auth/Signup.jsx`) | Yes (`/register`) | Full two-column UI form (unwired, UI-only) |

---

## 4. Components and Styling

### 4.1 Components & Layouts

- `src/layouts/PublicLayout.jsx`: Renders `<Navbar />`, `<main className="main-content"><Outlet /></main>`, and `<Footer />`.
- `src/components/Navbar.jsx`: Sticky header with `PlacementPilot` logo link, 5 desktop nav links, `Login` + `Get Started` actions, accessible mobile hamburger button (`aria-label`, `aria-expanded`, `aria-controls="mobile-navigation"`), and mobile slide-down menu.
- `src/components/Footer.jsx`: Minimal `<footer><p>© 2026 PlacementPilot. All rights reserved.</p></footer>`.
- `src/pages/public/Home.jsx`: Renders `.hero` with Hero content (badge, H1, description, CTA links, trust badges) and `.hero-visual` containing `.dashboard-card` (preview header, welcome banner, 68% progress card, 2 stat cards, today's goal row) + `.floating-card.floating-bottom` ("Keep Growing!").
- `src/pages/auth/Signup.jsx`: Renders branding panel (`.signup-left`) and `"Create Account"` card (`.signup-right`) with 6 inputs and password visibility toggles (`lucide-react` `Eye` / `EyeOff`).

### 4.2 CSS Architecture & Defects Found

- **Style organization:** Global resets & base tokens in `src/index.css`, layout utilities in `src/App.css`, and co-located CSS files (`Navbar.css`, `Home.css`, `Signup.css`). Plain semantic class names (no CSS Modules, no Tailwind).
- **Conflicting `:root` CSS variables:** `index.css`, `App.css`, and `Home.css` each declare `:root` with differing values (e.g., `--brand-primary`: `#4F6BED` in `index.css` vs `#4f46e5` in `App.css`/`Home.css`; `--heading`: `#172554` in `index.css` vs `#172033` in `App.css`/`Home.css`; `--container: 1180px` in `index.css` vs `--container-width: 1200px` in `App.css`).
- **Breakpoints used:** `360px`, `375px`, `425px`, `480px`, `768px`, `850px`, `1024px`.
- **Critical CSS Syntax Bug #1 (`src/pages/public/Home.css` lines 638–700):** `@media (max-width: 480px) {` at line 638 is **never closed** before `.hero-visual`, `.dashboard-card`, `.floating-bottom`, and nested `@media` blocks at lines 672–700. As a result, `.floating-bottom` positioning rules only apply inside `max-width: 480px` (where line 696 immediately sets `display: none;`), causing the `"Keep Growing!"` floating card on desktop (`1280px`) and tablet (`768px`) to sit directly over the `"Overall Progress"` bar inside `.dashboard-card` (confirmed visually in `docs/baseline/home-1280.png` and `home-768.png`). Additionally, `Home.css` contains unused `.welcome-section` / `.welcome-card` rules (lines 26–164).
- **Critical CSS Syntax Bug #2 (`src/pages/auth/Signup.css` lines 175–226):** `@media (max-width: 480px) {` at line 175 is **never closed** before `/* PASSWORD VISIBILITY TOGGLE */` (lines 188–226). Consequently, `.password-input-wrapper` and `.password-toggle` styles only apply at `<= 480px`. On tablet (`768px`) and desktop (`1280px`), the eye toggle buttons render as unstyled gray browser buttons **below** the input boxes instead of inside them (confirmed visually in `docs/baseline/register-1280.png` vs `register-360.png`).

### 4.3 Duplicated UI Patterns (Candidates for Phase 1 Design System)

- Primary/secondary buttons: `.btn`, `.btn-primary`, `.btn-secondary` (`Home.css`), `.signup-button` (`Signup.css`), `.signup-btn` / `.login-btn` / `.mobile-auth a` (`Navbar.css`).
- Cards: `.dashboard-card`, `.progress-card`, `.stat-card`, `.floating-card` (`Home.css`), `.signup-card` (`Signup.css`).
- Form inputs & password fields: `.signup-field input` and `.password-input-wrapper` (`Signup.css`) will be reused on Login, ResetPassword, Profile, etc.
- Brand wordmark (`PlacementPilot`) duplicated across `Navbar.jsx` and `Signup.jsx`.
- Checkmark/benefit rows duplicated between `.hero-trust` (`Home.jsx`) and `.signup-benefits` (`Signup.jsx`).

### 4.4 Signup Form Verification

- **Fields (6):** `fullName` (`text`), `email` (`email`), `password` (`password`), `confirmPassword` (`password`), `college` (`text`), `graduationYear` (`number`). None have `name`, `required`, `minLength`, or `autoComplete` attributes.
- **Password toggles:** Both `showPassword` and `showConfirmPassword` buttons functionally toggle input `type` between `"password"` and `"text"` and update `aria-label` (`"Show password"` / `"Hide password"`), though visually misplaced above `480px` due to the `Signup.css` media-query bug.
- **Submit behaviour:** **UI-only (not wired).** Clicking `"Create Account"` triggers a default HTML `<form>` GET submission that reloads `/register?` and clears all entered values with 0 network requests.

---

## 5. Quality, Runtime, and Security Checks

| Check | Result |
|---|---|
| `npm install` | **PASS** (`up to date in 9s`, exit code 0) |
| `npm run lint` | **PASS** (`eslint .`, 0 errors, 0 warnings, exit code 0) |
| `npm run build` | **PASS** (`vite build` v8.3.8 in 13.04s -> `dist/index.html` 0.70 kB, `dist/assets/index-*.css` 13.97 kB, `dist/assets/index-*.js` 270.40 kB; 4 harmless `"use client"` directive warnings from `react-router` & `lucide-react` in `node_modules`) |
| `npm run dev` | **PASS** (starts cleanly on `http://localhost:5173/`) |
| Console errors (runtime) | **0 ConsoleErrors** observed on `/`, `/register`, `/login`, `/features`, `/roadmaps`, `/practice`, `/about` |
| Responsive overflow (`360`, `768`, `1280` px) | **PASS** (`scrollWidth <= innerWidth` on `/`, `/register`, `/login` at all 3 widths; verified via browser audit & CDP DOM metrics) |
| Mobile hamburger menu | Works at `360px` and `768px` on `/`; at `768px`, the opened menu panel appears semi-transparent over hero content; `/register` and `/login` have no Navbar |
| Hard-coded secrets scan | **PASS** — none found in source. `src/services/supabase.js` reads `import.meta.env.VITE_SUPABASE_URL` and `import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY` (note: throws at import time if either env var is absent). `.env.local` is git-ignored and contains placeholder values only (`http://127.0.0.1...` and `your_local_publi...`). No `service_role` key anywhere. |
| Accessibility quick scan | All 6 Signup inputs have `<label htmlFor>`; icon buttons have `aria-label`; hamburger has `aria-expanded` & `aria-controls`; `:focus-visible` defined in `index.css`. **Issues:** `.signup-field input` uses `outline: none` (relying on `:focus` border/box-shadow); heading levels skip (`h1` -> `h3` in Home dashboard card; `h1` -> `h2` in Signup); `Footer` has no landmark styling; duplicate viewport `<meta>` in `index.html`. |

### Baseline Screenshots Captured (`docs/baseline/`)

- `home-360.png`, `home-768.png`, `home-1280.png`
- `register-360.png`, `register-768.png`, `register-1280.png`
- `login-360.png`, `login-768.png`, `login-1280.png`

---

## 6. Verified-vs-Reported Status Table

| Feature / Claim | Reported / Implied | Verified Actual State |
|---|---|---|
| Vite + React JS project | React + Vite setup | **Verified:** Vite v8.3.8 + React 19.3.1, 100% JS/JSX (no `vite.config.js` file yet) |
| Landing page (`/`) | Navbar, Hero, Dashboard preview card, Floating card | **Verified with UI bug:** All elements exist, but Floating card overlaps Overall Progress on `768px` & `1280px` due to `Home.css` unclosed `@media` |
| Public nav pages (`/features`, `/roadmaps`, `/practice`, `/about`) | Linked in `Navbar.jsx`, files exist in `src/pages/` | **Broken:** Stub files exist, **none are wired in `AppRoutes.jsx`** (all 4 URLs render blank) |
| `"Explore Features"` CTA | Scrolls to `#features` | **Broken:** No `#features` element exists on `/` |
| Signup page (`/register`) | Form + password toggles | **Partial:** UI renders; password toggle CSS broken above `480px` (`Signup.css` unclosed `@media`); form is **not wired** (native reload on submit) |
| Login page (`/login`) | Login route | **Stub only:** Renders `<h1>Login</h1>` |
| Supabase client (`src/services/supabase.js`) | Configured via `.env.local` | **Local placeholder only:** `.env.local` holds placeholder values; throws on module import if env vars are missing |
| `supabase/` folder | `config.jsonc`, `snippets/public.profiles.sql` | **Draft local artifacts only:** No `migrations/` folder; not linked to cloud `dev` yet |

---

## 7. Risks, Proposed Changes, and Structure Reconciliation

### Key Risks
1. **CSS syntax bugs in `Home.css` and `Signup.css`** break desktop/tablet visual behavior (`floating-bottom` overlap and misplaced eye toggle buttons).
2. **Broken navigation routes** (`/features`, `/roadmaps`, `/practice`, `/about`) lead to blank screens from the public Navbar.
3. **Eager throw in `src/services/supabase.js`** will crash the entire app with a white screen in any environment where `VITE_SUPABASE_*` is unset (including CI/preview before env vars are set) unless handled gracefully in Phase 1/3.
4. **Windows `core.autocrlf = true`** vs LF `.gitattributes` can cause spurious line-ending diffs until set to `false`.
5. **Template & stray artifacts** (`@types/react`, `@types/react-dom`, `cd`, `common`, `dir`, empty `assets/`).

### Proposed Changes (NOT executed in Phase 0)
- **Phase 1:** Add `vite.config.js`, Vitest/Testing Library setup, `scripts/check-js-only.js`, Prettier config, `src/styles/tokens.css` (preserving existing CSS variables), `src/shared/`, `src/app/` (`providers.jsx`, `router.jsx`, `routes.js`, `guards/`), `src/components/ui/`, `src/components/common/`, `NotFound` page, and wire existing `Features`, `Roadmaps`, `Practice`, `About` stubs into routes so no Navbar link is blank. Fix duplicate viewport `<meta>` in `index.html`.
- **Phase 2:** Fix the unclosed `@media (max-width: 480px)` block in `Home.css` (restoring intended floating card placement while matching `docs/baseline/` intent), build out public `Features`, `Roadmaps`, `Practice`, `About`, `Terms`, `Privacy`, and `#features` section on `Home.jsx`.
- **Phase 3:** Fix the unclosed `@media (max-width: 480px)` block in `Signup.css`, implement `Login.jsx` & `Signup.jsx` with `react-hook-form` + Supabase Auth, reconcile `src/services/supabase.js` with `src/lib/supabaseClient.js` + `src/shared/supabaseRegistry.js`, and convert `supabase/snippets/public.profiles.sql` into proper Phase 3 migrations with RLS tests.

### Recommended Reconciliation with Section 23
Keep **all pre-existing files in their current locations and names** (`src/layouts/PublicLayout.jsx`, `src/components/Navbar.jsx`, `src/components/Footer.jsx`, `src/routes/AppRoutes.jsx`, `src/services/supabase.js`, `src/pages/student/Practice.jsx`, `src/index.css`, `src/App.css`, `supabase/config.jsonc`, `supabase/snippets/public.profiles.sql`), and add new Section 23 folders (`src/shared/`, `src/app/`, `src/lib/`, `src/stores/`, `src/components/ui/`, `src/styles/`) around them. See `docs/STRUCTURE_MAP.md` for the complete file-by-file mapping.

### Existing Files Expected to be Modified in Phases 1 & 2

| File | Expected Phase | Reason |
|---|---|---|
| `package.json` & `package-lock.json` | Phase 1 | Add Phase 1 dependencies (`@tanstack/react-query`, `zustand`, `sonner`), devDependencies (`vitest`, `jsdom`, `@testing-library/*`, `prettier`), and `test` / `check:js-only` scripts |
| `index.html` | Phase 1 | Remove duplicate `<meta name="viewport">` tag |
| `eslint.config.js` | Phase 1 | Add Vitest globals / test file support if needed |
| `src/main.jsx` & `src/App.jsx` | Phase 1 | Mount `AppProviders` (`QueryClientProvider`, `Toaster`, error boundary) and `src/app/router.jsx` |
| `src/routes/AppRoutes.jsx` | Phase 1 / 2 | Wire `/features`, `/roadmaps`, `/practice`, `/about`, and `*` (`NotFound`), or delegate from `src/app/router.jsx` |
| `src/index.css` & `src/App.css` | Phase 1 | Import `src/styles/tokens.css` and reconcile duplicate `:root` tokens without altering baseline appearance |
| `src/pages/public/Home.jsx` & `Home.css` | Phase 2 | Fix unclosed `@media (max-width: 480px)` in `Home.css`, add `#features` landing sections, replace `<a href="/register">` with `<Link>` |
| `src/pages/public/Features.jsx`, `Roadmaps.jsx`, `About.jsx`, `src/pages/student/Practice.jsx` | Phase 2 | Replace 9-line stubs with full Phase 2 public pages |
| `src/components/Navbar.jsx` / `Navbar.css` & `Footer.jsx` | Phase 2 | Active nav link styling, mobile menu background opacity fix at `768px`, and footer links (Features, Roadmaps, About, Terms, Privacy) |

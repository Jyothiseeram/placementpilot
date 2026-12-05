# PlacementPilot Design System & Frontend Architecture (`docs/DESIGN_SYSTEM.md`)

Established in Phase 1 to give PlacementPilot a consistent UI toolkit, accessible layouts, and a clean web/shared code boundary while preserving all pre-existing Phase 0 pages and styles.

---

## 1. Design Tokens ([src/styles/tokens.css](file:///d:/placementpilot/src/styles/tokens.css))

Tokens are loaded in `src/main.jsx` **before** `src/index.css` and `src/App.css`, preserving existing `:root` CSS variables and baseline visual rendering while providing semantic tokens for all new components and layouts.

| Category | Key Tokens | Values / Notes |
|---|---|---|
| Primary & Brand | `--color-primary`, `--color-primary-hover`, `--color-primary-soft`, `--color-primary-light` | `#4f46e5`, `#4338ca`, `#eef2ff`, `#e8edff` |
| Secondary | `--color-secondary`, `--color-secondary-hover`, `--color-secondary-light` | `#4f6bed`, `#4058d6`, `#c7d2fe` |
| Surfaces & Borders | `--color-bg`, `--color-surface`, `--color-surface-subtle`, `--color-surface-muted`, `--color-border`, `--color-border-soft` | `#f5f7ff`, `#ffffff`, `#f8faff`, `#f1f5f9`, `#e2e8f0`, `#e5eaf5` |
| Text | `--color-heading`, `--color-heading-deep`, `--color-text`, `--color-text-secondary`, `--color-muted` | `#172033`, `#172554`, `#334155`, `#475569`, `#64748b` |
| Status | `--color-success`, `--color-warning`, `--color-danger`, `--color-info` (+ `*-bg`, `*-border`) | `#16a34a`, `#d97706`, `#dc2626`, `#2563eb` |
| Dark Variants | `--color-dark-bg`, `--color-dark-surface`, `--color-dark-border`, `--color-dark-text` + `[data-theme="dark"]` | `#0f172a`, `#1e293b`, `#334155`, `#e2e8f0` |
| Spacing Scale | `--space-1` .. `--space-16` | `0.25rem` (`4px`) to `4rem` (`64px`) |
| Radii | `--radius-xs`, `--radius-sm`, `--radius-md`, `--radius-lg`, `--radius-xl`, `--radius-full` | `6px`, `10px`, `16px`, `24px`, `20px`, `9999px` |
| Shadows | `--shadow-sm`, `--shadow-md`, `--shadow-lg`, `--shadow-focus` | Subtle, card, dialog, and focus ring shadows |
| Typography | `--font-sans`, `--font-mono`, `--text-xs` .. `--text-4xl`, `--font-regular` .. `--font-extrabold` | `Arial, sans-serif`, `12px`–`40px` |
| Breakpoints | `--bp-sm`, `--bp-md`, `--bp-lg`, `--bp-xl` | `360px`, `768px`, `1024px`, `1280px` |
| Z-index Layers | `--z-base`, `--z-dropdown`, `--z-sticky`, `--z-overlay`, `--z-modal`, `--z-toast`, `--z-tooltip` | `0`, `100`, `1000`, `1100`, `1200`, `1300`, `1400` |

---

## 2. Styling Conventions

- **Plain CSS + co-located stylesheets:** No Tailwind, no CSS-in-JS. Each component under `src/components/ui/`, `src/components/common/`, and `src/components/layout/` has its own co-located `.css` file.
- **Namespace prefix (`.pp-*`):** All Phase 1 UI components and app shells use the `.pp-` class prefix so they never collide with existing landing/signup classes (`.btn`, `.dashboard-card`, `.signup-card`, etc.).
- **Line endings:** `.prettierrc` enforces `endOfLine: "lf"` alongside `.gitattributes`.

---

## 3. Reusable UI Components (`src/components/ui/`)

All 21 Section 14.6 primitives are implemented and re-exported from `src/components/ui/index.js`:

- **Actions:** `Button`, `IconButton`
- **Form Controls:** `Input`, `PasswordInput`, `Textarea`, `Select`, `Checkbox` (sharing `FormField.css`, unique `useId()` bindings, `aria-invalid`, `aria-describedby`)
- **Data Display:** `Badge`, `Card`, `ProgressBar`, `Spinner`, `Skeleton`, `DataTable`, `Pagination`
- **Overlays & Feedback:** `Modal`, `ConfirmDialog`, `Tabs`, `Tooltip`, `ToastProvider` + `toast` (`sonner`), `EmptyState`, `ErrorState`

Common route/app utilities in `src/components/common/`: `ErrorBoundary`, `PageLoader`, `ComingSoon`, `EmptyState`, `ErrorState`.

---

## 4. Layout Conventions

- **`PublicLayout`** (`src/layouts/PublicLayout.jsx`, re-exported by `src/components/layout/PublicLayout.jsx`): preserves the existing `<Navbar />` and `<Footer />` unchanged.
- **`AuthLayout`** (`src/components/layout/AuthLayout.jsx`): centered header + card wrapper for upcoming auth flows (`/forgot-password`, `/reset-password`, `/auth/callback`, `/check-email`). Existing `/register`, `/signup`, and `/login` retain their pre-existing component layouts.
- **`StudentLayout`** (`src/components/layout/StudentLayout.jsx`): desktop sidebar (`256px`), sticky topbar (`64px`), mobile drawer (`Escape` + backdrop close), and 4-item mobile bottom navigation bar at `<= 768px`.
- **`AdminLayout`** (`src/components/layout/AdminLayout.jsx`): admin console sidebar, topbar badge, and mobile drawer.

---

## 5. Shared vs Web-Only Boundaries (Section 14.2.1)

| Layer | Folder | Rules Enforced by ESLint |
|---|---|---|
| Platform-neutral core | `src/shared/` (`supabaseRegistry.js`, `errors.js`, `constants/`, `utils/`, `types/`, `services/`, `hooks/`) | No `window`, `document`, `navigator`, `localStorage`, `process`, or `import.meta`. Relative imports within `src/shared/` only. Only `src/shared/hooks/` may import `react` and `@tanstack/react-query`. `getSupabase()` throws if no client is registered via `setSupabaseClient(client)`. |
| Web-only code | `src/app/`, `src/components/`, `src/pages/`, `src/stores/`, `src/lib/`, `src/hooks/`, `src/styles/`, `src/layouts/`, `src/routes/` | Uses browser APIs, React Router, Zustand, and `sonner`. Supabase client creation & registration belongs in `src/lib/supabaseClient.js` starting in Phase 3. |

---

## 6. Accessibility Rules

- Every interactive control has a visible `:focus-visible` ring and semantic element (`<button>`, `<a href>`, `<label htmlFor>`).
- `IconButton` requires an explicit `label` prop mapped to `aria-label`.
- `Modal` / `ConfirmDialog` provide `role="dialog"`, `aria-modal="true"`, `aria-labelledby`, `Escape` dismissal, `Tab` / `Shift+Tab` focus trapping, and focus restoration to the triggering element on close.
- `Tabs` implement `role="tablist"`, `role="tab"`, `aria-selected`, `aria-controls`, `role="tabpanel"`, and `ArrowLeft` / `ArrowRight` / `Home` / `End` keyboard navigation.
- `dangerouslySetInnerHTML` is banned globally via ESLint (`no-restricted-syntax`, enforcing the `react/no-danger` policy without adding `eslint-plugin-react`).

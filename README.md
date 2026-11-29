# PlacementPilot

PlacementPilot is a placement preparation platform built with React, Vite, and Supabase (plain JavaScript / JSX — no TypeScript).

## Prerequisites (Windows)

- **Node.js LTS** (verified on `v26.13.1`) and **npm** (`11.20.0`)
- **Git for Windows** (`git config --global core.autocrlf false` recommended; line endings are enforced via `.gitattributes`)

## Local Setup

1. Install dependencies:
   ```powershell
   npm install
   ```
2. Environment variables:
   - Copy `.env.example` to `.env.local` (never commit `.env.local` or any secret/service-role key).
   - Fill `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` in Phase 3 when the Supabase `dev` project is linked.
3. Run the development server:
   ```powershell
   npm run dev
   ```
4. Available scripts:
   - `npm run dev` — start Vite development server (`http://localhost:5173`)
   - `npm run build` — create production bundle in `dist/`
   - `npm run lint` — run ESLint (`eslint .`)
   - `npm run preview` — preview the production build locally

## Project Documentation (`docs/`)

- [docs/AUDIT_REPORT.md](docs/AUDIT_REPORT.md) — Phase 0 baseline audit findings, risks, and proposed changes
- [docs/IMPLEMENTATION_STATUS.md](docs/IMPLEMENTATION_STATUS.md) — Phase 0–18 progress tracker
- [docs/STRUCTURE_MAP.md](docs/STRUCTURE_MAP.md) — Mapping between blueprint Section 23 target structure and existing repository files
- [docs/DECISIONS.md](docs/DECISIONS.md) — Architecture and project decision log
- [docs/ANTIGRAVITY_RULES.md](docs/ANTIGRAVITY_RULES.md) — Binding development rules (Section 36)
- `docs/baseline/` — Baseline screenshots (`360`, `768`, `1280` px) captured in Phase 0

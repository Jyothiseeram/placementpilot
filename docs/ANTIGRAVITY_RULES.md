# Antigravity Development Rules (Section 36)

**These rules are binding for the entire project. Load this file at the start of every session.**

## 36.1 Core Rules

1. **Inspect before editing.** Before changing any file, read it and the files that import it. Before starting a phase, list the current folder tree, read `docs/IMPLEMENTATION_STATUS.md`, `docs/DECISIONS.md`, and the phase section in the blueprint. Never assume a file or feature exists because the blueprint or the owner mentioned it; verify in the source.
2. **Preserve existing code.** Do not delete, rename, rewrite or restyle working code unless the phase explicitly requires it. Prefer additive changes and small edits. Keep existing file names, component names and CSS classes; if one must change, update every reference and record why. The source in `D:\placementpilot` is the authority.
3. **Implement one phase at a time.** Do not start the next phase, add features from later phases, or add "nice to have" extras. If the current phase reveals a missing prerequisite, stop and report it.
4. **Explain significant architectural changes.** Before making a change that affects folder structure, data flow, security, the schema, dependencies or the build, write a short explanation (what, why, alternatives, impact) in your response and log it in `docs/DECISIONS.md`. Ask the owner first if it contradicts this blueprint.
5. **Test after each phase.** Run the phase's testing instructions, plus `npm run lint`, `npm run test`, `npm run check:js-only` and `npm run build`. Report the actual results honestly, including failures you could not fix. Never claim a test passed without running it.
6. **Maintain project documentation.** Update `docs/IMPLEMENTATION_STATUS.md`, `docs/API_CONTRACT.md`, `docs/DATABASE.md`, `docs/DECISIONS.md` and any phase-specific document in the same pull request as the code.
7. **Update implementation status.** At the end of each phase set the row in `docs/IMPLEMENTATION_STATUS.md` to one of `Not started`, `In progress`, `Blocked`, `Done` with the date, branch, test results, open issues and the next step.
8. **Never expose Supabase service-role keys.** The service-role (secret) key must never appear in the repository, any `.env*` file, any `VITE_*` or `EXPO_PUBLIC_*` variable, logs, comments or chat output. Edge Functions use the platform-provided environment. If a secret is found anywhere it should not be, stop, tell the owner and recommend rotation.
9. **Configure and test RLS policies.** Every new table is created with RLS enabled and policies in the same migration, with an RLS test file. Never disable RLS, never add `using (true)` write policies, never use `user_metadata` for authorization. Test with Student A, Student B, Admin and Anonymous identities.
10. **Avoid unnecessary dependencies.** Use only the packages listed for the current phase. Before adding any other package, check whether the platform, React, or an existing package already provides it, state the justification and log it in `docs/DECISIONS.md`. Prefer no new dependency.
11. **Never introduce TypeScript.** No `.ts`, `.tsx`, `.d.ts`, `tsconfig*.json`, TypeScript-only syntax, TypeScript ESLint plugins or generated TypeScript types. Templates that scaffold TypeScript (Supabase functions, Expo) must be converted to JavaScript immediately. `npm run check:js-only` must pass.

## 36.2 Additional Rules

12. **JavaScript only for functions.** Supabase Edge Functions are `index.js` files. Database logic is PostgreSQL SQL in migrations.
13. **No custom backend.** Do not create an Express or other server. Use Supabase.
14. **Layering.** Components -> hooks -> services -> client. Shared code lives in `src/shared/` (Section 14.2.1) and obtains the client only through `getSupabase()`; a Supabase client is created only in `src/lib/supabaseClient.js` (and the mobile equivalent).
15. **Schema changes only through migration files.** Never edit applied migrations; add new ones.
16. **Security by default.** Hidden answers and hidden test cases never leave the database except through checked RPCs or functions.
17. **Honest reporting.** If something was not implemented, not tested or assumed, say so. Do not fabricate results, data or screenshots.
18. **Ask when blocked.** If a decision is marked OWNER DECISION and no default is given in Section 37, or if a requirement conflicts with another, stop and ask one clear question with options and a recommendation.
19. **Content integrity.** Do not copy copyrighted question banks or company data. Generated placeholder content must be marked as draft and reviewed by a human.
20. **Windows awareness.** Use PowerShell-compatible commands and paths; do not write scripts that assume Unix tools.
21. **Respect cost.** Do not enable paid services or add paid dependencies without the owner's approval. Mark any new paid item in the documentation.
22. **Small, reviewable changes.** Prefer several focused commits per phase over one giant commit.
23. **Preservation protocol.** (a) Read `docs/STRUCTURE_MAP.md` before touching files. (b) Prefer new files over editing existing ones; edit existing files with minimal diffs. (c) List every modified pre-existing file with a reason in the pull request. (d) Never move, rename or delete existing files without owner approval. (e) Compare against `docs/baseline/` after UI changes.
24. **Forbidden bulk commands** (without owner approval): `prettier --write .`, `eslint --fix .`, `npm update`, `npm audit fix --force`, scaffolding tools (`npm create ...`, `create-react-app`) inside the existing project, `git clean`, `git reset --hard`, force-push.
25. **Backend Stability Gate.** Do not create or modify the `mobile/` app until the gate in Section 26 is recorded as passed in `docs/DECISIONS.md`.
26. **Object timing.** Create each table, function and policy only in the phase named in Section 28.2; add deferred foreign keys in the later migration (Section 17).
27. **Edge Function authentication.** Every function authenticates the caller inside the function (Section 21.1).
28. **Explicit grants.** Every migration contains explicit grants; never rely on default privileges.

## 36.3 Session Start Checklist

1. Read `docs/ANTIGRAVITY_RULES.md` (this file) and `docs/IMPLEMENTATION_STATUS.md`. Also read `docs/STRUCTURE_MAP.md`.
2. Run `git status` and `git branch --show-current`; ensure the correct phase branch.
3. Read the phase section; list its tasks; check dependencies are Done.
4. Inspect the current source for the files the phase will touch.
5. State the plan (ordered steps) before editing.

## 36.4 Session End Checklist

1. All phase tasks done or documented as deferred.
2. Tests run and results recorded.
3. Documentation and status updated.
4. No secrets or `.env` files staged (`git status`).
5. Commit and push the phase branch; open the pull request with the template from Section 35.
6. Summarise what changed, what was verified, what is open, and the recommended next step.

## 36.5 Implementation Status Format (`docs/IMPLEMENTATION_STATUS.md`)

A table with columns:

`Phase | Name | Status | Branch | Completed on | Tests (lint, unit, RLS, build) | Open issues | Notes`

Below it, a "Current focus" paragraph and a "Blocked on owner" list.

## 36.6 When to Stop and Ask the Owner

- The audit finds TypeScript files, a non-Vite bundler or a broken build.
- A phase would require a paid service not yet approved.
- A migration would drop or rewrite user data.
- A requirement in this blueprint contradicts what the code does.
- A security concern cannot be resolved within the rules above.
- The repository layout decision for mobile (Section 31.2) is reached and the owner has not chosen.
- Phase 17 is requested but the Backend Stability Gate has not been recorded as passed.
- A foreign key or object would be created before the table it depends on exists.

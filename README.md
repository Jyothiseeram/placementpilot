<div align="center">

# PlacementPilot

**Centralized placement preparation, company application tracking, skill-gap diagnostics, and personalized study roadmaps for engineering students.**

[![React](https://img.shields.io/badge/React-19.3-61DAFB?style=flat-square&logo=react&logoColor=0A0A0A)](https://react.dev/)
[![JavaScript](https://img.shields.io/badge/JavaScript-ES%20Modules%20%2F%20JSX-F7DF1E?style=flat-square&logo=javascript&logoColor=0A0A0A)](https://developer.mozilla.org/en-US/docs/Web/JavaScript)
[![Vite](https://img.shields.io/badge/Vite-8.3-646CFF?style=flat-square&logo=vite&logoColor=FFFFFF)](https://vite.dev/)
[![Supabase](https://img.shields.io/badge/Supabase-Auth%20%26%20Edge%20Functions-3ECF8E?style=flat-square&logo=supabase&logoColor=0A0A0A)](https://supabase.com/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-17%20%2B%20RLS-4169E1?style=flat-square&logo=postgresql&logoColor=FFFFFF)](https://www.postgresql.org/)
[![Deployed on Vercel](https://img.shields.io/badge/Deployment-Vercel-000000?style=flat-square&logo=vercel&logoColor=FFFFFF)](https://vercel.com/)

[Live Demo]([INSERT VERIFIED VERCEL PRODUCTION URL]) · [GitHub Repository](https://github.com/Jyothiseeram/placementpilot) · [Report an Issue](https://github.com/Jyothiseeram/placementpilot/issues)

</div>

---

## Table of Contents

- [Project Overview](#project-overview)
- [Problem Statement](#problem-statement)
- [Solution & Key Objectives](#solution--key-objectives)
- [Core Features](#core-features)
- [Application Modules](#application-modules)
- [Screenshots & Visual Showcase](#screenshots--visual-showcase)
- [System Architecture](#system-architecture)
- [Technology Stack](#technology-stack)
- [Project Folder Structure](#project-folder-structure)
- [Database Architecture & Major Tables](#database-architecture--major-tables)
- [Authentication & Authorization](#authentication--authorization)
- [Installation & Local Setup](#installation--local-setup)
- [Environment Variables](#environment-variables)
- [Running the Application](#running-the-application)
- [Build, Lint & Testing Commands](#build-lint--testing-commands)
- [Deployment Instructions](#deployment-instructions)
- [Security Considerations](#security-considerations)
- [Current Limitations & Upcoming Improvements](#current-limitations--upcoming-improvements)
- [Future Roadmap](#future-roadmap)
- [Contribution Guidelines](#contribution-guidelines)
- [License](#license)
- [Author & Contact Information](#author--contact-information)

---

## Project Overview

**PlacementPilot** is a full-stack placement preparation and career management SaaS web application built with **React**, **JavaScript (JSX)**, **Vite**, **Supabase**, and **PostgreSQL**. It brings together company application tracking, job description analysis, evidence-backed skill-gap detection, personalized company preparation roadmaps, aptitude practice, technical interview preparation, and a 100-problem DSA tracker inside one authenticated student workspace.

Instead of treating preparation topics and job applications as disconnected checklists, PlacementPilot connects them through a shared canonical skill taxonomy and progress-sync engine so progress made in Aptitude Practice, Technical Preparation, or Coding Practice feeds directly into company readiness tracking.

---

## Problem Statement

Engineering students preparing for campus placements and off-campus software engineering roles typically juggle fragmented tools:

- Spreadsheets for tracking companies, deadlines, and interview rounds.
- Unstructured notes or static PDFs for aptitude formulas and CS fundamentals.
- External coding sheets without unified progress visibility against target company requirements.
- Generic study roadmaps that do not reflect what a specific job description requires or what the student has already mastered.

Without a unified system linking **target company requirements** to **verified practice evidence**, students waste time re-studying covered concepts while overlooking critical skill gaps before online assessments and interviews.

---

## Solution & Key Objectives

PlacementPilot unifies the placement preparation workflow around **Company Applications** as the central planning hub:

1. **Centralize Application & Round Management:** Track target companies, roles, application statuses, deadlines, job descriptions, and ordered selection rounds in one workspace.
2. **Analyze Job Requirements Safely:** Extract required/preferred skills and technical competencies using a server-side Supabase Edge Function powered by Google Gemini (`gemini-2.5-flash` by default), with automatic fallback to a deterministic local JD analyzer when AI is unavailable or unconfigured.
3. **Measure Evidence-Backed Skill Gaps:** Cross-reference each application's required skills against the student's actual profile skills, completed roadmap topics, aptitude accuracy, technical preparation, and solved DSA problems.
4. **Generate Personalized Preparation Roadmaps:** Build phased, round-aware roadmaps linked directly to PlacementPilot's Aptitude and Technical Preparation workspaces.
5. **Enforce Database-First Security:** Protect user data, aptitude answer keys, and technical reference answers using PostgreSQL Row Level Security (RLS), column-level privileges, and `SECURITY DEFINER` RPCs.

---

## Core Features

| Feature Area | Capability | Status |
|---|---|---|
| **Public Marketing & Discovery Site** | Landing page, features overview, public roadmap previews (`/roadmaps`), practice overview, about, privacy policy, and terms of service | Implemented |
| **Authentication & Account Lifecycle** | PKCE email/password signup, email verification, login, forgot/reset password, session expiry detection, and password updates | Implemented |
| **Student Dashboard** | Live readiness overview, company application stats, aptitude/technical/coding progress cards, recent topics, activity overview, and recommendations | Implemented |
| **Company Applications Hub** | Full CRUD for applications, selection round management & reordering, AI/deterministic JD analysis review modal, skill-gap analysis, and personalized roadmaps | Implemented |
| **Aptitude Practice** | 22-topic structured Aptitude Preparation Roadmap across Quantitative Aptitude, Logical Reasoning, and Verbal Ability + server-graded MCQ evaluation | Implemented |
| **Technical Preparation** | 35-topic Technical Preparation Roadmap across Programming Fundamentals, OOP, DSA, DBMS, OS, and Computer Networks + conceptual Q&A workspace and curated external resources | Implemented |
| **100 DSA Problems Tracker & Code Editor** | Curated 100-problem placement tracker (LeetCode & GeeksforGeeks links, status tracking, personal notes, analytics) + multi-language code editor (`python`, `javascript`, `cpp`, `java`) with draft saving | Implemented |
| **Live Code Execution & Verdict Grading** | Automated compilation/execution and hidden test-case grading via Judge0 CE | Planned / Not Configured (`501 EXECUTION_PROVIDER_NOT_CONFIGURED`) |
| **Additional Student & Admin Modules** | Study Planner UI, Learning Resources Hub, Mock Tests, HR & Behavioural Prep, Mock Interviews, Resume Builder, Progress Analytics, Admin Console | Coming Soon (`ComingSoon` routes in `AppRouter`) |

---

## Application Modules

### 1. Student Dashboard (`/app/dashboard`)

- Aggregates live metrics strictly from Supabase tables via `dashboardService.js` (`buildDashboardSummary`) with zero fabricated metrics.
- Displays **Company Readiness Overview**, **Aptitude Statistics**, **Technical / Interview Progress**, **Coding Statistics**, **Learning Progress Overview**, **Recent Preparation Topics**, **Activity Overview**, **Recommended Activities**, and **Recent Activity**.
- Provides dedicated loading skeletons, empty-state onboarding prompts, and retryable error states.

### 2. Company Applications (`/app/companies` & `/app/companies/:slug`)

- **Application Tracking:** Create, filter, search, sort, edit, and delete company applications with job roles, employment types, application URLs, deadlines, and status transitions (`interested`, `applied`, `assessment_scheduled`, `interview_scheduled`, `in_progress`, `selected`, `rejected`, `withdrawn`).
- **Workspace Tabs (`/app/companies/:slug`):**
  - **Overview:** Role summary, status controls, key dates, and preparation readiness summary.
  - **Requirements:** Review extracted responsibilities, required/preferred qualifications, and ambiguities from JD analysis (`AnalysisReviewModal`).
  - **Skills Gap:** Evaluates each required/preferred skill against student evidence (`studentEvidenceService.js` & `skillGapService.js`) with statuses (`covered`, `partially_mastered`, `needs_revision`, `new`, `unknown`).
  - **Selection Rounds:** Add, edit, and atomically reorder company selection rounds (via `reorder_application_rounds` PostgreSQL RPC) and map skills to rounds.
  - **Roadmap:** Phased personalized preparation roadmap (`existing_knowledge`, `revision`, `skill_gap_learning`, `advanced_practice`, `selection_round_prep`, `final_assessment`) with topic completion tracking, notes, cross-module links to Aptitude/Technical topics, regeneration diff preview, and optional Gemini roadmap enrichment.
  - **Analytics:** Application readiness breakdown, skill coverage, and phase completion metrics.

### 3. Aptitude Practice (`/app/practice/aptitude`, `/app/practice/aptitude/topics/:topicSlug`, `/app/practice/aptitude/:slug`)

- Structured around the **Aptitude Preparation Roadmap** (`22` topics across **Quantitative Aptitude**, **Logical Reasoning**, and **Verbal Ability**).
- Topic workspaces include learning objectives, concept summaries, topic completion status (`not_started`, `in_progress`, `completed`), bookmarks, and linked practice questions.
- MCQ submissions are graded server-side through the `submit_aptitude_answer` RPC against `public.aptitude_answer_keys`; explanations are revealed only after a verified evaluation via `get_aptitude_question_feedback`.

### 4. Technical Preparation (`/app/interview/technical`, `/app/interview/technical/topics/:topicSlug`, `/app/interview/technical/:slug`)

- Structured around the **Technical Preparation Roadmap** (`35` topics across **Programming Fundamentals**, **Object-Oriented Programming**, **Data Structures and Algorithms**, **Database Management Systems**, **Operating Systems**, and **Computer Networks**).
- Each topic workspace (`/app/interview/technical/topics/:topicSlug`) includes curated study notes, learning objectives, topic-linked conceptual interview questions, and categorized external resources (`topic_resources` with student bookmarking and completion tracking in `student_resource_progress`).
- Question workspaces (`/app/interview/technical/:slug`) allow students to write practice responses and unlock protected reference answers (`interview_reference_answers`) via the `get_interview_question_reference` RPC.

### 5. Coding Practice (`/app/practice/coding` & `/app/practice/coding/:slug`)

- **100 DSA Problems – Placement Preparation (`100-dsa-placement-prep`):** Curated collection of `100` placement-focused Easy and Medium DSA problems linked to LeetCode and GeeksforGeeks, featuring difficulty and topic/pattern analytics, search/filter controls, attempt dates, personal notes, and statuses (`not_started`, `in_progress`, `solved`, `review`) stored in `public.dsa_problem_progress`.
- **Built-in Coding Workspace:** Includes a zero-dependency code editor supporting `Python`, `JavaScript`, `C++`, and `Java`, problem descriptions/examples, bookmarking, and unverified draft persistence (`status = 'attempted'`, `score = null`) in `public.practice_attempts`.
- **Execution Infrastructure Notice:** Live code execution and automated verdict grading are **not configured in production**. `requestCodeExecution()` in `src/services/codingService.js` intentionally returns `501 EXECUTION_PROVIDER_NOT_CONFIGURED`, and the UI clearly surfaces that Judge0 execution is **Coming Soon** (see [docs/infrastructure/local-judge0.md](docs/infrastructure/local-judge0.md) for the infrastructure security assessment).

### 6. Roadmaps (`/roadmaps`, `/roadmaps/:slug` & Cross-Module Sync)

- **Public Roadmap Previews:** Unauthenticated visitors can browse sample placement roadmaps at `/roadmaps` and `/roadmaps/:slug` (`src/data/sampleRoadmaps.js`).
- **Integrated Student Roadmaps:** Authenticated roadmap tracking is centralized inside **Company Applications** (per-company roadmaps) and the shared **Aptitude Preparation** and **Technical Preparation** roadmaps (`roadmaps`, `roadmap_items`, `student_roadmap_progress`, `roadmap_topic_mappings`). Legacy `/app/roadmaps` and `/app/roadmaps/:slug` routes redirect cleanly to `/app/companies`.

### 7. User Profile & Account Settings (`/app/profile`, `/app/onboarding`, `/app/settings`)

- **My Profile (`/app/profile`):** Update academic profile (`full_name`, `college_name`, `branch`, `graduation_year`, `avatar_url`), manage study preferences (`target_role`, `target_graduation_month`, `preferred_domains`, `daily_study_minutes`), and maintain verified/self-reported technical skills (`student_skill_progress`).
- **Onboarding (`/app/onboarding`):** Guided setup for academic profile and study preferences.
- **Account Settings (`/app/settings`):** Displays read-only Supabase Auth account email, email verification status, role (`Student` / `Administrator`), active status, password change form, and session sign-out.

### 8. Coming Soon Modules

The following routes are defined in `src/app/routes.js` and currently render the `ComingSoon` component in `src/app/router.jsx`:

- **Student Workspace:** Study Planner (`/app/planner` — schema exists in PostgreSQL, UI pending), Learning Resources (`/app/resources`), Practice Hub (`/app/practice`), Mock Tests (`/app/practice/mock-tests*`), HR & Behavioural Preparation (`/app/interview/hr*`), Mock Interviews (`/app/interviews/mock*`), Resume Builder (`/app/resume*`), Progress Analytics (`/app/analytics`).
- **Admin Console (`/admin*`):** Protected by `AdminRoute`; all admin management pages currently render `ComingSoon`.

---

## Screenshots & Visual Showcase

> **Placeholder Notice:** Production screenshots of the current authenticated Student Workspace are not yet committed to the repository. Add screenshots to `docs/screenshots/` and update the image paths below once captured. *(Note: `docs/baseline/` contains earlier Phase 0 baseline captures of the pre-redesign public pages.)*

| View | Preview Placeholder |
|---|---|
| **Public Landing Page (`/`)** | `<!-- TODO: Replace with ![Landing Page](docs/screenshots/landing.png) -->` *Screenshot placeholder — Public Hero, Module Showcase & Workflow* |
| **Student Dashboard (`/app/dashboard`)** | `<!-- TODO: Replace with ![Student Dashboard](docs/screenshots/dashboard.png) -->` *Screenshot placeholder — Readiness KPIs & Activity Overview* |
| **Company Applications & Roadmap (`/app/companies/:slug`)** | `<!-- TODO: Replace with ![Company Application Workspace](docs/screenshots/company-workspace.png) -->` *Screenshot placeholder — JD Analysis, Skill Gap & Personalized Roadmap* |
| **Aptitude & Technical Workspaces** | `<!-- TODO: Replace with ![Practice Workspaces](docs/screenshots/practice-workspaces.png) -->` *Screenshot placeholder — Topic Roadmaps & Server-Graded MCQs* |
| **100 DSA Tracker & Code Editor (`/app/practice/coding`)** | `<!-- TODO: Replace with ![Coding Practice](docs/screenshots/coding-practice.png) -->` *Screenshot placeholder — 100 DSA Collection & Multi-Language Draft Editor* |

---

## System Architecture

### Platform Architecture

```mermaid
flowchart TB
    Student["Student Browser (HTTPS)"] -->|"SPA Routing & Assets"| Frontend["React 19 + Vite 8 Frontend<br/>(JavaScript / JSX, CSS Tokens)"]

    subgraph ClientLayer["Client Application Layer (src/)"]
        Frontend --> Router["React Router v7 + Route Guards<br/>(ProtectedRoute, PublicOnlyRoute, AdminRoute)"]
        Frontend --> State["TanStack React Query v5 + Zustand v5"]
        Router --> Services["Application Services Layer<br/>(authService, dashboardService, companyApplicationsService,<br/>aptitudeService, interviewService, codingService, aiAnalysisProvider)"]
    end

    Services -->|"Supabase JS SDK (HTTPS + JWT)"| SupabaseGateway

    subgraph SupabaseGateway["Supabase Backend Platform"]
        Auth["Supabase Auth<br/>(PKCE Flow, Email Verification, Recovery)"]
        Postgres["PostgreSQL 17 Database<br/>(28 Tables, Triggers, SECURITY DEFINER RPCs)"]
        RLS["Row Level Security (RLS)<br/>& Column-Level Grants"]
        EdgeFn["Supabase Edge Function<br/>(analyze-job-application)"]
    end

    Postgres --- RLS
    EdgeFn -->|"Verify JWT & Active Profile"| Auth
    EdgeFn -->|"Optional Server-Side AI<br/>(GEMINI_API_KEY / OPENAI_API_KEY)"| Gemini["Google Gemini API<br/>(gemini-2.5-flash + fallbacks)"]
    Services -.->|"Automatic Fallback When AI Offline / Unconfigured"| Deterministic["Deterministic Local JD &<br/>Roadmap Engine (jobAnalysisEngine.js)"]
    Services -.->|"501 Not Configured (Planned)"| Judge0["Judge0 CE Code Execution<br/>(Not Configured in Production)"]
```

### Company Application & Preparation Workflow

```mermaid
flowchart LR
    A["1. Add Company & JD<br/>(/app/companies)"] --> B["2. Analyze Requirements<br/>(Gemini Edge Function or<br/>Deterministic Fallback)"]
    B --> C["3. Review Extracted Skills<br/>& Selection Rounds"]
    C --> D["4. Compute Skill Gaps<br/>Against Student Evidence"]
    D --> E["5. Generate Personalized<br/>Company Roadmap"]
    E --> F["6. Practice Linked Topics<br/>(Aptitude / Technical / 100 DSA)"]
    F --> G["7. Sync Global Skill Progress<br/>& Update Dashboard Readiness"]
```

---

## Technology Stack

| Layer | Technology | Role in Repository |
|---|---|---|
| **UI Framework** | **React `^19.3.1`**, **React DOM `^19.3.1`** | Component-based SPA interface using plain JavaScript / JSX (`scripts/check-js-only.js` enforces zero TypeScript files) |
| **Build Tooling** | **Vite `^8.3.6`**, **@vitejs/plugin-react `^6.1.2`** | Fast local HMR dev server and optimized production asset bundling |
| **Routing** | **React Router DOM `^7.18.7`** | Lazy-loaded route tree (`src/app/router.jsx`), route guards, and URL search-param tab state |
| **Server & Client State** | **@tanstack/react-query `^5.108.4`**, **Zustand `^5.1.0`** | Query caching/invalidation (`src/lib/queryClient.js`) and UI shell state (`src/stores/uiStore.js`) |
| **Forms & UX** | **react-hook-form `^7.93.0`**, **lucide-react `^1.83.0`**, **sonner `^2.0.8`** | Form validation, SVG icon system, and accessible toast notifications |
| **Styling** | **Plain CSS + Design Tokens** (`src/styles/tokens.css`) | Custom responsive stylesheets without external UI component libraries |
| **Backend & Database** | **Supabase (`@supabase/supabase-js ^2.119.2`)**, **PostgreSQL `17`** | Authentication, relational schema across 19 forward-only migrations, RLS policies, triggers, and RPCs |
| **Serverless & AI** | **Supabase Edge Functions (Deno)**, **Google Gemini API** (`gemini-2.5-flash`) | Authenticated `analyze-job-application` Edge Function for JD extraction and roadmap enrichment (with optional OpenAI server fallback and deterministic client fallback) |
| **Testing & Quality** | **Vitest `^5.1.2`**, **Testing Library**, **jsdom**, **ESLint `^10.14.0`**, **Prettier `^3.10.1`**, **pgTAP** | Unit/component tests, database RLS/RPC test suites (`supabase/tests/`), linting, formatting, and JS-only enforcement |
| **Hosting** | **Vercel** (`vercel.json`) | Static SPA hosting with client-side fallback rewrites, asset caching, and HTTP security headers |

---

## Project Folder Structure

```text
placementpilot/
├── docs/                              # Architecture, database, security & infrastructure docs
│   ├── baseline/                      # Phase 0 baseline screenshots (360, 768, 1280 px)
│   ├── infrastructure/local-judge0.md # Judge0 CE assessment & WSL2 cgroup v2 limitation report
│   ├── DATABASE.md                    # Core schema & RLS conventions
│   └── IMPLEMENTATION_STATUS.md       # Phase-by-phase delivery tracker
├── public/                            # Static favicon & icons
├── scripts/
│   └── check-js-only.js               # Enforces JavaScript-only policy (blocks .ts/.tsx/tsconfig)
├── src/
│   ├── app/
│   │   ├── guards/                    # ProtectedRoute, PublicOnlyRoute, AdminRoute
│   │   ├── providers.jsx              # ErrorBoundary, QueryClientProvider, AuthProvider, ToastProvider
│   │   ├── router.jsx                 # Lazy-loaded public, auth, student & admin routes
│   │   └── routes.js                  # Centralized route path constants
│   ├── components/
│   │   ├── aptitude/                  # Aptitude filters, question cards, options, feedback & stats
│   │   ├── auth/                      # Password field, strength indicator, sign-out button
│   │   ├── coding/                    # CodeEditor, Dsa100CollectionView, DsaProblemTrackerWorkspace
│   │   ├── common/                    # ComingSoon, EmptyState, ErrorBoundary, ErrorState, PageLoader
│   │   ├── companies/                 # Application modals, tabs (overview, requirements, skills, rounds, roadmap, analytics)
│   │   ├── dashboard/                 # Sidebar, Topbar, KPI cards, readiness & activity widgets
│   │   ├── interview/                 # Technical prep cards, answer editor, reference answer panel
│   │   ├── landing/                   # Public landing page sections
│   │   ├── layout/                    # PublicLayout, AuthLayout, StudentLayout, AdminLayout
│   │   ├── profile/                   # Academic profile, skills card & study preferences forms
│   │   └── ui/                        # Reusable accessible UI primitives (Button, Card, Modal, Tabs, etc.)
│   ├── data/                          # Static datasets (dsa100Problems.js, sampleRoadmaps.js, etc.)
│   ├── hooks/                         # React Query & feature hooks (useAuth, useDashboard, useCompanyApplications, etc.)
│   ├── lib/                           # queryClient.js
│   ├── pages/
│   │   ├── auth/                      # Login, Signup, ForgotPassword, ResetPassword, AuthCallback, CheckEmail
│   │   ├── dashboard/                 # StudentDashboard
│   │   ├── public/                    # Home, Features, Roadmaps, RoadmapPreview, About, TermsOfService, PrivacyPolicy, NotFound
│   │   └── student/                   # CompanyApplications, AptitudePractice, TechnicalInterview, CodingPractice, Profile, Settings
│   ├── services/                      # Supabase data access, AI provider bridge, JD engine, roadmap & progress sync
│   ├── shared/                        # Framework-agnostic constants, errors, supabaseRegistry, utils, authService
│   ├── stores/                        # uiStore.js (Zustand)
│   └── styles/                        # tokens.css & publicPages.css
├── supabase/
│   ├── functions/
│   │   └── analyze-job-application/   # Deno Edge Function (Gemini/OpenAI JD analysis & roadmap enrichment)
│   ├── migrations/                    # 19 timestamped forward-only SQL migrations
│   ├── tests/                         # 9 pgTAP SQL test suites for RLS, RPCs & schema integrity
│   └── config.jsonc                   # Local Supabase stack configuration (Postgres 17)
├── tests/
│   └── setup.js                       # Vitest + Testing Library setup
├── .env.example                       # Safe frontend environment variable template
├── eslint.config.js                   # ESLint flat config (with src/shared isolation & no-danger rules)
├── package.json                       # Scripts and dependencies
├── vercel.json                        # Vercel SPA rewrites & security headers
└── vite.config.js                     # Vite + Vitest configuration
```

---

## Database Architecture & Major Tables

All database objects reside in the `public` schema (linked to Supabase `auth.users`) and are managed through **19 forward-only migrations** in `supabase/migrations/`.

| Domain | Major Tables | Purpose |
|---|---|---|
| **Identity & Preferences** | `profiles`, `student_preferences` | Auto-provisioned user profile (`student` / `admin` role, active flag) and onboarding/study targets |
| **Curriculum & Roadmaps** | `roadmaps`, `roadmap_items`, `student_roadmap_progress`, `roadmap_topic_mappings`, `topic_resources`, `student_resource_progress` | Shared Aptitude (`22` topics) & Technical (`35` topics) curriculum, student completion state, curated topic resources, and mapping catalog |
| **Practice & Evaluation** | `questions`, `practice_attempts`, `aptitude_answer_keys`, `interview_reference_answers`, `bookmarks` | Published questions across domains, student attempts, server-only aptitude keys, protected interview reference answers, and polymorphic bookmarks |
| **100 DSA Collection** | `dsa_problem_progress` | Per-student status (`not_started`, `in_progress`, `solved`, `review`), attempt date, personal notes, and timestamps for the 100 DSA problems |
| **Company Applications Hub** | `canonical_skills`, `student_skill_progress`, `company_applications`, `application_skills`, `application_rounds`, `application_round_skills`, `application_skill_assessments` | Canonical skill taxonomy, global student skill mastery, applications, extracted/manual skills, ordered rounds, and skill-gap assessments |
| **Personalized Roadmaps & Sync** | `application_roadmaps`, `application_roadmap_modules`, `application_roadmap_topics`, `application_roadmap_topic_resources`, `roadmap_progress_events` | Phased per-application roadmaps, linked topic study state, resource links, and idempotent progress event logs |
| **Study Planner *(Schema Ready)*** | `study_tasks`, `study_timer_sessions` | Student study task scheduling and server-backed timer session RPCs (DB/RLS implemented; `/app/planner` UI currently `ComingSoon`) |

### Key Database RPCs & Security Triggers

- `handle_new_user()` — Trigger on `auth.users` that provisions `public.profiles` with forced `'student'` role and `is_active = true`.
- `protect_profile_privileged_columns()` — Prevents tampering with `id`, `role`, and `is_active` on `public.profiles`.
- `submit_aptitude_answer()` & `get_aptitude_question_feedback()` — `SECURITY DEFINER` RPCs with advisory transaction locks for atomic server-side MCQ grading and gated feedback.
- `get_interview_question_reference()` — `SECURITY DEFINER` RPC returning `interview_reference_answers` only to authenticated active students for published questions.
- `reorder_application_rounds()` — Transactional RPC with deferred unique constraints to reorder company selection rounds safely.

---

## Authentication & Authorization

PlacementPilot uses **Supabase Auth** configured in `src/services/supabase.js` with **PKCE** (`flowType: "pkce"`, `detectSessionInUrl: false`) so `AuthCallback.jsx` and `ResetPassword.jsx` explicitly handle URL code/token exchange without React StrictMode race conditions.

- **Auth Flows:** Registration (`/signup`, `/register`), Email Verification (`/check-email` & `/auth/callback`), Login (`/login`), Forgot Password (`/forgot-password`), Password Reset (`/reset-password`), and Signed-in Password Change (`/app/settings`).
- **Route Guards (`src/app/guards/`):**
  - `PublicOnlyRoute`: Redirects authenticated active users away from `/login`, `/register`, `/signup`, and `/forgot-password` to `/app/dashboard` (or safe `location.state.from`).
  - `ProtectedRoute`: Blocks unauthenticated users, routes active `PASSWORD_RECOVERY` sessions to `/reset-password`, and blocks inactive profiles (`profile.is_active === false`).
  - `AdminRoute`: Restricts `/admin/*` routes strictly to active users with `profile.role === "admin"`.
- **Database Enforcement:** PostgreSQL RLS policies use `auth.uid()`, `public.assert_active_user()`, and `public.is_admin()` so authorization is enforced at the database boundary regardless of client state.

---

## Installation & Local Setup

### Prerequisites

- **Node.js LTS** and **npm** (developed on Windows with Node.js / npm)
- **Git** (`git config --global core.autocrlf false` recommended on Windows; `.gitattributes` enforces LF line endings)
- A **Supabase project** (Cloud Supabase project or local Supabase CLI + Docker Desktop)

### 1. Clone the Repository

```powershell
git clone https://github.com/Jyothiseeram/placementpilot.git
cd placementpilot
```

### 2. Install Dependencies

```powershell
npm install
```

### 3. Configure Frontend Environment Variables

Copy `.env.example` to `.env.local` and populate your Supabase project credentials:

**Windows PowerShell:**

```powershell
Copy-Item .env.example .env.local
```

**macOS / Linux (Bash):**

```bash
cp .env.example .env.local
```

Update `.env.local` with your Supabase URL and publishable/anon key (never commit `.env.local`).

### 4. Supabase Configuration (Cloud or Local)

#### Option A: Connect to a Cloud Supabase Project

1. Apply all migrations in `supabase/migrations/` to your Supabase project using the Supabase CLI (`npx supabase link --project-ref <your-project-ref>` followed by `npx supabase db push`).
2. Configure Authentication redirect URLs in Supabase Dashboard (`Authentication -> URL Configuration`) to include `http://localhost:5173/auth/callback` and `http://localhost:5173/reset-password` (plus your Vercel production URLs).
3. *(Optional for AI JD analysis)* Deploy the `analyze-job-application` Edge Function and set `GEMINI_API_KEY` and `ALLOWED_ORIGINS` in Supabase Edge Function secrets.

#### Option B: Run Supabase Locally (Requires Docker)

```powershell
npx supabase start
npx supabase db reset
```

Local Supabase services (from `supabase/config.jsonc`):

- **API / PostgREST:** `http://127.0.0.1:54321`
- **PostgreSQL 17:** `127.0.0.1:54322`
- **Supabase Studio:** `http://127.0.0.1:54323`
- **Mailpit (local auth emails):** `http://127.0.0.1:54324`

---

## Environment Variables

### Frontend Variables (`.env.local` — Public Only)

| Variable | Required | Description |
|---|---|---|
| `VITE_SUPABASE_URL` | Yes | Public Supabase project URL (must use `https://` in non-local production deployments) |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Yes* | Public Supabase publishable key (`sb_publishable_...`) safe for browser use |
| `VITE_SUPABASE_ANON_KEY` | Fallback* | Supported by `src/services/supabase.js` if `VITE_SUPABASE_PUBLISHABLE_KEY` is unset |

> **Never** place `service_role`, `sb_secret_...`, `GEMINI_API_KEY`, or `OPENAI_API_KEY` in any `VITE_*` variable. `validateSupabaseEnv()` explicitly rejects `sb_secret_` or `service_role` keys in browser code.

### Edge Function Secrets (`analyze-job-application` — Server-Side Only)

| Variable | Required | Description |
|---|---|---|
| `SUPABASE_URL` | Yes | Injected/configured Supabase project URL for server-side JWT verification |
| `SUPABASE_ANON_KEY` | Yes | Anon key used with the caller's `Authorization` header to verify active user profile via RLS |
| `GEMINI_API_KEY` | Optional | Google Gemini API key (`x-goog-api-key`) for `analyze_jd` and `enrich_roadmap` actions. If unset, frontend falls back cleanly to deterministic analysis |
| `GEMINI_MODEL` | Optional | Defaults to `gemini-2.5-flash` (with fallbacks `gemini-3.1-flash-lite`, `gemini-flash-latest`) |
| `OPENAI_API_KEY` | Optional | Optional server-side fallback provider if `GEMINI_API_KEY` is not set |
| `OPENAI_MODEL` | Optional | Defaults to `gpt-4o-mini` when using the OpenAI fallback |
| `ALLOWED_ORIGINS` | Recommended | Comma-separated exact HTTP/HTTPS origins allowed for browser CORS requests (e.g., `https://your-app.vercel.app,http://localhost:5173`) |

---

## Running the Application

Start the Vite development server:

```powershell
npm run dev
```

Open `http://localhost:5173` in your browser.

To preview a production build locally:

```powershell
npm run build
npm run preview
```

---

## Build, Lint & Testing Commands

All scripts are defined in `package.json`:

| Command | Tool | Purpose |
|---|---|---|
| `npm run dev` | Vite | Start local development server on port `5173` |
| `npm run build` | Vite | Generate production static bundle in `dist/` |
| `npm run preview` | Vite | Serve the `dist/` production build locally |
| `npm run lint` | ESLint | Run ESLint across all `.js` / `.jsx` files (including `src/shared/` isolation and `no-danger` rules) |
| `npm test` | Vitest | Run frontend unit and component tests in `jsdom` (`vitest run`) |
| `npm run check:js-only` | Node script | Verify zero TypeScript files (`.ts`, `.tsx`, `tsconfig*.json`) exist in the repository |
| `npm run format` | Prettier | Check formatting consistency across the workspace |

To run PostgreSQL pgTAP security and schema tests against a local Supabase stack:

```powershell
npx supabase test db
```

---

## Deployment Instructions

PlacementPilot is configured for **Vercel** static SPA deployment via `vercel.json` and **Supabase Cloud** for backend services:

1. **Supabase Cloud Setup:**
   - Push migrations from `supabase/migrations/` to your production Supabase project.
   - Deploy the Edge Function (`npx supabase functions deploy analyze-job-application`) and set server-side secrets (`GEMINI_API_KEY`, `ALLOWED_ORIGINS`, etc.).
   - In Supabase Auth URL configuration, set **Site URL** to your production Vercel URL and add `/auth/callback` and `/reset-password` to **Redirect URLs**.
2. **Vercel Setup:**
   - Import `https://github.com/Jyothiseeram/placementpilot` into Vercel (Framework Preset: **Vite**, Build Command: `npm run build`, Output Directory: `dist`).
   - Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` in **Vercel Project Settings -> Environment Variables**.
   - `vercel.json` automatically handles SPA route rewrites (`/(.*) -> /index.html`), immutable caching for `/assets/*`, and HTTP security headers (`X-Content-Type-Options`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`, `Strict-Transport-Security`, and `Content-Security-Policy`).

---

## Security Considerations

The following security controls are implemented and verified in source code, migrations, and configuration:

- **PostgreSQL Row Level Security (RLS) & Least-Privilege Grants:** Every table in `public` enables RLS, revokes default privileges from `PUBLIC`, `anon`, and `authenticated`, and grants explicit table/column permissions (e.g., preventing authenticated users from updating `profiles.role`, `profiles.is_active`, or `practice_attempts.is_correct` / `evaluated_at`).
- **Server-Side Answer Key & Reference Isolation:** `public.aptitude_answer_keys`, `questions.answer_explanation`, and `public.interview_reference_answers` are inaccessible to direct student queries. Grading and reference retrieval execute strictly inside `SECURITY DEFINER` PostgreSQL RPCs with `SET search_path = ''`.
- **Client-Side Secret Protection:** `validateSupabaseEnv()` (`src/services/supabase.js`) rejects `sb_secret_` and `service_role` tokens, and blocks `localhost` or non-HTTPS Supabase URLs when running on a non-local origin.
- **Edge Function Hardening (`supabase/functions/analyze-job-application/`):**
  - Verifies caller JWT via `supabase.auth.getUser()` and confirms `profiles.is_active === true` via `verifyActiveCallerProfile()`.
  - Enforces strict exact-origin CORS allowlisting (`ALLOWED_ORIGINS`) with no wildcard `*`.
  - Applies input length limits (`MAX_JD_LEN = 20000`) and per-user sliding-window rate limiting (`15` requests/minute per isolate).
  - Wraps untrusted job descriptions in `<UNTRUSTED_COMPANY_INPUT>` / `<UNTRUSTED_JOB_DESCRIPTION>` XML tags with prompt-injection system instructions and validates structured JSON output before returning to the client.
- **Frontend XSS & Header Hardening:** ESLint explicitly forbids `dangerouslySetInnerHTML`, and `vercel.json` sets `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Strict-Transport-Security`, and `frame-ancestors 'none'`.

---

## Current Limitations & Upcoming Improvements

- **Live Code Execution Not Configured:** The coding workspace saves multi-language code drafts (`python`, `javascript`, `cpp`, `java`) and tracks the 100 DSA problem sheet, while Run/Submit execution returns `501 EXECUTION_PROVIDER_NOT_CONFIGURED` until a dedicated Linux cgroup-v1 Judge0 CE host and execution Edge Function are provisioned.
- **Coming Soon Modules:** Study Planner UI (`/app/planner`), Learning Resources Hub (`/app/resources`), Mock Tests, HR & Behavioural Prep, Mock Interviews, Resume Builder, Progress Analytics, and the Admin Console currently render `ComingSoon` placeholders.
- **Account Deletion & Legal Dates:** As noted in `PrivacyPolicy.jsx`, self-service full account deletion is not yet available in the UI, and public-beta legal placeholder fields (`[support email]`, effective date, retention timelines) remain to be finalized prior to general launch.
- **In-Memory Edge Rate Limiter:** The current rate limiter in `analyze-job-application` operates per Deno isolate (`Map`); distributed rate limiting (e.g., Redis/KV or Postgres-backed) is recommended as traffic scales.
- **Screenshots:** Product showcase screenshots in this README are placeholders pending final capture from the deployed build.

---

## Future Roadmap

- [ ] Provision isolated Judge0 CE execution backend + `judge-submit` Edge Function and `coding_test_cases` grading schema (Phase 10B)
- [ ] Build Study Planner UI on top of the existing `study_tasks` and `study_timer_sessions` schema
- [ ] Implement HR & Behavioural question bank (`/app/interview/hr`) and Mock Interview sessions (`/app/interviews/mock`)
- [ ] Implement Resume Builder (`/app/resume`), Mock Tests (`/app/practice/mock-tests`), and Progress Analytics (`/app/analytics`)
- [ ] Complete Admin Console (`/admin/*`) for curriculum, question bank, and user moderation workflows
- [ ] Add self-service account deletion and data export controls
- [ ] Explore React Native mobile companion app after web stability milestones

---

## Contribution Guidelines

This repository is currently maintained as a private/personal project (`"private": true` in `package.json`). If contributions are opened or you are collaborating on a fork:

1. **Follow Project Standards:**
   - **JavaScript Only:** Do not add TypeScript files (`.ts`, `.tsx`, `tsconfig.json`); verify with `npm run check:js-only`.
   - **Respect Layer Boundaries:** Keep `src/shared/` framework-agnostic (enforced by `eslint.config.js`).
   - **Forward-Only Migrations:** Add new timestamped files under `supabase/migrations/` rather than editing applied migrations; pair schema changes with pgTAP tests in `supabase/tests/`.
2. **Verify Before Opening a PR:**
   - Run `npm run lint`, `npm test`, `npm run check:js-only`, and `npm run build`.
   - Never commit `.env.local`, API keys, tokens, or service-role secrets.

---

## License

No `LICENSE` file is currently present in this repository, and `package.json` is marked `"private": true`. All rights are reserved by the repository owner until an explicit open-source or commercial license is added.

---

## Author & Contact Information

**Jyothi Seeram**

- **GitHub:** [@Jyothiseeram](https://github.com/Jyothiseeram)
- **Repository:** [https://github.com/Jyothiseeram/placementpilot](https://github.com/Jyothiseeram/placementpilot)
- **Issues & Feedback:** [GitHub Issues](https://github.com/Jyothiseeram/placementpilot/issues)
- **Email:** `[INSERT CONTACT EMAIL]`

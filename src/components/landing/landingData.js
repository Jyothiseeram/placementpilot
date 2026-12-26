import {
  Activity,
  BarChart3,
  BookOpen,
  Brain,
  Building2,
  Calculator,
  CheckCircle2,
  ClipboardList,
  Code2,
  Compass,
  Cpu,
  FolderKanban,
  GitBranch,
  Layers,
  LayoutDashboard,
  Map,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Target,
  TrendingUp,
  UserCheck,
} from "lucide-react";

export const HERO_TRUST_ITEMS = [
  "Personalized preparation",
  "Progress tracking",
  "Structured learning",
];

export const PROBLEM_ITEMS = [
  {
    title: "Preparing without a structured plan",
    description:
      "Jumping between disconnected playlists and random tutorials leaves students unsure which topic actually matters next.",
    icon: Compass,
  },
  {
    title: "Not knowing which skills companies expect",
    description:
      "Job descriptions list dozens of expectations, making it difficult to pinpoint the exact concepts and rounds a company tests.",
    icon: Target,
  },
  {
    title: "Tracking applications across different platforms",
    description:
      "Spreadsheets, sticky notes, and browser bookmarks quickly fall out of sync with upcoming rounds and study priorities.",
    icon: FolderKanban,
  },
  {
    title: "Practicing without measuring progress",
    description:
      "Solving isolated problems hides weak subjects and gives no reliable view of how ready you are for upcoming drives.",
    icon: Activity,
  },
];

export const HOME_FEATURES = [
  {
    id: "companies",
    title: "Company Applications",
    description:
      "Manage company applications, job descriptions, responsibilities, selection rounds, and required skills.",
    icon: Building2,
    moduleTab: "companies",
    ctaLabel: "Preview applications",
  },
  {
    id: "roadmap",
    title: "Personalized Roadmaps",
    description:
      "Automatically generate company-specific preparation roadmaps based on job requirements and skill gaps.",
    icon: Map,
    moduleTab: "roadmap",
    ctaLabel: "Preview roadmap",
  },
  {
    id: "aptitude",
    title: "Aptitude Practice",
    description:
      "Practice quantitative aptitude, logical reasoning, verbal ability, and other assessment topics with progress tracking.",
    icon: Brain,
    moduleTab: "aptitude",
    ctaLabel: "Preview aptitude",
  },
  {
    id: "technical",
    title: "Technical Preparation",
    description:
      "Organize technical subjects, concepts, interview questions, and learning progress.",
    icon: Cpu,
    moduleTab: "technical",
    ctaLabel: "Preview technical prep",
  },
  {
    id: "coding",
    title: "Coding Practice",
    description:
      "Practice DSA problems, track solved questions, and monitor coding performance.",
    icon: Code2,
    moduleTab: "coding",
    ctaLabel: "Preview coding tracker",
  },
  {
    id: "dashboard",
    title: "Student Dashboard",
    description:
      "Monitor overall preparation, completed topics, coding activity, aptitude performance, and placement readiness.",
    icon: LayoutDashboard,
    moduleTab: "dashboard",
    ctaLabel: "Preview dashboard",
  },
];

export const HOW_IT_WORKS_STEPS = [
  {
    step: "01",
    title: "Add Your Target Companies",
    description:
      "Enter company details, job descriptions, and hiring requirements.",
    icon: ClipboardList,
  },
  {
    step: "02",
    title: "Identify Skill Gaps",
    description:
      "Compare company requirements with your existing skills and preparation progress.",
    icon: Target,
  },
  {
    step: "03",
    title: "Follow Your Roadmap",
    description:
      "Get a structured preparation plan connected to technical and aptitude modules.",
    icon: GitBranch,
  },
  {
    step: "04",
    title: "Track Your Progress",
    description:
      "Monitor completed topics, coding performance, and overall readiness.",
    icon: TrendingUp,
  },
];

export const WHY_DIFFERENTIATORS = [
  {
    title: "Company-specific preparation",
    description:
      "Every target role translates into explicit skill requirements, round checklists, and a dedicated preparation sequence.",
    icon: Building2,
  },
  {
    title: "Centralized placement preparation",
    description:
      "Replace scattered spreadsheets, bookmarks, and topic lists with one cohesive workspace built for placement season.",
    icon: Layers,
  },
  {
    title: "Connected learning modules",
    description:
      "Topics inside your company roadmap link directly to the exact Technical Preparation and Aptitude Practice workspaces.",
    icon: GitBranch,
  },
  {
    title: "Dynamic progress synchronization",
    description:
      "Completing a topic or solving practice problems automatically syncs coverage across all matching company applications.",
    icon: RefreshCw,
  },
  {
    title: "Skill-gap identification",
    description:
      "Inspect covered, partially mastered, revision-needed, and new skills against your verified PlacementPilot practice history.",
    icon: Target,
  },
  {
    title: "One unified preparation dashboard",
    description:
      "See active applications, coding stats, aptitude accuracy, technical completion, and overall readiness in a single view.",
    icon: LayoutDashboard,
  },
];

export const SHOWCASE_MODULES = [
  {
    id: "dashboard",
    label: "Student Dashboard",
    routeLabel: "/app/dashboard",
    icon: LayoutDashboard,
    title: "Unified Student Readiness Dashboard",
    description:
      "Monitor overall placement readiness, active company applications, aptitude accuracy, technical topic mastery, and DSA coding volume in one live view.",
  },
  {
    id: "companies",
    label: "Company Applications",
    routeLabel: "/app/companies",
    icon: Building2,
    title: "Company Applications & Skill Gap Matrix",
    description:
      "Track application status independently from preparation coverage, store job descriptions and selection rounds, and analyze required vs. covered skills.",
  },
  {
    id: "roadmap",
    label: "Personalized Roadmap",
    routeLabel: "/app/companies/:id?tab=roadmap",
    icon: Map,
    title: "Company-Specific Preparation Roadmap",
    description:
      "Organize preparation by skill category or hiring phase, filter by priority or difficulty, and jump straight into linked learning modules.",
  },
  {
    id: "aptitude",
    label: "Aptitude Practice",
    routeLabel: "/app/practice/aptitude",
    icon: Brain,
    title: "Structured Aptitude Preparation",
    description:
      "Follow a 22-topic curriculum across Quantitative Aptitude, Logical Reasoning, and Verbal Ability with curated resources and MCQ accuracy tracking.",
  },
  {
    id: "technical",
    label: "Technical Preparation",
    routeLabel: "/app/interview/technical",
    icon: Cpu,
    title: "CS Core & Technical Preparation",
    description:
      "Master 35 structured topics across Programming Fundamentals, OOP, DSA, DBMS & SQL, OS, and Computer Networks with confidence tracking.",
  },
  {
    id: "coding",
    label: "Coding Practice",
    routeLabel: "/app/practice/coding",
    icon: Code2,
    title: "100 DSA Problems & Coding Workspace",
    description:
      "Work through the curated 100 DSA Problems placement collection, track status across Easy/Medium/Hard tiers, and bookmark problems for revision.",
  },
];

export const READINESS_BREAKDOWN_PREVIEW = [
  { label: "DSA & Coding Mastery", weight: "35%", sampleScore: 76 },
  { label: "Aptitude Accuracy & Coverage", weight: "25%", sampleScore: 82 },
  { label: "Technical Interview Confidence", weight: "15%", sampleScore: 70 },
  { label: "HR & Behavioural Readiness", weight: "10%", sampleScore: 75 },
  { label: "Active Roadmap Progress", weight: "10%", sampleScore: 68 },
  { label: "Primary Resume Completeness", weight: "5%", sampleScore: 100 },
];

export const FEATURE_MODULES_GROUPED = [
  {
    group: "Foundation & Security",
    subtitle: "Start with structure, clarity, and isolated student workspaces.",
    modules: [
      {
        title: "1. Student Dashboard",
        description:
          "Unified readiness overview with active applications, aptitude accuracy, technical mastery, and coding volume.",
        icon: Sparkles,
      },
      {
        title: "2. Onboarding & Student Profile",
        description:
          "Capture college, branch, graduation year, target role, skills inventory, and daily study goal.",
        icon: UserCheck,
      },
      {
        title: "3. Authentication & Row-Level Security",
        description:
          "Verified email signup, password reset, protected routes, and Supabase row-level data isolation.",
        icon: ShieldCheck,
      },
    ],
  },
  {
    group: "Company Applications & Personalized Roadmaps",
    subtitle: "Turn real job descriptions into structured preparation sequences.",
    modules: [
      {
        title: "4. Company Application Tracker",
        description:
          "Manage target roles, hiring rounds, application statuses, and job descriptions in one place.",
        icon: Building2,
      },
      {
        title: "5. Skill Gap & Job Description Analysis",
        description:
          "Extract required skills from job descriptions and compare them against your verified practice evidence.",
        icon: Target,
      },
      {
        title: "6. Personalized Company Roadmaps",
        description:
          "Generate role-specific study roadmaps organized by hiring phase or category with live topic synchronization.",
        icon: Map,
      },
    ],
  },
  {
    group: "Core Practice Workspaces",
    subtitle: "Focused daily preparation synced with your student dashboard.",
    modules: [
      {
        title: "7. Aptitude Preparation (22 Topics)",
        description:
          "Study Quantitative Aptitude, Logical Reasoning, and Verbal Ability with curated resources and verified MCQ grading.",
        icon: Calculator,
      },
      {
        title: "8. Technical Preparation (35 Topics)",
        description:
          "Master CS core subjects across OOP, DSA, DBMS & SQL, OS, and Computer Networks with draft responses and model answers.",
        icon: BookOpen,
      },
      {
        title: "9. Coding Practice & 100 DSA Tracker",
        description:
          "Work through the curated 100 DSA Problems placement tracker and save coding drafts in the built-in editor (live execution coming soon).",
        icon: Code2,
      },
    ],
  },
];

export const PRACTICE_CATEGORIES = [
  {
    title: "100 DSA & Coding Practice",
    badge: "Problem Tracker & Drafts",
    description:
      "Work through the curated 100 DSA Problems placement list, track status by difficulty and pattern, and save coding drafts.",
    bullets: ["Difficulty & pattern filters", "External solve links & notes", "Saved code drafts (live execution coming soon)"],
    icon: Code2,
  },
  {
    title: "Aptitude & Reasoning",
    badge: "22 Structured Topics",
    description:
      "Build speed and accuracy across Quantitative Aptitude, Logical Reasoning, and Verbal Ability with instant answer feedback.",
    bullets: ["22 curated topics", "Concept checklists & resources", "Verified MCQ grading"],
    icon: Calculator,
  },
  {
    title: "Technical Preparation",
    badge: "35 CS Core Topics",
    description:
      "Revise Programming, OOP, DSA, DBMS & SQL, OS, and Computer Networks with curated links, response drafts, and model answers.",
    bullets: ["35 structured topics", "Practice response revisions", "Revealable reference answers"],
    icon: BookOpen,
  },
  {
    title: "Company-Specific Roadmaps",
    badge: "Role Focused",
    description:
      "Connect your target company job descriptions to personalized skill-gap matrices, hiring rounds, and topic roadmaps.",
    bullets: ["JD skill extraction", "Round checklists", "Synced progress across modules"],
    icon: Building2,
  },
];

export const ABOUT_PILLARS = [
  {
    title: "Built for Real Campus Drives",
    description:
      "Designed around the actual stages engineering students face: online aptitude tests, DSA coding rounds, core CS technical interviews, and application tracking.",
    icon: CheckCircle2,
  },
  {
    title: "Honest Over Inflated Metrics",
    description:
      "Readiness and mastery reflect verified aptitude evaluations, completed curriculum topics, and real practice coverage rather than vanity scores.",
    icon: BarChart3,
  },
  {
    title: "Privacy & Security First",
    description:
      "Every student's practice history, company applications, and skill assessments are protected with Supabase authentication and row-level security isolation.",
    icon: ShieldCheck,
  },
];

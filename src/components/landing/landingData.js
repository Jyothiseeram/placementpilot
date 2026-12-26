import {
  Activity,
  BarChart3,
  BookOpen,
  Brain,
  Briefcase,
  Building2,
  Calculator,
  CheckCircle2,
  ClipboardList,
  Code2,
  Compass,
  Cpu,
  FileText,
  FolderKanban,
  GitBranch,
  Layers,
  LayoutDashboard,
  Map,
  MessageSquare,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Target,
  Timer,
  TrendingUp,
  UserCheck,
  Users,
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
    group: "Foundation & Guidance",
    subtitle: "Start with structure, clarity, and a personalised workspace.",
    modules: [
      {
        title: "1. Student Dashboard",
        description:
          "Daily overview with roadmap progress, next recommended task, streak summary, and readiness status.",
        icon: Sparkles,
      },
      {
        title: "2. Onboarding & Student Profile",
        description:
          "Capture college, branch, CGPA, target role, coding links, and profile completeness tracking.",
        icon: UserCheck,
      },
      {
        title: "3. Learning Roadmaps",
        description:
          "Browse, enrol, and track section-by-section completion across role-focused study plans.",
        icon: Map,
      },
      {
        title: "4. Authentication & Role Security",
        description:
          "Verified email signup, password reset, session protection, and row-level data isolation.",
        icon: ShieldCheck,
      },
    ],
  },
  {
    group: "Core Practice Banks",
    subtitle: "Every round of campus hiring covered in one unified bank.",
    modules: [
      {
        title: "5. DSA & Coding Practice",
        description:
          "Topic and difficulty filters, starter templates, bookmarks, private notes, and problem workspace.",
        icon: Code2,
      },
      {
        title: "6. Aptitude Topic Practice",
        description:
          "Quantitative, logical, verbal, and DI multiple-choice drills with instant step-by-step explanations.",
        icon: Calculator,
      },
      {
        title: "7. Timed Aptitude Mock Tests",
        description:
          "Server-timed assessments with question palettes, autosaved responses, and topic breakdowns.",
        icon: Timer,
      },
      {
        title: "8. Technical Interview Bank",
        description:
          "Curated OOP, DBMS, OS, CN, and SQL questions with hidden model answers and confidence tracking.",
        icon: BookOpen,
      },
      {
        title: "9. HR & Behavioural Prep",
        description:
          "Common HR questions paired with STAR frameworks so your stories stay crisp and authentic.",
        icon: MessageSquare,
      },
    ],
  },
  {
    group: "Companies, Resumes & Mocks",
    subtitle: "Translate preparation into placement-ready deliverables.",
    modules: [
      {
        title: "10. Company-Specific Prep",
        description:
          "Hiring process timelines, eligibility criteria, round tips, target lists, and tagged questions.",
        icon: Building2,
      },
      {
        title: "11. Resume Builder & Private Storage",
        description:
          "Build ATS-friendly resumes with live preview and PDF export, or securely store uploaded PDFs.",
        icon: FileText,
      },
      {
        title: "12. Self-Assessed Mock Interviews",
        description:
          "Run timed technical or HR mock templates, take answer notes, and review weakest questions.",
        icon: Briefcase,
      },
    ],
  },
  {
    group: "Analytics & Administration",
    subtitle: "Honest feedback loops for students and placement teams.",
    modules: [
      {
        title: "13. Progress Analytics & Readiness Score",
        description:
          "Daily activity charts, first-attempt topic mastery, streaks, and a transparent readiness score.",
        icon: BarChart3,
      },
      {
        title: "14. Admin Content & User Console",
        description:
          "Manage topics, roadmaps, questions, companies, mock tests, bulk imports, and user roles.",
        icon: Users,
      },
    ],
  },
];

export const PRACTICE_CATEGORIES = [
  {
    title: "DSA & Coding Problems",
    badge: "Problem Workspace",
    description:
      "Practise data structures and algorithms sorted by topic, difficulty, and company with starter templates and private notes.",
    bullets: ["Topic & difficulty filters", "Starter templates", "Bookmarks & notes"],
    icon: Code2,
  },
  {
    title: "Aptitude & Reasoning",
    badge: "Instant Explanations",
    description:
      "Build speed and accuracy across Quantitative Aptitude, Logical Reasoning, Verbal Ability, and Data Interpretation.",
    bullets: ["Step-by-step solutions", "Topic accuracy tracking", "Bookmark tricky sets"],
    icon: Calculator,
  },
  {
    title: "Timed Mock Tests",
    badge: "Exam Simulation",
    description:
      "Take full-length timed assessments with question review palettes, negative marking support, and per-topic scorecards.",
    bullets: ["Autosaved progress", "Per-topic breakdown", "Review with explanations"],
    icon: Timer,
  },
  {
    title: "Technical Interviews",
    badge: "CS Core Subjects",
    description:
      "Revise OOP, DBMS, Operating Systems, Computer Networks, and SQL with model answers and confidence self-ratings.",
    bullets: ["Think-first reveal flow", "Key points checklist", "1–5 confidence rating"],
    icon: BookOpen,
  },
  {
    title: "HR & Behavioural",
    badge: "STAR Framework",
    description:
      "Prepare clear, memorable answers for strengths, leadership, conflict resolution, and career goals.",
    bullets: ["STAR structure hints", "Private answer notes", "Next unpractised queue"],
    icon: MessageSquare,
  },
  {
    title: "Company-Tagged Sets",
    badge: "Drive Focused",
    description:
      "Focus on questions linked to your target companies alongside hiring round timelines and preparation tips.",
    bullets: ["Round-by-round guides", "Target company list", "Progress per company"],
    icon: Building2,
  },
];

export const ABOUT_PILLARS = [
  {
    title: "Built for Real Campus Drives",
    description:
      "Designed around the actual stages engineering students face: online aptitude tests, coding rounds, core CS interviews, and HR conversations.",
    icon: CheckCircle2,
  },
  {
    title: "Honest Over Inflated Metrics",
    description:
      "Readiness and mastery reflect first-attempt accuracy and real coverage rather than vanity streaks or repeated guesses.",
    icon: BarChart3,
  },
  {
    title: "Privacy & Security First",
    description:
      "Private resumes stay in private storage with short-lived links, and every student's practice history is isolated.",
    icon: ShieldCheck,
  },
];

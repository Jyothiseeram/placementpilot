import {
  BarChart3,
  BookOpen,
  Briefcase,
  Building2,
  Calculator,
  CheckCircle2,
  Code2,
  FileText,
  Layers,
  Map,
  MessageSquare,
  ShieldCheck,
  Sparkles,
  Target,
  Timer,
  TrendingUp,
  UserCheck,
  Users,
} from "lucide-react";

export const PROBLEM_ITEMS = [
  {
    title: "Scattered Preparation",
    description:
      "Students juggle separate sites for coding, aptitude tests, interview notes, and resumes without seeing the big picture.",
    icon: Layers,
  },
  {
    title: "No Clear Sequence",
    description:
      "Without a role-based roadmap, it is hard to know what to study next or how much time to invest per subject.",
    icon: Map,
  },
  {
    title: "Blind Readiness",
    description:
      "Solving random questions hides weak topics. Students walk into placement drives unsure if they are truly ready.",
    icon: Target,
  },
];

export const HOME_FEATURES = [
  {
    title: "Role-Based Roadmaps",
    description:
      "Follow step-by-step preparation plans tailored to SDE, full-stack, analyst, and campus placement tracks.",
    icon: Map,
  },
  {
    title: "DSA & Coding Bank",
    description:
      "Practise curated coding problems filtered by topic, difficulty, and company tags with personal notes.",
    icon: Code2,
  },
  {
    title: "Aptitude & Mock Tests",
    description:
      "Drill quant, logical, and verbal MCQs with instant explanations plus timed full-length mock tests.",
    icon: Calculator,
  },
  {
    title: "Technical Interview Prep",
    description:
      "Revise OOP, DBMS, OS, Computer Networks, and SQL with model answers and confidence ratings.",
    icon: BookOpen,
  },
  {
    title: "HR & Behavioural Bank",
    description:
      "Structure clear answers using proven frameworks like STAR and save personal talking points.",
    icon: MessageSquare,
  },
  {
    title: "Company-Specific Tracks",
    description:
      "Review hiring rounds, eligibility rules, preparation tips, and tagged questions per company.",
    icon: Building2,
  },
  {
    title: "Resume Builder & Vault",
    description:
      "Craft ATS-friendly resumes with live preview and PDF export, or upload PDFs to private storage.",
    icon: FileText,
  },
  {
    title: "Mock Interview Sessions",
    description:
      "Simulate timed technical and HR rounds from templates, score yourself, and review weak spots.",
    icon: Timer,
  },
  {
    title: "Readiness Analytics",
    description:
      "Turn real practice history into per-topic mastery bars, daily streaks, and a weighted readiness score.",
    icon: BarChart3,
  },
];

export const HOW_IT_WORKS_STEPS = [
  {
    step: "01",
    title: "Set Your Profile & Goal",
    description:
      "Pick your branch, graduation year, and target placement role during quick onboarding.",
    icon: UserCheck,
  },
  {
    step: "02",
    title: "Follow a Structured Roadmap",
    description:
      "Enrol in a guided roadmap and check off topics, resources, and practice milestones.",
    icon: Map,
  },
  {
    step: "03",
    title: "Practise Across All Rounds",
    description:
      "Solve coding problems, timed aptitude tests, company-tagged banks, and mock interviews.",
    icon: Code2,
  },
  {
    step: "04",
    title: "Measure Honest Readiness",
    description:
      "Watch weak topics surface automatically and raise your readiness score before drive day.",
    icon: TrendingUp,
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

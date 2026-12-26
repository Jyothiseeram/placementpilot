/**
 * Shared constants, taxonomies, and canonical skill mappings for Company Applications.
 * Platform-neutral: zero browser globals or web-only imports.
 */

export const APPLICATION_STATUSES = [
  { id: "interested", label: "Interested", variant: "neutral" },
  { id: "applied", label: "Applied", variant: "info" },
  { id: "assessment_scheduled", label: "Assessment", variant: "warning" },
  { id: "interview_scheduled", label: "Interview", variant: "primary" },
  { id: "selected", label: "Offer", variant: "success" },
  { id: "rejected", label: "Rejected", variant: "danger" },
  { id: "withdrawn", label: "Withdrawn", variant: "neutral" },
];

export const WORK_MODES = [
  { id: "on_site", label: "On-site" },
  { id: "hybrid", label: "Hybrid" },
  { id: "remote", label: "Remote" },
];

export const WORK_MODE_LABELS = Object.fromEntries(
  WORK_MODES.map((item) => [item.id, item.label])
);

export const APPLICATION_STATUS_MAP = {
  ...Object.fromEntries(APPLICATION_STATUSES.map((item) => [item.id, item])),
  // Historical DB compatibility for legacy rows
  in_progress: { id: "in_progress", label: "Interview", variant: "primary" },
};

export const PREPARATION_STATUSES = [
  { id: "not_started", label: "Not Started", variant: "neutral" },
  { id: "in_progress", label: "In Progress", variant: "info" },
  { id: "nearly_ready", label: "Nearly Ready", variant: "primary" },
  { id: "ready", label: "Ready", variant: "success" },
];

export const PREPARATION_STATUS_MAP = Object.fromEntries(
  PREPARATION_STATUSES.map((item) => [item.id, item])
);

export const EMPLOYMENT_TYPES = [
  { id: "full_time", label: "Full-time" },
  { id: "internship", label: "Internship" },
  { id: "contract", label: "Contract" },
  { id: "part_time", label: "Part-time" },
  { id: "fellowship", label: "Fellowship" },
];

export const EMPLOYMENT_TYPE_LABELS = Object.fromEntries(
  EMPLOYMENT_TYPES.map((item) => [item.id, item.label])
);

export const SKILL_CATEGORIES = [
  { id: "programming_languages", label: "Programming Languages" },
  { id: "dsa", label: "Data Structures and Algorithms" },
  { id: "cs_fundamentals", label: "Computer Science Fundamentals" },
  { id: "frontend", label: "Frontend Development" },
  { id: "backend", label: "Backend Development" },
  { id: "databases", label: "Databases" },
  { id: "cloud_devops", label: "Cloud and DevOps" },
  { id: "system_design", label: "System Design" },
  { id: "dev_tools", label: "Development Tools" },
  { id: "communication_soft_skills", label: "Communication and Soft Skills" },
];

export const SKILL_CATEGORY_LABELS = Object.fromEntries(
  SKILL_CATEGORIES.map((item) => [item.id, item.label])
);

export const ROUND_TYPES = [
  { id: "online_assessment", label: "Online Assessment" },
  { id: "coding_assessment", label: "Coding Assessment" },
  { id: "technical_interview_1", label: "Technical Interview 1" },
  { id: "technical_interview_2", label: "Technical Interview 2" },
  { id: "system_design_interview", label: "System Design Interview" },
  { id: "managerial_interview", label: "Managerial Interview" },
  { id: "hr_interview", label: "HR Interview" },
  { id: "other", label: "Other Round" },
];

export const ROUND_TYPE_LABELS = Object.fromEntries(
  ROUND_TYPES.map((item) => [item.id, item.label])
);

export const LEARNING_STATUSES = [
  { id: "covered", label: "Covered", variant: "success" },
  { id: "partially_mastered", label: "Partially Mastered", variant: "info" },
  { id: "needs_revision", label: "Needs Revision", variant: "warning" },
  { id: "new", label: "New / Not Covered", variant: "primary" },
  { id: "unknown", label: "Unknown", variant: "neutral" },
];

export const LEARNING_STATUS_MAP = Object.fromEntries(
  LEARNING_STATUSES.map((item) => [item.id, item])
);

export const TOPIC_PRIORITIES = [
  { id: "critical", label: "Critical", variant: "danger", weight: 4 },
  { id: "high", label: "High", variant: "warning", weight: 3 },
  { id: "medium", label: "Medium", variant: "info", weight: 2 },
  { id: "low", label: "Low", variant: "neutral", weight: 1 },
];

export const TOPIC_PRIORITY_MAP = Object.fromEntries(
  TOPIC_PRIORITIES.map((item) => [item.id, item])
);

export const ROADMAP_PHASES = [
  {
    key: "existing_knowledge",
    title: "Phase 1: Existing Knowledge",
    description:
      "Topics already covered in your PlacementPilot history. Keep them warm with optional quick revision.",
  },
  {
    key: "revision",
    title: "Phase 2: Revision",
    description:
      "Previously studied topics that need targeted revision based on assessment accuracy or older practice.",
  },
  {
    key: "skill_gap_learning",
    title: "Phase 3: Skill Gap Learning",
    description:
      "New or unverified requirements identified from the job description that need structured study.",
  },
  {
    key: "advanced_practice",
    title: "Phase 4: Advanced Practice",
    description:
      "Partially mastered topics and deeper problem-solving drills aligned with role expectations.",
  },
  {
    key: "selection_round_prep",
    title: "Phase 5: Selection-Round Preparation",
    description:
      "Targeted preparation mapped directly to each interview and assessment round in this company's hiring process.",
  },
  {
    key: "final_assessment",
    title: "Phase 6: Final Assessment",
    description:
      "Final readiness checkpoints, timed practice, and mock review before upcoming selection rounds.",
  },
];

/**
 * Canonical skill dictionary with aliases, underlying technical competencies,
 * default category, and recommended PlacementPilot internal modules.
 */
export const CANONICAL_SKILL_TAXONOMY = [
  {
    slug: "python",
    name: "Python",
    category: "programming_languages",
    aliases: ["python", "python3"],
    competencies: ["Data structures in Python", "List/dict comprehensions", "Generators & decorators", "OOP in Python"],
    defaultRounds: ["online_assessment", "coding_assessment", "technical_interview_1"],
    internalRoute: "/app/practice/coding",
    internalLabel: "Coding Practice (Python)",
  },
  {
    slug: "java",
    name: "Java",
    category: "programming_languages",
    aliases: ["java", "core java", "java 8", "java 17", "spring", "spring boot"],
    competencies: ["Collections Framework", "JVM memory model", "Multithreading", "Streams & Lambdas"],
    defaultRounds: ["online_assessment", "coding_assessment", "technical_interview_1"],
    internalRoute: "/app/practice/coding",
    internalLabel: "Coding Practice (Java)",
  },
  {
    slug: "cpp",
    name: "C++",
    category: "programming_languages",
    aliases: ["c++", "cpp", "stl", "c/c++"],
    competencies: ["STL containers & algorithms", "Pointers & references", "Memory management", "Move semantics"],
    defaultRounds: ["online_assessment", "coding_assessment", "technical_interview_1"],
    internalRoute: "/app/practice/coding",
    internalLabel: "Coding Practice (C++)",
  },
  {
    slug: "javascript",
    name: "JavaScript",
    category: "programming_languages",
    aliases: ["javascript", "es6", "ecmascript", "vanilla js"],
    competencies: ["Closures & scope", "Event loop & async/await", "Promises", "Prototypes & ES6+"],
    defaultRounds: ["coding_assessment", "technical_interview_1"],
    internalRoute: "/app/interview/technical",
    internalLabel: "Technical Interview Prep",
  },
  {
    slug: "typescript",
    name: "TypeScript",
    category: "programming_languages",
    aliases: ["typescript"],
    competencies: ["Type narrowing", "Generics", "Interfaces vs Types", "Strict null safety"],
    defaultRounds: ["technical_interview_1", "technical_interview_2"],
    internalRoute: "/app/interview/technical",
    internalLabel: "Technical Interview Prep",
  },
  {
    slug: "sql",
    name: "SQL",
    category: "databases",
    aliases: ["sql", "mysql", "postgresql", "postgres", "tsql", "plsql"],
    competencies: ["Joins & subqueries", "Window functions", "Aggregations & GROUP BY", "Query execution plans"],
    defaultRounds: ["online_assessment", "technical_interview_1", "technical_interview_2"],
    internalRoute: "/app/interview/technical",
    internalLabel: "SQL & DBMS Interview Prep",
  },
  {
    slug: "arrays",
    name: "Arrays",
    category: "dsa",
    aliases: ["arrays", "array", "arrays and hashing", "two pointers", "sliding window", "hashing"],
    competencies: ["Two pointers", "Sliding window", "Prefix sums", "Hash map lookups"],
    defaultRounds: ["online_assessment", "coding_assessment", "technical_interview_1"],
    internalRoute: "/app/practice/coding",
    internalLabel: "DSA Coding Practice",
  },
  {
    slug: "strings",
    name: "Strings",
    category: "dsa",
    aliases: ["strings", "string", "string manipulation", "pattern matching"],
    competencies: ["Character frequency maps", "Substring windowing", "Palindrome & parsing patterns"],
    defaultRounds: ["online_assessment", "coding_assessment", "technical_interview_1"],
    internalRoute: "/app/practice/coding",
    internalLabel: "DSA Coding Practice",
  },
  {
    slug: "linked-lists",
    name: "Linked Lists",
    category: "dsa",
    aliases: ["linked lists", "linked list", "singly linked list", "doubly linked list"],
    competencies: ["Fast/slow pointers", "In-place reversal", "Cycle detection", "Merge & partition"],
    defaultRounds: ["coding_assessment", "technical_interview_1"],
    internalRoute: "/app/practice/coding",
    internalLabel: "DSA Coding Practice",
  },
  {
    slug: "stacks-queues",
    name: "Stacks and Queues",
    category: "dsa",
    aliases: ["stacks and queues", "stack", "queue", "monotonic stack", "deque"],
    competencies: ["Monotonic stacks", "BFS queues", "Expression evaluation", "Priority queues"],
    defaultRounds: ["online_assessment", "coding_assessment", "technical_interview_1"],
    internalRoute: "/app/practice/coding",
    internalLabel: "DSA Coding Practice",
  },
  {
    slug: "trees",
    name: "Trees",
    category: "dsa",
    aliases: ["trees", "tree", "binary tree", "binary search tree", "bst", "trie", "heaps"],
    competencies: ["DFS & BFS traversals", "BST invariants", "Lowest common ancestor", "Tries & Heaps"],
    defaultRounds: ["coding_assessment", "technical_interview_1", "technical_interview_2"],
    internalRoute: "/app/practice/coding",
    internalLabel: "DSA Coding Practice",
  },
  {
    slug: "graphs",
    name: "Graphs",
    category: "dsa",
    aliases: ["graphs", "graph", "bfs", "dfs", "shortest path", "topological sort"],
    competencies: ["Adjacency representations", "BFS/DFS", "Topological sort", "Dijkstra & Union-Find"],
    defaultRounds: ["coding_assessment", "technical_interview_1", "technical_interview_2"],
    internalRoute: "/app/practice/coding",
    internalLabel: "DSA Coding Practice",
  },
  {
    slug: "dynamic-programming",
    name: "Dynamic Programming",
    category: "dsa",
    aliases: ["dynamic programming", "memoization", "tabulation", "knapsack"],
    competencies: ["State definition & transitions", "Memoization vs tabulation", "1D/2D DP", "Subsequence & knapsack"],
    defaultRounds: ["online_assessment", "coding_assessment", "technical_interview_2"],
    internalRoute: "/app/practice/coding",
    internalLabel: "DSA Coding Practice",
  },
  {
    slug: "dsa",
    name: "Data Structures and Algorithms",
    category: "dsa",
    aliases: ["data structures and algorithms", "data structures", "algorithms", "dsa", "problem solving"],
    competencies: ["Time & space complexity", "Recursion & backtracking", "Sorting & binary search", "Core data structures"],
    defaultRounds: ["online_assessment", "coding_assessment", "technical_interview_1"],
    internalRoute: "/app/practice/coding",
    internalLabel: "Coding & DSA Practice",
  },
  {
    slug: "oop",
    name: "Object-Oriented Programming",
    category: "cs_fundamentals",
    aliases: ["object-oriented programming", "object oriented programming", "oop", "oops", "solid principles", "design patterns"],
    competencies: ["Encapsulation, Inheritance, Polymorphism", "Abstraction & interfaces", "SOLID principles", "Common design patterns"],
    defaultRounds: ["technical_interview_1", "technical_interview_2"],
    internalRoute: "/app/interview/technical",
    internalLabel: "OOP Technical Questions",
  },
  {
    slug: "dbms",
    name: "Database Management Systems",
    category: "databases",
    aliases: ["database management systems", "database management", "dbms", "acid", "normalization", "transactions", "indexing"],
    competencies: ["Normalization (1NF-BCNF)", "ACID properties & isolation levels", "B-Tree indexing", "Concurrency control & locks"],
    defaultRounds: ["online_assessment", "technical_interview_1", "technical_interview_2"],
    internalRoute: "/app/interview/technical",
    internalLabel: "DBMS Technical Questions",
  },
  {
    slug: "operating-systems",
    name: "Operating Systems",
    category: "cs_fundamentals",
    aliases: ["operating systems", "operating system", "processes", "threads", "concurrency", "deadlock", "memory management"],
    competencies: ["Processes vs threads", "CPU scheduling", "Deadlocks & semaphores", "Virtual memory & paging"],
    defaultRounds: ["online_assessment", "technical_interview_1", "technical_interview_2"],
    internalRoute: "/app/interview/technical",
    internalLabel: "OS Technical Questions",
  },
  {
    slug: "computer-networks",
    name: "Computer Networks",
    category: "cs_fundamentals",
    aliases: ["computer networks", "networking", "tcp/ip", "http", "https", "dns", "osi model"],
    competencies: ["OSI & TCP/IP layers", "HTTP/HTTPS & TLS", "DNS resolution", "TCP handshake & congestion control"],
    defaultRounds: ["technical_interview_1", "technical_interview_2"],
    internalRoute: "/app/interview/technical",
    internalLabel: "Networking Questions",
  },
  {
    slug: "react",
    name: "React",
    category: "frontend",
    aliases: ["react", "reactjs", "react.js", "hooks", "jsx", "next.js", "nextjs"],
    competencies: ["Component lifecycle & hooks", "State management", "Rendering & reconciliation", "Performance & accessibility"],
    defaultRounds: ["coding_assessment", "technical_interview_1", "technical_interview_2"],
    internalRoute: "/app/interview/technical",
    internalLabel: "Frontend Interview Prep",
  },
  {
    slug: "html-css",
    name: "HTML & CSS",
    category: "frontend",
    aliases: ["html & css", "html", "css", "html5", "css3", "responsive design", "accessibility"],
    competencies: ["Semantic HTML & ARIA", "Flexbox & CSS Grid", "Responsive layouts", "Box model & specificity"],
    defaultRounds: ["coding_assessment", "technical_interview_1"],
    internalRoute: "/app/interview/technical",
    internalLabel: "Frontend Interview Prep",
  },
  {
    slug: "nodejs",
    name: "Node.js",
    category: "backend",
    aliases: ["node.js", "nodejs", "express", "express.js", "expressjs"],
    competencies: ["Non-blocking I/O & event loop", "Middleware architecture", "Streams & error handling", "Service layering"],
    defaultRounds: ["coding_assessment", "technical_interview_1", "technical_interview_2"],
    internalRoute: "/app/interview/technical",
    internalLabel: "Backend Interview Prep",
  },
  {
    slug: "rest-apis",
    name: "REST APIs",
    category: "backend",
    aliases: ["rest apis", "rest api", "restful", "rest", "api design", "microservices"],
    competencies: ["HTTP methods & status codes", "Resource & endpoint design", "Request/response validation", "Authentication & authorization", "Rate limiting & error handling"],
    defaultRounds: ["technical_interview_1", "technical_interview_2", "system_design_interview"],
    internalRoute: "/app/interview/technical",
    internalLabel: "API Design Questions",
  },
  {
    slug: "graphql",
    name: "GraphQL",
    category: "backend",
    aliases: ["graphql"],
    competencies: ["Schema & type definitions", "Queries & mutations", "Resolvers & DataLoader batching", "Auth & error handling"],
    defaultRounds: ["technical_interview_1", "technical_interview_2"],
    internalRoute: "/app/interview/technical",
    internalLabel: "API Design Questions",
  },
  {
    slug: "authentication-security",
    name: "Authentication & Security",
    category: "backend",
    aliases: ["authentication", "authorization", "oauth", "jwt", "rbac", "web security", "owasp"],
    competencies: ["Session vs JWT auth", "OAuth2 & PKCE", "RBAC & least privilege", "OWASP Top 10 protections"],
    defaultRounds: ["technical_interview_2", "system_design_interview"],
    internalRoute: "/app/interview/technical",
    internalLabel: "Security & Backend Prep",
  },
  {
    slug: "mongodb",
    name: "MongoDB",
    category: "databases",
    aliases: ["mongodb", "nosql", "document database"],
    competencies: ["Document modeling", "Indexing & aggregation pipelines", "SQL vs NoSQL trade-offs"],
    defaultRounds: ["technical_interview_1", "technical_interview_2"],
    internalRoute: "/app/interview/technical",
    internalLabel: "Database Prep",
  },
  {
    slug: "redis-caching",
    name: "Caching & Redis",
    category: "databases",
    aliases: ["redis", "caching", "memcached", "cache invalidation"],
    competencies: ["Cache-aside & write-through", "Eviction policies (LRU/LFU)", "TTL & cache stampede prevention"],
    defaultRounds: ["technical_interview_2", "system_design_interview"],
    internalRoute: "/app/interview/technical",
    internalLabel: "Caching & System Design",
  },
  {
    slug: "docker",
    name: "Docker",
    category: "cloud_devops",
    aliases: ["docker", "containers", "containerization", "dockerfile"],
    competencies: ["Images vs containers", "Multi-stage Dockerfiles", "Container networking & volumes"],
    defaultRounds: ["technical_interview_1", "technical_interview_2"],
    internalRoute: "/app/interview/technical",
    internalLabel: "Technical Preparation",
  },
  {
    slug: "kubernetes",
    name: "Kubernetes",
    category: "cloud_devops",
    aliases: ["kubernetes", "k8s", "container orchestration"],
    competencies: ["Pods, Deployments & Services", "Scaling & health probes", "ConfigMaps & Secrets"],
    defaultRounds: ["technical_interview_2", "system_design_interview"],
    internalRoute: "/app/interview/technical",
    internalLabel: "Technical Preparation",
  },
  {
    slug: "aws-cloud",
    name: "Cloud & AWS",
    category: "cloud_devops",
    aliases: ["aws", "amazon web services", "azure", "gcp", "cloud computing", "serverless"],
    competencies: ["Compute, storage & networking primitives", "IAM & security boundaries", "Managed databases & queues"],
    defaultRounds: ["technical_interview_2", "system_design_interview"],
    internalRoute: "/app/interview/technical",
    internalLabel: "Technical Preparation",
  },
  {
    slug: "ci-cd",
    name: "CI/CD",
    category: "cloud_devops",
    aliases: ["ci/cd", "cicd", "github actions", "jenkins", "continuous integration"],
    competencies: ["Automated test & lint pipelines", "Build artifacts & environments", "Zero-downtime deployment basics"],
    defaultRounds: ["technical_interview_2", "managerial_interview"],
    internalRoute: "/app/interview/technical",
    internalLabel: "Technical Preparation",
  },
  {
    slug: "system-design",
    name: "System Design",
    category: "system_design",
    aliases: ["system design", "distributed systems", "scalability", "load balancing", "high availability", "architecture"],
    competencies: ["Load balancing & horizontal scaling", "Database sharding & replication", "Message queues & async processing", "CAP theorem & reliability"],
    defaultRounds: ["technical_interview_2", "system_design_interview"],
    internalRoute: "/app/interview/technical",
    internalLabel: "System Design Prep",
  },
  {
    slug: "git-github",
    name: "Git & Version Control",
    category: "dev_tools",
    aliases: ["git", "github", "gitlab", "version control"],
    competencies: ["Branching & rebasing", "Pull requests & code review", "Resolving merge conflicts"],
    defaultRounds: ["technical_interview_1", "managerial_interview"],
    internalRoute: "/app/interview/technical",
    internalLabel: "Technical Preparation",
  },
  {
    slug: "testing-qa",
    name: "Testing & Debugging",
    category: "dev_tools",
    aliases: ["unit testing", "testing", "jest", "vitest", "integration testing", "debugging"],
    competencies: ["Unit & integration tests", "Mocking & edge cases", "Root-cause debugging"],
    defaultRounds: ["coding_assessment", "technical_interview_1"],
    internalRoute: "/app/interview/technical",
    internalLabel: "Technical Preparation",
  },
  {
    slug: "programming-fundamentals",
    name: "Programming Fundamentals",
    category: "programming_languages",
    aliases: ["programming fundamentals", "variables", "operators", "control statements", "functions", "recursion", "c programming"],
    competencies: ["Variables & data types", "Control flow & operators", "Functions & call stack", "Recursion"],
    defaultRounds: ["online_assessment", "coding_assessment", "technical_interview_1"],
    internalRoute: "/app/interview/technical",
    internalLabel: "Technical Preparation",
  },
  {
    slug: "sorting-searching",
    name: "Sorting and Searching",
    category: "dsa",
    aliases: ["sorting", "searching", "binary search", "merge sort", "quick sort"],
    competencies: ["Binary search & lower/upper bounds", "Merge Sort & Quick Sort", "Time/space trade-offs"],
    defaultRounds: ["online_assessment", "coding_assessment", "technical_interview_1"],
    internalRoute: "/app/interview/technical",
    internalLabel: "Technical Preparation (DSA)",
  },
  {
    slug: "quantitative-aptitude",
    name: "Quantitative Aptitude",
    category: "communication_soft_skills",
    aliases: ["quantitative aptitude", "quants", "numerical ability", "number system", "percentages", "profit and loss", "time and work"],
    competencies: ["Number system & percentages", "Ratio, profit/loss & interest", "Time, work & speed-distance"],
    defaultRounds: ["online_assessment"],
    internalRoute: "/app/practice/aptitude",
    internalLabel: "Aptitude Practice",
  },
  {
    slug: "logical-reasoning",
    name: "Logical Reasoning",
    category: "communication_soft_skills",
    aliases: ["logical reasoning", "number series", "coding decoding", "syllogisms", "puzzles", "blood relations", "direction sense"],
    competencies: ["Series & coding-decoding", "Arrangements & blood relations", "Syllogisms & analytical puzzles"],
    defaultRounds: ["online_assessment"],
    internalRoute: "/app/practice/aptitude",
    internalLabel: "Aptitude Practice",
  },
  {
    slug: "verbal-ability",
    name: "Verbal Ability",
    category: "communication_soft_skills",
    aliases: ["verbal ability", "reading comprehension", "grammar", "vocabulary", "sentence correction", "para jumbles"],
    competencies: ["Reading comprehension", "Grammar & sentence correction", "Vocabulary & para jumbles"],
    defaultRounds: ["online_assessment"],
    internalRoute: "/app/practice/aptitude",
    internalLabel: "Aptitude Practice",
  },
  {
    slug: "aptitude-reasoning",
    name: "Aptitude & Logical Reasoning",
    category: "communication_soft_skills",
    aliases: ["aptitude", "quantitative aptitude", "logical reasoning", "analytical reasoning"],
    competencies: ["Quantitative problem solving", "Logical & pattern reasoning", "Time-boxed accuracy"],
    defaultRounds: ["online_assessment"],
    internalRoute: "/app/practice/aptitude",
    internalLabel: "Aptitude Practice",
  },
  {
    slug: "communication",
    name: "Communication & Behavioral",
    category: "communication_soft_skills",
    aliases: ["communication", "communication skills", "behavioral", "teamwork", "leadership", "collaboration", "problem solving"],
    competencies: ["STAR story structure", "Clear technical articulation", "Ownership & conflict resolution", "Role & company alignment"],
    defaultRounds: ["managerial_interview", "hr_interview"],
    internalRoute: "/app/interview/technical",
    internalLabel: "Technical & Communication Prep",
  },
];

/**
 * Matches a skill string to a canonical taxonomy entry if possible.
 * @param {string} rawSkill
 */
export function matchCanonicalSkill(rawSkill) {
  if (!rawSkill || typeof rawSkill !== "string") return null;
  const normalized = rawSkill.trim().toLowerCase();
  if (!normalized) return null;

  for (const entry of CANONICAL_SKILL_TAXONOMY) {
    if (entry.slug === normalized || entry.name.toLowerCase() === normalized) {
      return entry;
    }
    if (entry.aliases.some((alias) => alias.toLowerCase() === normalized)) {
      return entry;
    }
  }

  for (const entry of CANONICAL_SKILL_TAXONOMY) {
    if (
      entry.aliases.some((alias) => {
        if (alias.length < 4) return false;
        if (alias.includes(normalized)) return true;
        if (!normalized.includes(alias)) return false;
        // Require whole-word boundary when matching alias inside longer skill text
        const escaped = alias.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        return new RegExp(`(^|[^a-z0-9])${escaped}([^a-z0-9]|$)`, "i").test(
          normalized
        );
      })
    ) {
      return entry;
    }
  }

  return null;
}

export function normalizeApplicationFieldText(value) {
  return String(value || "")
    .trim()
    .replace(/\s+/g, " ")
    .toLowerCase();
}

/**
 * Parses stored jobLocation string (e.g. "Bengaluru / Hybrid" or "Bengaluru · Remote") into city/region + work mode id.
 */
export function parseLocationAndWorkMode(rawLocation = "") {
  const cleaned = String(rawLocation || "").trim();
  if (!cleaned) {
    return { jobLocation: "", workMode: "" };
  }

  for (const mode of WORK_MODES) {
    const escaped = mode.label.replace(/[-]/g, "[-\\s]?");
    const suffixRe = new RegExp(`(?:\\s*[·/|-]\\s*|\\s*\\()(${escaped})\\)?$`, "i");
    if (suffixRe.test(cleaned)) {
      const stripped = cleaned.replace(suffixRe, "").trim();
      return { jobLocation: stripped, workMode: mode.id };
    }
    const exactRe = new RegExp(`^${escaped}$`, "i");
    if (exactRe.test(cleaned)) {
      return { jobLocation: "", workMode: mode.id };
    }
  }

  return { jobLocation: cleaned, workMode: "" };
}

/**
 * Combines city/region location and Work Mode cleanly for existing job_location persistence.
 */
export function formatLocationWithWorkMode(jobLocation = "", workMode = "") {
  const cleanLoc = String(jobLocation || "").trim().replace(/\s+/g, " ");
  const modeLabel = WORK_MODE_LABELS[workMode] || "";
  if (cleanLoc && modeLabel) {
    const parsed = parseLocationAndWorkMode(cleanLoc);
    const baseLoc = parsed.jobLocation || cleanLoc;
    return `${baseLoc} · ${modeLabel}`;
  }
  if (modeLabel) {
    return modeLabel;
  }
  return cleanLoc;
}

/**
 * Builds a normalized identity tuple matching DB uniqueness constraint uq_company_applications_user_identity.
 */
export function normalizeApplicationIdentity(values = {}) {
  const companyKey = normalizeApplicationFieldText(
    values.companyName ?? values.company_name
  );
  const roleKey = normalizeApplicationFieldText(values.jobRole ?? values.job_role);
  const employmentTypeKey = normalizeApplicationFieldText(
    values.employmentType ?? values.employment_type
  );
  const locationKey = normalizeApplicationFieldText(
    values.jobLocation ?? values.job_location
  );

  return {
    companyKey,
    roleKey,
    employmentTypeKey,
    locationKey,
    compositeKey: [companyKey, roleKey, employmentTypeKey, locationKey].join("::"),
  };
}

/**
 * Returns the first matching duplicate application for a normalized (company, role, employment_type, location) tuple.
 */
export function findDuplicateApplication(
  applications = [],
  candidateValues = {},
  excludeApplicationId = null
) {
  const target = normalizeApplicationIdentity(candidateValues);
  if (!target.companyKey || !target.roleKey) return null;

  return (
    (Array.isArray(applications) ? applications : []).find((app) => {
      if (!app) return false;
      if (excludeApplicationId && app.id === excludeApplicationId) return false;
      return (
        normalizeApplicationIdentity(app).compositeKey === target.compositeKey
      );
    }) || null
  );
}

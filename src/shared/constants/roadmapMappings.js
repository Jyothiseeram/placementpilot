/**
 * Deterministic Roadmap Topic Mappings, Categories, and Completion Thresholds.
 * Platform-neutral constants & pure helpers connecting Company Applications roadmaps
 * with Technical Preparation and Aptitude Practice topics.
 */

export const ROADMAP_SKILL_CATEGORIES = [
  "Programming Languages",
  "Data Structures and Algorithms",
  "Object-Oriented Programming",
  "DBMS and SQL",
  "Operating Systems",
  "Computer Networks",
  "System Design",
  "Web Development",
  "Aptitude and Logical Reasoning",
  "Verbal Ability",
  "Company-Specific Preparation",
  "Interview Preparation",
];

export const APTITUDE_COMPLETION_THRESHOLDS = {
  minAccuracyPercentage: 60,
  minCompletionRatio: 0.6,
  minQuestionsFloor: 2,
};

/**
 * Evaluates whether a student has met the Aptitude topic completion threshold
 * from practice question attempts and/or explicit learning checklist completion.
 */
export function evaluateAptitudeThreshold({
  attemptedCount = 0,
  solvedCount = 0,
  correctCount = null,
  questionCount = 0,
  learningCompleted = false,
} = {}) {
  const safeQuestionCount = Math.max(0, Number(questionCount) || 0);
  const safeSolved = Math.max(0, Number(solvedCount) || 0);
  const safeAttempted = Math.max(0, Number(attemptedCount) || 0);
  const safeCorrect =
    correctCount !== null && correctCount !== undefined
      ? Math.max(0, Number(correctCount) || 0)
      : safeSolved;

  const accuracyPercentage =
    safeAttempted > 0 ? Math.round((safeCorrect / safeAttempted) * 100) : 0;

  if (safeQuestionCount === 0) {
    return {
      thresholdMet: Boolean(learningCompleted),
      requiredSolved: 0,
      accuracyPercentage,
      solvedCount: safeSolved,
      attemptedCount: safeAttempted,
      questionCount: safeQuestionCount,
    };
  }

  const requiredSolved = Math.min(
    safeQuestionCount,
    Math.max(
      APTITUDE_COMPLETION_THRESHOLDS.minQuestionsFloor,
      Math.ceil(
        safeQuestionCount * APTITUDE_COMPLETION_THRESHOLDS.minCompletionRatio
      )
    )
  );

  const passedPracticeThreshold =
    safeQuestionCount >= APTITUDE_COMPLETION_THRESHOLDS.minQuestionsFloor &&
    safeSolved >= requiredSolved &&
    (accuracyPercentage >= APTITUDE_COMPLETION_THRESHOLDS.minAccuracyPercentage ||
      safeSolved >= safeQuestionCount);

  return {
    thresholdMet: Boolean(
      passedPracticeThreshold ||
        (learningCompleted && safeSolved >= safeQuestionCount)
    ),
    requiredSolved,
    accuracyPercentage,
    solvedCount: safeSolved,
    attemptedCount: safeAttempted,
    questionCount: safeQuestionCount,
  };
}

/**
 * Canonical fallback mappings aligned with supabase/migrations/20261224220000_roadmap_topic_mappings_and_sync.sql.
 * Covers Technical Preparation, Aptitude Practice, and non-module categories cleanly.
 */
export const STABLE_TOPIC_MAPPINGS = [
  // Programming Languages
  {
    keywords: ["variables and data types", "variables"],
    skillSlugs: ["programming-fundamentals"],
    linkedModule: "technical",
    topicSlug: "variables-and-data-types",
    topicId: "b1000000-0000-4000-8000-000000000001",
    categoryGroup: "Programming Languages",
    difficulty: "easy",
  },
  {
    keywords: ["operators"],
    skillSlugs: ["programming-fundamentals"],
    linkedModule: "technical",
    topicSlug: "operators",
    topicId: "b1000000-0000-4000-8000-000000000002",
    categoryGroup: "Programming Languages",
    difficulty: "easy",
  },
  {
    keywords: ["control statements", "loops", "conditionals"],
    skillSlugs: ["programming-fundamentals"],
    linkedModule: "technical",
    topicSlug: "control-statements",
    topicId: "b1000000-0000-4000-8000-000000000003",
    categoryGroup: "Programming Languages",
    difficulty: "easy",
  },
  {
    keywords: ["functions", "python"],
    skillSlugs: ["python"],
    linkedModule: "technical",
    topicSlug: "functions",
    topicId: "b1000000-0000-4000-8000-000000000004",
    categoryGroup: "Programming Languages",
    difficulty: "easy",
  },
  {
    keywords: ["c++", "c / c++", "c and c++", "programming fundamentals"],
    skillSlugs: ["c-cpp", "programming-fundamentals"],
    linkedModule: "technical",
    topicSlug: "variables-and-data-types",
    topicId: "b1000000-0000-4000-8000-000000000001",
    categoryGroup: "Programming Languages",
    difficulty: "medium",
  },
  {
    keywords: ["java"],
    skillSlugs: ["java"],
    linkedModule: "technical",
    topicSlug: "classes-and-objects",
    topicId: "b1000000-0000-4000-8000-000000000006",
    categoryGroup: "Programming Languages",
    difficulty: "medium",
  },
  {
    keywords: ["javascript", "typescript"],
    skillSlugs: ["javascript", "typescript"],
    linkedModule: "technical",
    topicSlug: "functions",
    topicId: "b1000000-0000-4000-8000-000000000004",
    categoryGroup: "Programming Languages",
    difficulty: "medium",
  },

  // Object-Oriented Programming
  {
    keywords: ["oop", "oop concepts", "object-oriented programming", "classes and objects"],
    skillSlugs: ["oop"],
    linkedModule: "technical",
    topicSlug: "classes-and-objects",
    topicId: "b1000000-0000-4000-8000-000000000006",
    categoryGroup: "Object-Oriented Programming",
    difficulty: "easy",
  },
  {
    keywords: ["inheritance"],
    skillSlugs: [],
    linkedModule: "technical",
    topicSlug: "inheritance",
    topicId: "b1000000-0000-4000-8000-000000000007",
    categoryGroup: "Object-Oriented Programming",
    difficulty: "medium",
  },
  {
    keywords: ["polymorphism"],
    skillSlugs: [],
    linkedModule: "technical",
    topicSlug: "polymorphism",
    topicId: "b1000000-0000-4000-8000-000000000008",
    categoryGroup: "Object-Oriented Programming",
    difficulty: "medium",
  },
  {
    keywords: ["encapsulation"],
    skillSlugs: [],
    linkedModule: "technical",
    topicSlug: "encapsulation",
    topicId: "b1000000-0000-4000-8000-000000000009",
    categoryGroup: "Object-Oriented Programming",
    difficulty: "easy",
  },
  {
    keywords: ["abstraction"],
    skillSlugs: [],
    linkedModule: "technical",
    topicSlug: "abstraction",
    topicId: "b1000000-0000-4000-8000-000000000010",
    categoryGroup: "Object-Oriented Programming",
    difficulty: "medium",
  },

  // Data Structures & Algorithms
  {
    keywords: ["recursion"],
    skillSlugs: ["recursion"],
    linkedModule: "technical",
    topicSlug: "recursion",
    topicId: "b1000000-0000-4000-8000-000000000005",
    categoryGroup: "Data Structures and Algorithms",
    difficulty: "medium",
  },
  {
    keywords: ["arrays", "array", "data structures and algorithms", "dsa", "data structures"],
    skillSlugs: ["arrays", "dsa"],
    linkedModule: "technical",
    topicSlug: "arrays",
    topicId: "b1000000-0000-4000-8000-000000000011",
    categoryGroup: "Data Structures and Algorithms",
    difficulty: "easy",
  },
  {
    keywords: ["strings", "string"],
    skillSlugs: ["strings"],
    linkedModule: "technical",
    topicSlug: "strings",
    topicId: "b1000000-0000-4000-8000-000000000012",
    categoryGroup: "Data Structures and Algorithms",
    difficulty: "easy",
  },
  {
    keywords: ["linked lists", "linked list"],
    skillSlugs: ["linked-lists"],
    linkedModule: "technical",
    topicSlug: "linked-lists",
    topicId: "b1000000-0000-4000-8000-000000000013",
    categoryGroup: "Data Structures and Algorithms",
    difficulty: "medium",
  },
  {
    keywords: ["stacks and queues", "stacks", "queues"],
    skillSlugs: ["stacks-queues"],
    linkedModule: "technical",
    topicSlug: "stacks-and-queues",
    topicId: "b1000000-0000-4000-8000-000000000014",
    categoryGroup: "Data Structures and Algorithms",
    difficulty: "medium",
  },
  {
    keywords: ["trees", "binary trees", "binary search trees", "tree"],
    skillSlugs: ["trees"],
    linkedModule: "technical",
    topicSlug: "trees",
    topicId: "b1000000-0000-4000-8000-000000000015",
    categoryGroup: "Data Structures and Algorithms",
    difficulty: "medium",
  },
  {
    keywords: ["graphs", "graph", "bfs", "dfs"],
    skillSlugs: ["graphs"],
    linkedModule: "technical",
    topicSlug: "graphs",
    topicId: "b1000000-0000-4000-8000-000000000016",
    categoryGroup: "Data Structures and Algorithms",
    difficulty: "hard",
  },
  {
    keywords: ["sorting", "sorting and searching"],
    skillSlugs: ["sorting-searching"],
    linkedModule: "technical",
    topicSlug: "sorting",
    topicId: "b1000000-0000-4000-8000-000000000017",
    categoryGroup: "Data Structures and Algorithms",
    difficulty: "medium",
  },
  {
    keywords: ["searching", "binary search"],
    skillSlugs: [],
    linkedModule: "technical",
    topicSlug: "searching",
    topicId: "b1000000-0000-4000-8000-000000000018",
    categoryGroup: "Data Structures and Algorithms",
    difficulty: "medium",
  },
  {
    keywords: ["dynamic programming", "dp"],
    skillSlugs: ["dynamic-programming"],
    linkedModule: "technical",
    topicSlug: "dynamic-programming",
    topicId: "b1000000-0000-4000-8000-000000000019",
    categoryGroup: "Data Structures and Algorithms",
    difficulty: "hard",
  },

  // DBMS and SQL
  {
    keywords: ["dbms", "dbms fundamentals", "database management systems"],
    skillSlugs: ["dbms"],
    linkedModule: "technical",
    topicSlug: "dbms-fundamentals",
    topicId: "b1000000-0000-4000-8000-000000000020",
    categoryGroup: "DBMS and SQL",
    difficulty: "easy",
  },
  {
    keywords: ["normalization", "database normalization"],
    skillSlugs: [],
    linkedModule: "technical",
    topicSlug: "normalization",
    topicId: "b1000000-0000-4000-8000-000000000021",
    categoryGroup: "DBMS and SQL",
    difficulty: "medium",
  },
  {
    keywords: ["keys", "primary key", "foreign key"],
    skillSlugs: [],
    linkedModule: "technical",
    topicSlug: "keys",
    topicId: "b1000000-0000-4000-8000-000000000022",
    categoryGroup: "DBMS and SQL",
    difficulty: "easy",
  },
  {
    keywords: ["sql", "sql joins", "joins", "postgresql", "mysql"],
    skillSlugs: ["sql"],
    linkedModule: "technical",
    topicSlug: "joins",
    topicId: "b1000000-0000-4000-8000-000000000023",
    categoryGroup: "DBMS and SQL",
    difficulty: "medium",
  },
  {
    keywords: ["transactions", "acid"],
    skillSlugs: [],
    linkedModule: "technical",
    topicSlug: "transactions",
    topicId: "b1000000-0000-4000-8000-000000000024",
    categoryGroup: "DBMS and SQL",
    difficulty: "medium",
  },
  {
    keywords: ["indexing", "b-tree"],
    skillSlugs: [],
    linkedModule: "technical",
    topicSlug: "indexing",
    topicId: "b1000000-0000-4000-8000-000000000025",
    categoryGroup: "DBMS and SQL",
    difficulty: "hard",
  },

  // Operating Systems
  {
    keywords: ["operating systems", "os", "processes and threads"],
    skillSlugs: ["operating-systems"],
    linkedModule: "technical",
    topicSlug: "processes-and-threads",
    topicId: "b1000000-0000-4000-8000-000000000026",
    categoryGroup: "Operating Systems",
    difficulty: "medium",
  },
  {
    keywords: ["cpu scheduling", "process scheduling"],
    skillSlugs: [],
    linkedModule: "technical",
    topicSlug: "cpu-scheduling",
    topicId: "b1000000-0000-4000-8000-000000000027",
    categoryGroup: "Operating Systems",
    difficulty: "medium",
  },
  {
    keywords: ["deadlocks", "deadlock"],
    skillSlugs: [],
    linkedModule: "technical",
    topicSlug: "deadlocks",
    topicId: "b1000000-0000-4000-8000-000000000028",
    categoryGroup: "Operating Systems",
    difficulty: "medium",
  },
  {
    keywords: ["memory management", "virtual memory", "paging"],
    skillSlugs: [],
    linkedModule: "technical",
    topicSlug: "memory-management",
    topicId: "b1000000-0000-4000-8000-000000000029",
    categoryGroup: "Operating Systems",
    difficulty: "hard",
  },
  {
    keywords: ["synchronization", "semaphores", "mutex"],
    skillSlugs: [],
    linkedModule: "technical",
    topicSlug: "synchronization",
    topicId: "b1000000-0000-4000-8000-000000000030",
    categoryGroup: "Operating Systems",
    difficulty: "hard",
  },

  // Computer Networks
  {
    keywords: ["osi model"],
    skillSlugs: [],
    linkedModule: "technical",
    topicSlug: "osi-model",
    topicId: "b1000000-0000-4000-8000-000000000031",
    categoryGroup: "Computer Networks",
    difficulty: "easy",
  },
  {
    keywords: ["tcp/ip", "computer networks", "networks", "cn"],
    skillSlugs: ["computer-networks"],
    linkedModule: "technical",
    topicSlug: "tcp-ip",
    topicId: "b1000000-0000-4000-8000-000000000032",
    categoryGroup: "Computer Networks",
    difficulty: "medium",
  },
  {
    keywords: ["http and https", "http", "https"],
    skillSlugs: [],
    linkedModule: "technical",
    topicSlug: "http-and-https",
    topicId: "b1000000-0000-4000-8000-000000000033",
    categoryGroup: "Computer Networks",
    difficulty: "easy",
  },
  {
    keywords: ["dns"],
    skillSlugs: [],
    linkedModule: "technical",
    topicSlug: "dns",
    topicId: "b1000000-0000-4000-8000-000000000034",
    categoryGroup: "Computer Networks",
    difficulty: "easy",
  },
  {
    keywords: ["network protocols"],
    skillSlugs: [],
    linkedModule: "technical",
    topicSlug: "network-protocols",
    topicId: "b1000000-0000-4000-8000-000000000035",
    categoryGroup: "Computer Networks",
    difficulty: "medium",
  },

  // Aptitude and Logical Reasoning
  {
    keywords: ["quantitative aptitude", "number system", "number systems", "aptitude"],
    skillSlugs: ["quantitative-aptitude", "aptitude-reasoning"],
    linkedModule: "aptitude",
    topicSlug: "number-system",
    topicId: "a1000000-0000-4000-8000-000000000001",
    categoryGroup: "Aptitude and Logical Reasoning",
    difficulty: "easy",
  },
  {
    keywords: ["simplification"],
    skillSlugs: [],
    linkedModule: "aptitude",
    topicSlug: "simplification",
    topicId: "a1000000-0000-4000-8000-000000000002",
    categoryGroup: "Aptitude and Logical Reasoning",
    difficulty: "easy",
  },
  {
    keywords: ["hcf and lcm", "hcf", "lcm"],
    skillSlugs: [],
    linkedModule: "aptitude",
    topicSlug: "hcf-and-lcm",
    topicId: "a1000000-0000-4000-8000-000000000009",
    categoryGroup: "Aptitude and Logical Reasoning",
    difficulty: "easy",
  },
  {
    keywords: ["percentages", "percentage"],
    skillSlugs: [],
    linkedModule: "aptitude",
    topicSlug: "percentages",
    topicId: "a1000000-0000-4000-8000-000000000003",
    categoryGroup: "Aptitude and Logical Reasoning",
    difficulty: "easy",
  },
  {
    keywords: ["ratio and proportion"],
    skillSlugs: [],
    linkedModule: "aptitude",
    topicSlug: "ratio-and-proportion",
    topicId: "a1000000-0000-4000-8000-000000000004",
    categoryGroup: "Aptitude and Logical Reasoning",
    difficulty: "easy",
  },
  {
    keywords: ["average", "averages"],
    skillSlugs: [],
    linkedModule: "aptitude",
    topicSlug: "average",
    topicId: "a1000000-0000-4000-8000-000000000005",
    categoryGroup: "Aptitude and Logical Reasoning",
    difficulty: "easy",
  },
  {
    keywords: ["profit and loss"],
    skillSlugs: [],
    linkedModule: "aptitude",
    topicSlug: "profit-and-loss",
    topicId: "a1000000-0000-4000-8000-000000000006",
    categoryGroup: "Aptitude and Logical Reasoning",
    difficulty: "medium",
  },
  {
    keywords: ["simple and compound interest"],
    skillSlugs: [],
    linkedModule: "aptitude",
    topicSlug: "simple-and-compound-interest",
    topicId: "a1000000-0000-4000-8000-000000000007",
    categoryGroup: "Aptitude and Logical Reasoning",
    difficulty: "medium",
  },
  {
    keywords: ["time and work"],
    skillSlugs: [],
    linkedModule: "aptitude",
    topicSlug: "time-and-work",
    topicId: "a1000000-0000-4000-8000-000000000008",
    categoryGroup: "Aptitude and Logical Reasoning",
    difficulty: "medium",
  },
  {
    keywords: ["time, speed and distance", "time speed and distance"],
    skillSlugs: [],
    linkedModule: "aptitude",
    topicSlug: "time-speed-and-distance",
    topicId: "a1000000-0000-4000-8000-000000000010",
    categoryGroup: "Aptitude and Logical Reasoning",
    difficulty: "medium",
  },
  {
    keywords: ["logical reasoning", "number series"],
    skillSlugs: ["logical-reasoning"],
    linkedModule: "aptitude",
    topicSlug: "number-series",
    topicId: "a1000000-0000-4000-8000-000000000011",
    categoryGroup: "Aptitude and Logical Reasoning",
    difficulty: "easy",
  },
  {
    keywords: ["alphabet series"],
    skillSlugs: [],
    linkedModule: "aptitude",
    topicSlug: "alphabet-series",
    topicId: "a1000000-0000-4000-8000-000000000017",
    categoryGroup: "Aptitude and Logical Reasoning",
    difficulty: "easy",
  },
  {
    keywords: ["coding and decoding", "coding-decoding"],
    skillSlugs: [],
    linkedModule: "aptitude",
    topicSlug: "coding-and-decoding",
    topicId: "a1000000-0000-4000-8000-000000000012",
    categoryGroup: "Aptitude and Logical Reasoning",
    difficulty: "easy",
  },
  {
    keywords: ["blood relations"],
    skillSlugs: [],
    linkedModule: "aptitude",
    topicSlug: "blood-relations",
    topicId: "a1000000-0000-4000-8000-000000000013",
    categoryGroup: "Aptitude and Logical Reasoning",
    difficulty: "easy",
  },
  {
    keywords: ["direction sense"],
    skillSlugs: [],
    linkedModule: "aptitude",
    topicSlug: "direction-sense",
    topicId: "a1000000-0000-4000-8000-000000000014",
    categoryGroup: "Aptitude and Logical Reasoning",
    difficulty: "easy",
  },
  {
    keywords: ["seating arrangement", "seating arrangements"],
    skillSlugs: [],
    linkedModule: "aptitude",
    topicSlug: "seating-arrangement",
    topicId: "a1000000-0000-4000-8000-000000000015",
    categoryGroup: "Aptitude and Logical Reasoning",
    difficulty: "medium",
  },
  {
    keywords: ["syllogisms"],
    skillSlugs: [],
    linkedModule: "aptitude",
    topicSlug: "syllogisms",
    topicId: "a1000000-0000-4000-8000-000000000016",
    categoryGroup: "Aptitude and Logical Reasoning",
    difficulty: "medium",
  },

  // Verbal Ability
  {
    keywords: ["verbal ability", "reading comprehension"],
    skillSlugs: ["verbal-ability"],
    linkedModule: "aptitude",
    topicSlug: "reading-comprehension",
    topicId: "a1000000-0000-4000-8000-000000000018",
    categoryGroup: "Verbal Ability",
    difficulty: "medium",
  },
  {
    keywords: ["synonyms and antonyms", "vocabulary"],
    skillSlugs: [],
    linkedModule: "aptitude",
    topicSlug: "synonyms-and-antonyms",
    topicId: "a1000000-0000-4000-8000-000000000019",
    categoryGroup: "Verbal Ability",
    difficulty: "easy",
  },
  {
    keywords: ["sentence correction", "grammar"],
    skillSlugs: [],
    linkedModule: "aptitude",
    topicSlug: "sentence-correction",
    topicId: "a1000000-0000-4000-8000-000000000021",
    categoryGroup: "Verbal Ability",
    difficulty: "medium",
  },
  {
    keywords: ["error spotting"],
    skillSlugs: [],
    linkedModule: "aptitude",
    topicSlug: "error-spotting",
    topicId: "a1000000-0000-4000-8000-000000000020",
    categoryGroup: "Verbal Ability",
    difficulty: "medium",
  },
  {
    keywords: ["para jumbles"],
    skillSlugs: [],
    linkedModule: "aptitude",
    topicSlug: "para-jumbles",
    topicId: "a1000000-0000-4000-8000-000000000022",
    categoryGroup: "Verbal Ability",
    difficulty: "medium",
  },
];

function normalizeTopicNameForLookup(rawName) {
  return String(rawName || "")
    .replace(/\s*—\s*applied practice$/i, "")
    .replace(/\s+preparation$/i, "")
    .replace(/\s*&\s*/g, " and ")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

export function inferCategoryGroup({
  topicName = "",
  skillCategory = "",
  phaseKey = "",
} = {}) {
  const lower = String(topicName || "").toLowerCase();
  if (phaseKey === "selection_round_prep") return "Interview Preparation";
  if (phaseKey === "final_assessment") return "Company-Specific Preparation";
  if (
    lower.includes("system design") ||
    skillCategory === "system_design" ||
    lower.includes("scalability") ||
    lower.includes("caching") ||
    lower.includes("microservices")
  ) {
    return "System Design";
  }
  if (
    skillCategory === "frontend" ||
    skillCategory === "backend" ||
    lower.includes("react") ||
    lower.includes("node") ||
    lower.includes("rest") ||
    lower.includes("graphql") ||
    lower.includes("html") ||
    lower.includes("css")
  ) {
    return "Web Development";
  }
  if (
    lower.includes("verbal") ||
    lower.includes("grammar") ||
    lower.includes("reading comprehension") ||
    lower.includes("para jumbles") ||
    lower.includes("error spotting") ||
    lower.includes("synonyms")
  ) {
    return "Verbal Ability";
  }
  if (
    lower.includes("aptitude") ||
    lower.includes("logical") ||
    lower.includes("percentage") ||
    lower.includes("profit") ||
    lower.includes("probability") ||
    lower.includes("syllogism") ||
    lower.includes("blood relation") ||
    lower.includes("seating")
  ) {
    return "Aptitude and Logical Reasoning";
  }
  if (skillCategory === "programming_languages") return "Programming Languages";
  if (skillCategory === "dsa") return "Data Structures and Algorithms";
  if (skillCategory === "databases") return "DBMS and SQL";
  if (
    lower.includes("interview") ||
    lower.includes("behavioral") ||
    lower.includes("hr") ||
    skillCategory === "communication_soft_skills"
  ) {
    return "Interview Preparation";
  }
  return "Company-Specific Preparation";
}

/**
 * Resolves stable linked module, roadmap_items ID, slug, category group, and difficulty
 * for a company roadmap topic using DB mappings + deterministic table fallbacks.
 */
export function resolveRoadmapTopicMapping({
  topicName = "",
  canonicalSkillId = null,
  canonicalSlug = null,
  skillCategory = "",
  phaseKey = "",
  dbMappings = [],
  roadmapItems = [],
} = {}) {
  const normalizedName = normalizeTopicNameForLookup(topicName);
  const itemById = new Map((roadmapItems || []).map((i) => [i.id, i]));
  const itemBySlug = new Map((roadmapItems || []).map((i) => [i.slug, i]));

  // 1. Prefer exact DB mapping match on keyword_pattern
  const dbExact = (dbMappings || []).find(
    (m) => String(m.keyword_pattern || "").toLowerCase() === normalizedName
  );
  if (dbExact) {
    const item = itemById.get(dbExact.roadmap_item_id);
    return {
      linkedModule: dbExact.linked_module,
      linkedRoadmapItemId: dbExact.roadmap_item_id,
      linkedTopicSlug: item?.slug || null,
      categoryGroup: dbExact.category_group,
      difficulty: dbExact.difficulty || "medium",
    };
  }

  // 2. Deterministic keyword match in curated STABLE_TOPIC_MAPPINGS
  const staticExact = STABLE_TOPIC_MAPPINGS.find((entry) =>
    entry.keywords.includes(normalizedName)
  );
  if (staticExact) {
    const item =
      itemBySlug.get(staticExact.topicSlug) || itemById.get(staticExact.topicId);
    return {
      linkedModule: staticExact.linkedModule,
      linkedRoadmapItemId: item?.id || staticExact.topicId,
      linkedTopicSlug: item?.slug || staticExact.topicSlug,
      categoryGroup: staticExact.categoryGroup,
      difficulty: staticExact.difficulty,
    };
  }

  // 3. DB mapping match via canonical_skill_id
  if (canonicalSkillId) {
    const dbCanonical = (dbMappings || [])
      .filter((m) => m.canonical_skill_id === canonicalSkillId)
      .sort((a, b) => (a.priority_order ?? 1) - (b.priority_order ?? 1))[0];
    if (dbCanonical) {
      const item = itemById.get(dbCanonical.roadmap_item_id);
      return {
        linkedModule: dbCanonical.linked_module,
        linkedRoadmapItemId: dbCanonical.roadmap_item_id,
        linkedTopicSlug: item?.slug || null,
        categoryGroup: dbCanonical.category_group,
        difficulty: dbCanonical.difficulty || "medium",
      };
    }
  }

  // 4. Static canonical slug fallback
  if (canonicalSlug) {
    const staticSlug = STABLE_TOPIC_MAPPINGS.find((entry) =>
      entry.skillSlugs.includes(canonicalSlug)
    );
    if (staticSlug) {
      const item =
        itemBySlug.get(staticSlug.topicSlug) || itemById.get(staticSlug.topicId);
      return {
        linkedModule: staticSlug.linkedModule,
        linkedRoadmapItemId: item?.id || staticSlug.topicId,
        linkedTopicSlug: item?.slug || staticSlug.topicSlug,
        categoryGroup: staticSlug.categoryGroup,
        difficulty: staticSlug.difficulty,
      };
    }
  }

  // 5. Fallback for non-module topics (REST APIs, React, System Design, HR, Company Review)
  return {
    linkedModule: phaseKey === "final_assessment" ? "company" : null,
    linkedRoadmapItemId: null,
    linkedTopicSlug: null,
    categoryGroup: inferCategoryGroup({ topicName, skillCategory, phaseKey }),
    difficulty: "medium",
  };
}

export function buildModuleNavigationUrl(linkedModule, linkedTopicSlug, fromCompanyId = null) {
  if (!linkedTopicSlug) return null;
  let baseUrl;
  if (linkedModule === "technical") {
    baseUrl = `/app/interview/technical/topics/${linkedTopicSlug}`;
  } else if (linkedModule === "aptitude") {
    baseUrl = `/app/practice/aptitude/topics/${linkedTopicSlug}`;
  } else {
    return null;
  }

  if (fromCompanyId) {
    return `${baseUrl}?fromCompany=${encodeURIComponent(fromCompanyId)}`;
  }
  return baseUrl;
}

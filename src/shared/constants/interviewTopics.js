/**
 * Structural topic & category taxonomies for Technical and HR Interview Preparation.
 * These define navigation/grouping structure only — never hardcoded question counts or answers.
 */

export const TECHNICAL_DOMAINS = ["technical", "system-design"];
export const HR_DOMAIN = "hr";
export const ALL_INTERVIEW_DOMAINS = ["technical", "system-design", "hr"];

export const TECHNICAL_CATEGORY_GROUPS = [
  {
    id: "programming-cs",
    title: "Programming and Computer Science",
    description:
      "Core languages, algorithms, OOP, operating systems, databases, and networking.",
    topics: [
      "C++",
      "Java",
      "Python",
      "Data Structures and Algorithms",
      "Object-Oriented Programming",
      "Operating Systems",
      "Database Management Systems",
      "Computer Networks",
      "SQL",
    ],
  },
  {
    id: "development-engineering",
    title: "Development and Engineering",
    description:
      "Full-stack web technologies, APIs, version control, system design, and SDLC.",
    topics: [
      "JavaScript",
      "React",
      "Node.js",
      "Express.js",
      "REST APIs",
      "MongoDB",
      "System Design",
      "Git and GitHub",
      "Software Development Life Cycle",
    ],
  },
  {
    id: "advanced-preparation",
    title: "Advanced Preparation",
    description:
      "Deep-dive internals, database optimization, concurrency, distributed systems, and scale.",
    topics: [
      "Operating system internals",
      "Database indexing and query optimization",
      "Concurrency and synchronization",
      "Memory management",
      "Distributed systems fundamentals",
      "Caching and Redis",
      "API design and security",
      "Scalability and reliability",
    ],
  },
];

export const ALL_TECHNICAL_TOPICS = TECHNICAL_CATEGORY_GROUPS.flatMap(
  (group) => group.topics
);

export const HR_CATEGORIES = [
  "Self-introduction",
  "Strengths and weaknesses",
  "Career goals",
  "Why should we hire you?",
  "Why this company?",
  "Teamwork and collaboration",
  "Leadership",
  "Conflict resolution",
  "Time management",
  "Problem-solving experiences",
  "Project explanation",
  "Internship and experience questions",
  "Situational and behavioral questions",
  "Salary expectations",
  "Relocation and availability",
];

/**
 * Resolves which Technical category group a topic belongs to.
 * @param {string | null | undefined} topic
 * @returns {string}
 */
export function resolveTechnicalCategoryGroup(topic) {
  if (!topic || typeof topic !== "string") {
    return TECHNICAL_CATEGORY_GROUPS[0].title;
  }
  const normalized = topic.trim().toLowerCase();
  const match = TECHNICAL_CATEGORY_GROUPS.find((group) =>
    group.topics.some((item) => item.toLowerCase() === normalized)
  );
  return match ? match.title : TECHNICAL_CATEGORY_GROUPS[0].title;
}

/**
 * Static sample roadmaps for Phase 2 public preview pages.
 * Replaced by live Supabase roadmap summaries in Phase 6.
 */
export const SAMPLE_ROADMAPS = [
  {
    slug: "dsa-sde-mastery",
    title: "Software Development Engineer (SDE) & DSA",
    targetRole: "SDE / Product Engineering",
    difficulty: "intermediate",
    durationWeeks: 12,
    summary:
      "Master arrays, trees, graphs, dynamic programming, and core CS fundamentals tailored for product-based campus placements.",
    highlights: ["Arrays & Hashing", "Trees & Graphs", "DP Patterns", "CS Core"],
    sections: [
      { title: "Arrays, Strings & Two Pointers", estimatedHours: 14 },
      { title: "Stacks, Queues & Linked Lists", estimatedHours: 10 },
      { title: "Trees, Tries & Binary Search", estimatedHours: 16 },
      { title: "Graphs & Shortest Paths", estimatedHours: 14 },
      { title: "Dynamic Programming Essentials", estimatedHours: 18 },
      { title: "OOP, DBMS, OS & Mock Interviews", estimatedHours: 12 },
    ],
  },
  {
    slug: "fullstack-web-placement",
    title: "Full-Stack Web Developer Track",
    targetRole: "Full-Stack / Frontend Engineer",
    difficulty: "beginner",
    durationWeeks: 10,
    summary:
      "Build production web fundamentals across JavaScript, React, SQL databases, REST APIs, and frontend interview rounds.",
    highlights: ["Modern JS", "React & State", "SQL & APIs", "System Basics"],
    sections: [
      { title: "HTML, CSS & Responsive Layouts", estimatedHours: 10 },
      { title: "JavaScript Deep Dive & Async Patterns", estimatedHours: 14 },
      { title: "React Components, Hooks & Routing", estimatedHours: 16 },
      { title: "Relational Databases & SQL Queries", estimatedHours: 12 },
      { title: "Debugging, Security & Project Pitch", estimatedHours: 10 },
    ],
  },
  {
    slug: "campus-aptitude-core-cs",
    title: "Campus Placement Foundation (Aptitude + Core)",
    targetRole: "Graduate Engineer Trainee / Analyst",
    difficulty: "beginner",
    durationWeeks: 8,
    summary:
      "Designed for mass recruiters and core IT drives: quantitative aptitude, logical reasoning, verbal ability, and foundational coding.",
    highlights: ["Quant Speed", "Logical Puzzles", "SQL & OOP", "HR Rounds"],
    sections: [
      { title: "Number Systems, Percentages & Ratios", estimatedHours: 12 },
      { title: "Time, Speed, Work & Probability", estimatedHours: 12 },
      { title: "Logical Reasoning & Data Interpretation", estimatedHours: 10 },
      { title: "Foundational Coding & SQL Queries", estimatedHours: 14 },
      { title: "HR & Behavioural Story Preparation", estimatedHours: 6 },
    ],
  },
  {
    slug: "data-analytics-sql-track",
    title: "Data Analyst & Business Intelligence",
    targetRole: "Data Analyst / Associate Consultant",
    difficulty: "advanced",
    durationWeeks: 10,
    summary:
      "Sharpen advanced SQL joins, window functions, Python data wrangling, probability case studies, and structured guesstimates.",
    highlights: ["Window SQL", "Python & Pandas", "Case Studies", "Aptitude"],
    sections: [
      { title: "SQL Aggregations, Joins & CTEs", estimatedHours: 14 },
      { title: "Analytical SQL & Query Optimization", estimatedHours: 12 },
      { title: "Python Data Analysis & Statistics", estimatedHours: 16 },
      { title: "Guesstimates & Business Case Rounds", estimatedHours: 10 },
    ],
  },
];

/**
 * Finds a sample roadmap by slug.
 * @param {string} slug
 */
export function getSampleRoadmapBySlug(slug) {
  return SAMPLE_ROADMAPS.find((roadmap) => roadmap.slug === slug) || null;
}

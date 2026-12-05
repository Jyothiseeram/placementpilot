/**
 * Shared JSDoc entity typedefs (JavaScript only — no TypeScript).
 */

/**
 * @typedef {'student' | 'admin'} UserRole
 */

/**
 * @typedef {Object} UserProfile
 * @property {string} id
 * @property {string} full_name
 * @property {string} college_name
 * @property {number} graduation_year
 * @property {UserRole} role
 * @property {string | null} [branch]
 * @property {string | null} [avatar_url]
 * @property {string} created_at
 */

/**
 * @typedef {'easy' | 'medium' | 'hard'} DifficultyLevel
 */

/**
 * @typedef {Object} RoadmapSummary
 * @property {string} id
 * @property {string} slug
 * @property {string} title
 * @property {string} description
 * @property {string} domain
 * @property {number} item_count
 * @property {boolean} is_published
 */

export {};

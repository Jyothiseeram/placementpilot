import {
  CANONICAL_SKILL_TAXONOMY,
  SKILL_CATEGORIES,
  TOPIC_PRIORITIES,
  matchCanonicalSkill,
} from "../shared/constants/companyApplications.js";
import { AppError } from "../shared/errors.js";

const VALID_CATEGORY_SET = new Set(SKILL_CATEGORIES.map((c) => c.id));
const VALID_PRIORITY_SET = new Set(TOPIC_PRIORITIES.map((p) => p.id));

function escapeRegExp(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function containsKeyword(haystackLower, keyword) {
  const normalized = keyword.trim().toLowerCase();
  if (!normalized) return false;

  // Special case: avoid matching "java" inside "javascript"
  if (normalized === "java") {
    return /\bjava\b(?!script)/i.test(haystackLower);
  }
  if (normalized === "c++") {
    return /(?:^|[\s,;/()])c\+\+(?=$|[\s,;/().,:;!?])/i.test(haystackLower);
  }

  const pattern = new RegExp(
    `(?:^|[\\s,;/()\\-])${escapeRegExp(normalized)}(?=$|[\\s,;/()\\-.,:;!?])`,
    "i"
  );
  return pattern.test(haystackLower);
}

function splitSections(jobDescription = "") {
  const lines = String(jobDescription || "")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  const sections = {
    overview: [],
    responsibilities: [],
    required: [],
    preferred: [],
  };

  let current = "overview";

  for (const line of lines) {
    const cleanLine = line.replace(/^[-*•\d.)\s]+/, "").trim();
    const lower = cleanLine.toLowerCase();

    if (
      /^(responsibilities|key responsibilities|what you'?ll do|role overview|duties)\b[:\s-]*$/i.test(
        lower
      ) ||
      /^(responsibilities|what you'?ll do):/i.test(lower)
    ) {
      current = "responsibilities";
      const afterColon = cleanLine.split(/:\s*/).slice(1).join(": ").trim();
      if (afterColon) sections.responsibilities.push(afterColon);
      continue;
    }

    if (
      /^(preferred|nice to have|bonus|good to have|preferred qualifications)\b[:\s-]*$/i.test(
        lower
      ) ||
      /^(preferred|nice to have|bonus):/i.test(lower)
    ) {
      current = "preferred";
      const afterColon = cleanLine.split(/:\s*/).slice(1).join(": ").trim();
      if (afterColon) sections.preferred.push(afterColon);
      continue;
    }

    if (
      /^(requirements|required qualifications|required skills|minimum qualifications|qualifications|skills required|must have|what we'?re looking for)\b[:\s-]*$/i.test(
        lower
      ) ||
      /^(requirements|required qualifications|qualifications):/i.test(lower)
    ) {
      current = "required";
      const afterColon = cleanLine.split(/:\s*/).slice(1).join(": ").trim();
      if (afterColon) sections.required.push(afterColon);
      continue;
    }

    if (cleanLine) {
      sections[current].push(cleanLine);
    }
  }

  return sections;
}

function mapSkillToSuppliedRounds(canonicalEntry, suppliedRounds = []) {
  if (!Array.isArray(suppliedRounds) || suppliedRounds.length === 0) {
    return [];
  }

  const defaultRoundTypes = new Set(canonicalEntry?.defaultRounds || []);
  const matches = [];

  for (const round of suppliedRounds) {
    const rType = round.roundType || round.round_type || "";
    const rName = round.roundName || round.round_name || "";
    const rTopics = Array.isArray(round.topicsTested || round.topics_tested)
      ? (round.topicsTested || round.topics_tested).map((t) =>
          String(t).toLowerCase()
        )
      : [];

    const matchesByType = defaultRoundTypes.has(rType);
    const skillLower = canonicalEntry?.name?.toLowerCase() || "";
    const matchesByTopic =
      skillLower &&
      (rName.toLowerCase().includes(skillLower) ||
        rTopics.some((t) => t.includes(skillLower)));

    if (matchesByType || matchesByTopic) {
      matches.push(rName);
    }
  }

  // Fallback for general technical skills when rounds exist but no specific roundType matched
  if (matches.length === 0) {
    const techRound = suppliedRounds.find((r) =>
      ["technical_interview_1", "technical_interview_2", "online_assessment"].includes(
        r.roundType || r.round_type
      )
    );
    if (techRound) {
      matches.push(techRound.roundName || techRound.round_name);
    }
  }

  return [...new Set(matches.filter(Boolean))];
}

/**
 * Validates and normalizes AI-generated or parser-generated job analysis payloads
 * against the strict PlacementPilot application schema.
 */
export function validateAndNormalizeAnalysis(rawPayload, context = {}) {
  if (!rawPayload || typeof rawPayload !== "object" || Array.isArray(rawPayload)) {
    throw new AppError("Job analysis returned an invalid payload structure.", {
      code: "INVALID_ANALYSIS_PAYLOAD",
      status: 422,
    });
  }

  const suppliedRounds = Array.isArray(context.rounds) ? context.rounds : [];
  const validRoundMap = new Map(
    suppliedRounds
      .map((r) => {
        const name = String(r.roundName || r.round_name || "").trim();
        return name ? [name.toLowerCase(), name] : null;
      })
      .filter(Boolean)
  );

  const manualSkills = Array.isArray(context.manualSkills)
    ? context.manualSkills
    : [];

  const sanitizeList = (list, limit = 20) => {
    if (!Array.isArray(list)) return [];
    const seen = new Set();
    const out = [];
    for (const item of list) {
      if (typeof item !== "string") continue;
      const trimmed = item.trim();
      if (!trimmed) continue;
      const key = trimmed.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(trimmed);
      if (out.length >= limit) break;
    }
    return out;
  };

  const normalizedSkills = [];
  const seenSkillKeys = new Set();

  const pushSkill = (rawSkill, fallbackReqType, defaultSource) => {
    if (!rawSkill || typeof rawSkill !== "object") return;
    const skillName = String(
      rawSkill.skillName || rawSkill.skill_name || ""
    ).trim();
    if (!skillName) return;

    const dedupeKey = skillName.toLowerCase();
    if (seenSkillKeys.has(dedupeKey)) return;
    seenSkillKeys.add(dedupeKey);

    const canonical = matchCanonicalSkill(skillName);
    const rawCategory = rawSkill.category;
    const category = VALID_CATEGORY_SET.has(rawCategory)
      ? rawCategory
      : canonical?.category || "cs_fundamentals";

    const requirementType =
      rawSkill.requirementType === "preferred" ||
      rawSkill.requirement_type === "preferred"
        ? "preferred"
        : fallbackReqType || "required";

    const rawPriority = rawSkill.priority;
    const priority = VALID_PRIORITY_SET.has(rawPriority)
      ? rawPriority
      : requirementType === "required"
        ? "high"
        : "medium";

    const competencies = sanitizeList(
      rawSkill.technicalCompetencies || rawSkill.technical_competencies,
      8
    );

    const rawRounds = Array.isArray(rawSkill.relevantRounds || rawSkill.relevant_rounds)
      ? rawSkill.relevantRounds || rawSkill.relevant_rounds
      : [];
    const relevantRounds = [];
    for (const rName of rawRounds) {
      if (typeof rName !== "string") continue;
      const matchedName = validRoundMap.get(rName.trim().toLowerCase());
      if (matchedName && !relevantRounds.includes(matchedName)) {
        relevantRounds.push(matchedName);
      }
    }

    normalizedSkills.push({
      skillName: skillName.slice(0, 120),
      canonicalSlug: canonical?.slug || null,
      category,
      requirementType,
      priority,
      description:
        typeof rawSkill.description === "string"
          ? rawSkill.description.trim().slice(0, 400)
          : "",
      technicalCompetencies:
        competencies.length > 0 ? competencies : canonical?.competencies || [],
      relevantRounds:
        relevantRounds.length > 0
          ? relevantRounds
          : canonical
            ? mapSkillToSuppliedRounds(canonical, suppliedRounds)
            : [],
      source: rawSkill.source || defaultSource,
    });
  };

  // Preserve student-entered manual skills first so user input is never lost
  for (const manual of manualSkills) {
    pushSkill(
      {
        ...manual,
        source: "manual",
      },
      manual.requirementType || "required",
      "manual"
    );
  }

  for (const reqSkill of rawPayload.requiredSkills || []) {
    pushSkill(reqSkill, "required", "ai_extracted");
  }

  for (const prefSkill of rawPayload.preferredSkills || []) {
    pushSkill(prefSkill, "preferred", "ai_extracted");
  }

  return {
    analysisSource: rawPayload.analysisSource || "ai_provider",
    provider: rawPayload.provider || null,
    model: rawPayload.model || null,
    analyzedAt: rawPayload.analyzedAt || new Date().toISOString(),
    roleOverview:
      typeof rawPayload.roleOverview === "string"
        ? rawPayload.roleOverview.trim()
        : "",
    responsibilities: sanitizeList(rawPayload.responsibilities, 20),
    requiredQualifications: sanitizeList(rawPayload.requiredQualifications, 20),
    preferredQualifications: sanitizeList(rawPayload.preferredQualifications, 20),
    skills: normalizedSkills,
    ambiguities: sanitizeList(rawPayload.ambiguities, 12),
  };
}

/**
 * Deterministic rule-based JD extractor used when an external AI provider key is not
 * configured on the Supabase Edge Function. Strictly extracts only what is present
 * in the submitted text and supplied rounds (never fabricates technologies or rounds).
 */
export function runDeterministicJobAnalysis({
  jobRole = "",
  jobDescription = "",
  roleOverview = "",
  responsibilities = [],
  requiredQualifications = [],
  preferredQualifications = [],
  manualSkills = [],
  rounds = [],
} = {}) {
  const sections = splitSections(jobDescription);
  const resolvedOverview =
    (typeof roleOverview === "string" && roleOverview.trim()) ||
    sections.overview.slice(0, 3).join(" ");

  const resolvedResponsibilities =
    Array.isArray(responsibilities) && responsibilities.length > 0
      ? responsibilities
      : sections.responsibilities;

  const resolvedRequiredQuals =
    Array.isArray(requiredQualifications) && requiredQualifications.length > 0
      ? requiredQualifications
      : sections.required;

  const resolvedPreferredQuals =
    Array.isArray(preferredQualifications) && preferredQualifications.length > 0
      ? preferredQualifications
      : sections.preferred;

  const requiredCorpus = [
    jobRole,
    resolvedOverview,
    ...resolvedResponsibilities,
    ...resolvedRequiredQuals,
    sections.overview.join(" "),
  ]
    .join("\n")
    .toLowerCase();

  const preferredCorpus = resolvedPreferredQuals.join("\n").toLowerCase();
  const fullCorpus = `${requiredCorpus}\n${preferredCorpus}`;

  const requiredSkills = [];
  const preferredSkills = [];

  for (const entry of CANONICAL_SKILL_TAXONOMY) {
    const matchedInRequired = entry.aliases.some((alias) =>
      containsKeyword(requiredCorpus, alias)
    );
    const matchedInPreferred = entry.aliases.some((alias) =>
      containsKeyword(preferredCorpus, alias)
    );

    if (matchedInRequired) {
      requiredSkills.push({
        skillName: entry.name,
        category: entry.category,
        requirementType: "required",
        priority:
          entry.category === "dsa" || entry.category === "cs_fundamentals"
            ? "critical"
            : "high",
        description: `Identified from job description requirements (${entry.name}).`,
        technicalCompetencies: entry.competencies,
        relevantRounds: mapSkillToSuppliedRounds(entry, rounds),
        source: "ai_extracted",
      });
    } else if (matchedInPreferred) {
      preferredSkills.push({
        skillName: entry.name,
        category: entry.category,
        requirementType: "preferred",
        priority: "medium",
        description: `Identified under preferred qualifications (${entry.name}).`,
        technicalCompetencies: entry.competencies,
        relevantRounds: mapSkillToSuppliedRounds(entry, rounds),
        source: "ai_extracted",
      });
    }
  }

  const ambiguities = [];
  if (!String(jobDescription || "").trim()) {
    ambiguities.push(
      "Job description text is empty; analysis relied only on role title and manual skills."
    );
  } else if (fullCorpus.trim().length < 80) {
    ambiguities.push(
      "Job description is very brief; additional required or preferred skills may not be listed."
    );
  }
  if (resolvedResponsibilities.length === 0 && String(jobDescription || "").trim()) {
    ambiguities.push(
      "No explicit responsibilities section header was found in the job description."
    );
  }
  if (!Array.isArray(rounds) || rounds.length === 0) {
    ambiguities.push(
      "No selection rounds have been added yet, so skills are not mapped to specific interview stages."
    );
  }
  if (
    requiredSkills.length === 0 &&
    preferredSkills.length === 0 &&
    (!Array.isArray(manualSkills) || manualSkills.length === 0)
  ) {
    ambiguities.push(
      "No canonical technical skills were matched automatically. Add required skills manually to build an accurate roadmap."
    );
  }

  return validateAndNormalizeAnalysis(
    {
      analysisSource: "deterministic_parser",
      provider: "deterministic_jd_extractor",
      analyzedAt: new Date().toISOString(),
      roleOverview: resolvedOverview,
      responsibilities: resolvedResponsibilities,
      requiredQualifications: resolvedRequiredQuals,
      preferredQualifications: resolvedPreferredQuals,
      requiredSkills,
      preferredSkills,
      ambiguities,
    },
    { manualSkills, rounds }
  );
}

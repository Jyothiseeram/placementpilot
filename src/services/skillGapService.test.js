import { describe, expect, it } from "vitest";
import { evaluateApplicationSkillGaps } from "./skillGapService.js";
import { buildStudentEvidenceProfile } from "./studentEvidenceService.js";

describe("skillGapService & studentEvidenceService", () => {
  it("classifies covered, partially_mastered, needs_revision, new, and unknown strictly from real evidence", () => {
    const evidenceProfile = buildStudentEvidenceProfile({
      profile: { id: "u-1", full_name: "Student", branch: "CSE" },
      roadmaps: [{ id: "rm-1", slug: "core-cs", title: "Core CS", is_published: true }],
      roadmapItems: [
        { id: "ri-1", roadmap_id: "rm-1", title: "Object-Oriented Programming", domain: "technical" },
        { id: "ri-2", roadmap_id: "rm-1", title: "Database Management Systems", domain: "technical" },
      ],
      roadmapProgress: [
        { roadmap_item_id: "ri-1", status: "completed", completed_at: "2026-12-10T10:00:00Z" },
        { roadmap_item_id: "ri-2", status: "in_progress" },
      ],
      questions: [
        {
          id: "q-code-draft",
          title: "Graph Shortest Path",
          domain: "coding",
          difficulty: "medium",
          options: { topic_tags: ["Graphs"] },
        },
        {
          id: "q-apt-1",
          title: "Aptitude Ratios",
          domain: "aptitude",
          difficulty: "easy",
          options: { category: "Aptitude" },
        },
        {
          id: "q-apt-2",
          title: "Aptitude Probability",
          domain: "aptitude",
          difficulty: "medium",
          options: { category: "Aptitude" },
        },
      ],
      attempts: [
        // Unverified coding draft must NOT mark Graphs as covered
        {
          id: "att-draft",
          question_id: "q-code-draft",
          status: "attempted",
          score: null,
        },
        // Weak aptitude assessments (0% accuracy across 2 evaluated attempts)
        {
          id: "att-apt-1",
          question_id: "q-apt-1",
          status: "attempted",
          score: 0,
          is_correct: false,
          evaluated_at: "2026-12-12T10:00:00Z",
        },
        {
          id: "att-apt-2",
          question_id: "q-apt-2",
          status: "attempted",
          score: 0,
          is_correct: false,
          evaluated_at: "2026-12-12T10:05:00Z",
        },
      ],
      canonicalSkills: [
        { id: "cs-oop", slug: "oop", name: "Object-Oriented Programming" },
        { id: "cs-dbms", slug: "dbms", name: "Database Management Systems" },
        { id: "cs-graphs", slug: "graphs", name: "Graphs" },
        { id: "cs-dp", slug: "dynamic-programming", name: "Dynamic Programming" },
        { id: "cs-apt", slug: "aptitude-reasoning", name: "Aptitude & Logical Reasoning" },
      ],
    });

    const skills = [
      { id: "s-1", skillName: "Object-Oriented Programming", category: "cs_fundamentals", requirementType: "required", priority: "high" },
      { id: "s-2", skillName: "Database Management Systems", category: "databases", requirementType: "required", priority: "high" },
      { id: "s-3", skillName: "Graphs", category: "dsa", requirementType: "required", priority: "critical" },
      { id: "s-4", skillName: "Dynamic Programming", category: "dsa", requirementType: "required", priority: "critical" },
      { id: "s-5", skillName: "Aptitude & Logical Reasoning", category: "communication_soft_skills", requirementType: "required", priority: "medium" },
      { id: "s-6", skillName: "Proprietary Quantum SDK", category: "dev_tools", requirementType: "preferred", priority: "low" },
    ];

    const assessments = evaluateApplicationSkillGaps(skills, evidenceProfile);
    const byName = new Map(assessments.map((a) => [a.skillName, a]));

    expect(byName.get("Object-Oriented Programming").learningStatus).toBe("covered");
    expect(byName.get("Database Management Systems").learningStatus).toBe("partially_mastered");
    // Draft coding attempt is partially_mastered, NOT covered
    expect(byName.get("Graphs").learningStatus).toBe("partially_mastered");
    expect(byName.get("Graphs").identifiedGap).toMatch(/draft/i);
    // Weak aptitude assessments -> needs_revision
    expect(byName.get("Aptitude & Logical Reasoning").learningStatus).toBe("needs_revision");
    expect(byName.get("Aptitude & Logical Reasoning").proficiencyScore).toBe(0);
    // No evidence while student has active history -> new
    expect(byName.get("Dynamic Programming").learningStatus).toBe("new");
    // Unmapped specialized requirement -> unknown
    expect(byName.get("Proprietary Quantum SDK").learningStatus).toBe("unknown");
  });

  it("classifies all skills as unknown when a student has zero learning history", () => {
    const emptyEvidence = buildStudentEvidenceProfile({
      profile: { id: "u-empty", full_name: "New Student" },
    });

    const results = evaluateApplicationSkillGaps(
      [{ id: "s-1", skillName: "Arrays", category: "dsa", priority: "high" }],
      emptyEvidence
    );

    expect(results[0].learningStatus).toBe("unknown");
    expect(results[0].proficiencyScore).toBeNull();
  });

  it("distinguishes global completion from company-specific critical system design readiness", () => {
    const evidence = buildStudentEvidenceProfile({
      canonicalSkills: [{ id: "cs-sd", slug: "system-design", name: "System Design" }],
      globalSkillProgress: [
        {
          canonical_skill_id: "cs-sd",
          global_status: "covered",
          evidence_score: 75,
        },
      ],
    });

    const results = evaluateApplicationSkillGaps(
      [
        {
          id: "s-sd",
          skillName: "System Design",
          canonicalSlug: "system-design",
          category: "system_design",
          requirementType: "required",
          priority: "critical",
        },
      ],
      evidence
    );

    expect(results[0].learningStatus).toBe("partially_mastered");
    expect(results[0].identifiedGap).toMatch(/global fundamentals completed/i);
  });

  it("incorporates Study Planner history as partial study evidence without fabricating mastery scores", () => {
    const evidence = buildStudentEvidenceProfile({
      profile: { id: "u-sp", full_name: "Planner Student" },
      studyTasks: [
        {
          id: "st-1",
          title: "Review Operating Systems deadlocks and scheduling",
          description: "OS notes",
          category: "technical",
          status: "completed",
        },
        {
          id: "st-2",
          title: "Cancelled task",
          category: "coding",
          status: "cancelled",
        },
      ],
      canonicalSkills: [
        { id: "cs-os", slug: "operating-systems", name: "Operating Systems" },
      ],
    });

    expect(evidence.summary.sourcesAvailability.studyPlanner).toBe("available");
    expect(evidence.summary.studyPlannerCompletedCount).toBe(1);

    const results = evaluateApplicationSkillGaps(
      [
        {
          id: "s-os",
          skillName: "Operating Systems",
          canonicalSlug: "operating-systems",
          category: "cs_fundamentals",
          priority: "high",
        },
      ],
      evidence
    );

    expect(results[0].learningStatus).toBe("partially_mastered");
    expect(results[0].evidenceSource).toContain("study_planner");
    expect(results[0].proficiencyScore).toBeNull();
  });

  it("reflects completed shared topics across multiple applications, never marks opened topics covered, and flags unmapped skills", () => {
    const profileBefore = buildStudentEvidenceProfile({
      profile: { id: "u-shared", full_name: "Student" },
      roadmaps: [
        { id: "rm-tech", slug: "technical-preparation-roadmap", title: "Technical", domain: "technical", is_published: true },
        { id: "rm-apt", slug: "aptitude-preparation-roadmap", title: "Aptitude", domain: "aptitude", is_published: true },
      ],
      roadmapItems: [
        { id: "ri-oop", roadmap_id: "rm-tech", slug: "classes-and-objects", title: "Classes and Objects", domain: "technical", category: "Object-Oriented Programming", canonical_skill_id: "cs-oop" },
        { id: "ri-pct", roadmap_id: "rm-apt", slug: "percentages", title: "Percentages", domain: "aptitude", category: "Quantitative Aptitude", canonical_skill_id: "cs-apt" },
      ],
      roadmapProgress: [
        // Merely opened (in_progress) must NOT mark OOP as covered
        { roadmap_item_id: "ri-oop", status: "in_progress" },
        // Completed once
        { roadmap_item_id: "ri-pct", status: "completed", completed_at: "2026-12-20T10:00:00Z" },
      ],
      canonicalSkills: [
        { id: "cs-oop", slug: "oop", name: "OOP" },
        { id: "cs-apt", slug: "quantitative-aptitude", name: "Quantitative Aptitude" },
      ],
    });

    const infosysSkills = [
      { id: "s1", skillName: "OOP", canonicalSkillId: "cs-oop", canonicalSlug: "oop", requirementType: "required", priority: "high" },
      { id: "s2", skillName: "Percentages", canonicalSlug: "quantitative-aptitude", requirementType: "required", priority: "medium" },
      { id: "s3", skillName: "SAP ABAP Proprietary Module", requirementType: "preferred", priority: "low" },
    ];
    const tcsSkills = [
      { id: "s4", skillName: "Object-Oriented Programming", canonicalSkillId: "cs-oop", canonicalSlug: "oop", requirementType: "required", priority: "high" },
      { id: "s5", skillName: "Quantitative Aptitude", canonicalSlug: "quantitative-aptitude", requirementType: "required", priority: "medium" },
    ];

    const infosysRes = evaluateApplicationSkillGaps(infosysSkills, profileBefore);
    const tcsRes = evaluateApplicationSkillGaps(tcsSkills, profileBefore);

    // Opened topic is partially_mastered (NOT covered)
    expect(infosysRes[0].learningStatus).toBe("partially_mastered");
    expect(infosysRes[0].isMapped).toBe(true);
    // Completed shared topic covers both Infosys and TCS consistently
    expect(infosysRes[1].learningStatus).toBe("covered");
    expect(tcsRes[1].learningStatus).toBe("covered");
    // Unmapped requirement stays explicitly unmapped
    expect(infosysRes[2].isMapped).toBe(false);
    expect(infosysRes[2].learningStatus).toBe("unknown");
    expect(infosysRes[2].identifiedGap).toMatch(/unmapped/i);

    // Now mark OOP completed once and verify BOTH Infosys and TCS become covered
    const profileAfter = buildStudentEvidenceProfile({
      profile: { id: "u-shared", full_name: "Student" },
      roadmaps: [
        { id: "rm-tech", slug: "technical-preparation-roadmap", title: "Technical", domain: "technical", is_published: true },
        { id: "rm-apt", slug: "aptitude-preparation-roadmap", title: "Aptitude", domain: "aptitude", is_published: true },
      ],
      roadmapItems: [
        { id: "ri-oop", roadmap_id: "rm-tech", slug: "classes-and-objects", title: "Classes and Objects", domain: "technical", category: "Object-Oriented Programming", canonical_skill_id: "cs-oop" },
        { id: "ri-pct", roadmap_id: "rm-apt", slug: "percentages", title: "Percentages", domain: "aptitude", category: "Quantitative Aptitude", canonical_skill_id: "cs-apt" },
      ],
      roadmapProgress: [
        { roadmap_item_id: "ri-oop", status: "completed", completed_at: "2026-12-21T10:00:00Z" },
        { roadmap_item_id: "ri-pct", status: "completed", completed_at: "2026-12-20T10:00:00Z" },
      ],
      canonicalSkills: [
        { id: "cs-oop", slug: "oop", name: "OOP" },
        { id: "cs-apt", slug: "quantitative-aptitude", name: "Quantitative Aptitude" },
      ],
    });

    expect(evaluateApplicationSkillGaps(infosysSkills, profileAfter)[0].learningStatus).toBe("covered");
    expect(evaluateApplicationSkillGaps(tcsSkills, profileAfter)[0].learningStatus).toBe("covered");
  });
});

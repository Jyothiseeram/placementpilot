import { useMemo, useState } from "react";
import {
  AlertCircle,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Compass,
  ExternalLink,
  Layers,
  ListChecks,
  PlayCircle,
  RefreshCw,
  RotateCcw,
  Search,
  Sparkles,
  Target,
} from "lucide-react";
import { Link } from "react-router-dom";
import Badge from "../ui/Badge.jsx";
import Button from "../ui/Button.jsx";
import Card from "../ui/Card.jsx";
import EmptyState from "../ui/EmptyState.jsx";
import Input from "../ui/Input.jsx";
import ProgressBar from "../ui/ProgressBar.jsx";
import Select from "../ui/Select.jsx";
import Textarea from "../ui/Textarea.jsx";
import {
  LEARNING_STATUSES,
  TOPIC_PRIORITIES,
} from "../../shared/constants/companyApplications.js";
import {
  ROADMAP_SKILL_CATEGORIES,
  buildModuleNavigationUrl,
  inferCategoryGroup,
} from "../../shared/constants/roadmapMappings.js";
import { formatDate } from "../../shared/utils/format.js";
import { isValidHttpUrl } from "../../shared/utils/validators.js";

const DIFFICULTY_META = {
  easy: { label: "Easy", variant: "success" },
  medium: { label: "Medium", variant: "warning" },
  hard: { label: "Hard", variant: "danger" },
};

const COMPLETION_STATUS_META = {
  completed: { label: "Completed", variant: "success" },
  in_progress: { label: "In Progress", variant: "info" },
  optional_revision: { label: "Needs Revision", variant: "warning" },
  pending: { label: "Pending", variant: "neutral" },
};

const CATEGORY_DESCRIPTIONS = {
  "Programming Languages":
    "Core syntax, memory model, standard library idioms, and problem-solving speed.",
  "Data Structures and Algorithms":
    "Algorithmic complexity, core structures, problem patterns, and interview coding drills.",
  "Object-Oriented Programming":
    "Abstraction, inheritance, polymorphism, encapsulation, and SOLID design.",
  "DBMS and SQL":
    "Relational modeling, normalization, transactions, indexing, and complex SQL queries.",
  "Operating Systems":
    "Processes, threads, scheduling, synchronization, deadlocks, and virtual memory.",
  "Computer Networks":
    "OSI/TCP-IP layering, HTTP/HTTPS, DNS, routing, and network reliability.",
  "System Design":
    "Scalability, caching, partitioning, API architecture, and distributed trade-offs.",
  "Web Development":
    "Frontend rendering, state management, REST APIs, and full-stack fundamentals.",
  "Aptitude and Logical Reasoning":
    "Quantitative speed, logical deduction, series, puzzles, and assessment readiness.",
  "Verbal Ability":
    "Reading comprehension, grammar precision, vocabulary, and para-jumble fluency.",
  "Company-Specific Preparation":
    "Role expectations, hiring pattern walkthroughs, and targeted skill alignment.",
  "Interview Preparation":
    "Behavioral storytelling, resume deep dives, and final mock/HR readiness.",
};

function getCompanyInitials(companyName) {
  const parts = String(companyName || "CO")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return "CO";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

function formatDurationMinutes(minutes) {
  const total = Math.max(0, Math.round(Number(minutes) || 0));
  if (total === 0) return "—";
  if (total < 60) return `${total}m`;
  const hrs = Math.floor(total / 60);
  const mins = total % 60;
  return mins > 0 ? `${hrs}h ${mins}m` : `${hrs}h`;
}

function getEffectiveStatus(topic) {
  if (topic.isCompleted || topic.completionStatus === "completed") {
    return "completed";
  }
  if (topic.completionStatus === "in_progress") return "in_progress";
  if (topic.completionStatus === "optional_revision") return "optional_revision";
  return "pending";
}

function resolveTopicMeta(topic, applicationId, phaseKey) {
  const linkedModule = topic.linkedModule || null;
  const linkedTopicSlug = topic.linkedTopicSlug || null;
  const linkedRoadmapItemId = topic.linkedRoadmapItemId || null;
  const categoryGroup =
    topic.categoryGroup ||
    inferCategoryGroup({
      topicName: topic.topicName,
      skillCategory: topic.relatedRequirements?.[0] || "",
      phaseKey,
    });
  const difficulty = String(topic.difficulty || "medium").toLowerCase();
  const difficultyInfo = DIFFICULTY_META[difficulty] || DIFFICULTY_META.medium;
  const computedUrl =
    topic.moduleUrl ||
    (linkedModule && linkedTopicSlug && linkedRoadmapItemId
      ? buildModuleNavigationUrl(linkedModule, linkedTopicSlug, applicationId)
      : null);

  return {
    ...topic,
    categoryGroup,
    difficulty,
    difficultyLabel: topic.difficultyLabel || difficultyInfo.label,
    difficultyVariant: difficultyInfo.variant,
    effectiveStatus: getEffectiveStatus(topic),
    linkedModule,
    linkedRoadmapItemId,
    linkedTopicSlug,
    moduleUrl: computedUrl,
  };
}

/**
 * Tab 5: Redesigned Company Preparation Roadmap — SaaS learning dashboard organized by
 * Skill Categories or Preparation Phases, with cross-module links to Technical Prep
 * & Aptitude Practice, difficulty/priority filters, and live progress synchronization.
 */
function ApplicationRoadmapTab({
  detail,
  onGenerateRoadmap,
  onRequestRegenerate,
  onUpdateTopic,
  onSyncProgress,
  pendingTopicId = null,
  isGenerating = false,
  isSyncing = false,
}) {
  const { application, skills = [], rounds = [], roadmap, analytics } = detail;
  const [groupBy, setGroupBy] = useState("category");
  const [selectedSectionKey, setSelectedSectionKey] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [difficultyFilter, setDifficultyFilter] = useState("all");
  const [roundFilter, setRoundFilter] = useState("all");
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [collapsedSections, setCollapsedSections] = useState(() => new Set());
  const [expandedTopics, setExpandedTopics] = useState(() => new Set());
  const [notesDraftByTopic, setNotesDraftByTopic] = useState({});

  const normalizedData = useMemo(() => {
    if (!roadmap?.modules) {
      return {
        topics: [],
        phaseSections: [],
        categorySections: [],
        metrics: {
          totalTopics: 0,
          completedTopics: 0,
          inProgressTopics: 0,
          pendingTopics: 0,
          overallPercentage: 0,
          totalMinutes: 0,
          techTotal: 0,
          techDone: 0,
          techPercentage: 0,
          aptTotal: 0,
          aptDone: 0,
          aptPercentage: 0,
          highTotal: 0,
          highDone: 0,
          highPercentage: 0,
          skillCoveragePercentage:
            analytics?.metrics?.skillCoveragePercentage ?? 0,
        },
      };
    }

    const enrichedTopics = [];
    const phaseSections = roadmap.modules.map((mod) => {
      const modTopics = (mod.topics || []).map((t) => {
        const enriched = resolveTopicMeta(t, application?.id, mod.phaseKey);
        enrichedTopics.push(enriched);
        return enriched;
      });
      const completedCount = modTopics.filter(
        (t) => t.effectiveStatus === "completed"
      ).length;
      const inProgressCount = modTopics.filter(
        (t) => t.effectiveStatus === "in_progress"
      ).length;
      const totalCount = modTopics.length;
      const estimatedMinutes = modTopics.reduce(
        (sum, t) => sum + (Number(t.estimatedDurationMinutes) || 0),
        0
      );
      return {
        key: `phase:${mod.id}`,
        title: mod.title,
        description: mod.description,
        isCompleted:
          Boolean(mod.isCompleted) ||
          (totalCount > 0 && completedCount === totalCount),
        completedTopics: completedCount,
        inProgressTopics: inProgressCount,
        totalTopics: totalCount,
        completionPercentage:
          totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0,
        estimatedMinutes,
        topics: modTopics,
      };
    });

    const catBuckets = new Map();
    for (const cat of ROADMAP_SKILL_CATEGORIES) {
      catBuckets.set(cat, []);
    }
    for (const topic of enrichedTopics) {
      if (!catBuckets.has(topic.categoryGroup)) {
        catBuckets.set(topic.categoryGroup, []);
      }
      catBuckets.get(topic.categoryGroup).push(topic);
    }

    const categorySections = [];
    for (const [catName, catTopics] of catBuckets.entries()) {
      if (catTopics.length === 0) continue;
      const completedCount = catTopics.filter(
        (t) => t.effectiveStatus === "completed"
      ).length;
      const inProgressCount = catTopics.filter(
        (t) => t.effectiveStatus === "in_progress"
      ).length;
      const totalCount = catTopics.length;
      const estimatedMinutes = catTopics.reduce(
        (sum, t) => sum + (Number(t.estimatedDurationMinutes) || 0),
        0
      );
      categorySections.push({
        key: `cat:${catName}`,
        title: catName,
        description: CATEGORY_DESCRIPTIONS[catName] || "",
        isCompleted: totalCount > 0 && completedCount === totalCount,
        completedTopics: completedCount,
        inProgressTopics: inProgressCount,
        totalTopics: totalCount,
        completionPercentage:
          totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0,
        estimatedMinutes,
        topics: catTopics,
      });
    }

    const totalTopics = enrichedTopics.length;
    const completedTopics = enrichedTopics.filter(
      (t) => t.effectiveStatus === "completed"
    ).length;
    const inProgressTopics = enrichedTopics.filter(
      (t) => t.effectiveStatus === "in_progress"
    ).length;
    const pendingTopics = Math.max(
      0,
      totalTopics - completedTopics - inProgressTopics
    );
    const totalMinutes = enrichedTopics.reduce(
      (sum, t) => sum + (Number(t.estimatedDurationMinutes) || 0),
      0
    );

    const techTopics = enrichedTopics.filter(
      (t) => t.linkedModule === "technical"
    );
    const techDone = techTopics.filter(
      (t) => t.effectiveStatus === "completed"
    ).length;

    const aptTopics = enrichedTopics.filter(
      (t) => t.linkedModule === "aptitude"
    );
    const aptDone = aptTopics.filter(
      (t) => t.effectiveStatus === "completed"
    ).length;

    const highTopics = enrichedTopics.filter((t) => t.priority === "high");
    const highDone = highTopics.filter(
      (t) => t.effectiveStatus === "completed"
    ).length;

    return {
      topics: enrichedTopics,
      phaseSections,
      categorySections,
      metrics: {
        totalTopics,
        completedTopics,
        inProgressTopics,
        pendingTopics,
        overallPercentage:
          analytics?.metrics?.roadmapCompletionPercentage ??
          (totalTopics > 0
            ? Math.round((completedTopics / totalTopics) * 100)
            : 0),
        totalMinutes:
          analytics?.roadmapCounts?.totalEstimatedMinutes ?? totalMinutes,
        techTotal:
          analytics?.roadmapCounts?.technicalTotal ?? techTopics.length,
        techDone: analytics?.roadmapCounts?.technicalDone ?? techDone,
        techPercentage:
          analytics?.roadmapCounts?.technicalCompletionPercentage ??
          (techTopics.length > 0
            ? Math.round((techDone / techTopics.length) * 100)
            : 0),
        aptTotal: analytics?.roadmapCounts?.aptitudeTotal ?? aptTopics.length,
        aptDone: analytics?.roadmapCounts?.aptitudeDone ?? aptDone,
        aptPercentage:
          analytics?.roadmapCounts?.aptitudeCompletionPercentage ??
          (aptTopics.length > 0
            ? Math.round((aptDone / aptTopics.length) * 100)
            : 0),
        highTotal:
          analytics?.roadmapCounts?.highPriorityTotal ?? highTopics.length,
        highDone: analytics?.roadmapCounts?.highPriorityDone ?? highDone,
        highPercentage:
          analytics?.roadmapCounts?.highPriorityCompletionPercentage ??
          (highTopics.length > 0
            ? Math.round((highDone / highTopics.length) * 100)
            : 0),
        skillCoveragePercentage:
          analytics?.metrics?.skillCoveragePercentage ?? 0,
      },
    };
  }, [roadmap, application?.id, analytics]);

  const activeSections =
    groupBy === "phase"
      ? normalizedData.phaseSections
      : normalizedData.categorySections;

  const visibleSections = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return activeSections
      .filter(
        (sec) =>
          selectedSectionKey === "all" || sec.key === selectedSectionKey
      )
      .map((sec) => {
        const filteredTopics = sec.topics.filter((t) => {
          if (statusFilter === "completed" && t.effectiveStatus !== "completed") {
            return false;
          }
          if (
            statusFilter === "in_progress" &&
            t.effectiveStatus !== "in_progress"
          ) {
            return false;
          }
          if (statusFilter === "pending" && t.effectiveStatus !== "pending") {
            return false;
          }
          if (statusFilter === "covered" && t.learningStatus !== "covered") {
            return false;
          }
          if (priorityFilter !== "all" && t.priority !== priorityFilter) {
            return false;
          }
          if (difficultyFilter !== "all" && t.difficulty !== difficultyFilter) {
            return false;
          }
          if (roundFilter !== "all") {
            const roundMatch = (t.relatedRounds || []).includes(roundFilter);
            if (!roundMatch) return false;
          }
          if (query) {
            const haystack = [
              t.topicName,
              t.description,
              t.categoryGroup,
              ...(t.subtopics || []),
              ...(t.relatedRequirements || []),
            ]
              .join(" ")
              .toLowerCase();
            if (!haystack.includes(query)) return false;
          }
          return true;
        });

        return {
          ...sec,
          filteredTopics,
        };
      })
      .filter((sec) => sec.filteredTopics.length > 0);
  }, [
    activeSections,
    selectedSectionKey,
    statusFilter,
    priorityFilter,
    difficultyFilter,
    roundFilter,
    searchQuery,
  ]);

  if (!roadmap) {
    return (
      <Card>
        <EmptyState
          icon={<Sparkles size={26} />}
          title="No preparation roadmap generated yet"
          description="Generate a structured roadmap organized by skill categories and connected directly to Technical Preparation and Aptitude Practice."
          action={
            <Button
              type="button"
              variant="primary"
              loading={isGenerating}
              onClick={onGenerateRoadmap}
            >
              Generate Personalized Roadmap
            </Button>
          }
        />
      </Card>
    );
  }

  const hasActiveFilters =
    selectedSectionKey !== "all" ||
    statusFilter !== "all" ||
    priorityFilter !== "all" ||
    difficultyFilter !== "all" ||
    roundFilter !== "all" ||
    searchQuery.trim() !== "";

  function clearFilters() {
    setSelectedSectionKey("all");
    setStatusFilter("all");
    setPriorityFilter("all");
    setDifficultyFilter("all");
    setRoundFilter("all");
    setSearchQuery("");
  }

  function toggleSection(sectionKey) {
    setCollapsedSections((prev) => {
      const next = new Set(prev);
      if (next.has(sectionKey)) next.delete(sectionKey);
      else next.add(sectionKey);
      return next;
    });
  }

  function toggleTopicExpanded(topicId) {
    setExpandedTopics((prev) => {
      const next = new Set(prev);
      if (next.has(topicId)) next.delete(topicId);
      else next.add(topicId);
      return next;
    });
  }

  const upcomingRound = rounds[0] || null;
  const lastActivityAt =
    analytics?.timeline?.[0]?.created_at ||
    roadmap.updatedAt ||
    roadmap.generatedAt ||
    null;
  const requiredSkillNames = skills
    .map((s) => s.skillName)
    .filter(Boolean);
  const { metrics } = normalizedData;

  return (
    <div className="pp-roadmap-dashboard">
      {/* 1. Roadmap Overview Banner */}
      <Card className="pp-roadmap-overview-card" elevated>
        <div className="pp-roadmap-overview__top">
          <div className="pp-roadmap-overview__identity">
            {isValidHttpUrl(application?.logoUrl) ? (
              <img
                src={application.logoUrl}
                alt=""
                className="pp-roadmap-overview__logo"
              />
            ) : (
              <span
                className="pp-roadmap-overview__initials"
                aria-hidden="true"
              >
                {getCompanyInitials(application?.companyName)}
              </span>
            )}
            <div className="pp-roadmap-overview__titles">
              <div className="pp-roadmap-overview__eyebrow">
                <Badge variant="primary">
                  Roadmap v{roadmap.generationVersion || roadmap.version || 1}
                </Badge>
                {roadmap.summary?.aiEnriched ? (
                  <Badge variant="success">
                    AI-Personalized (
                    {roadmap.summary?.provider === "openai" ? "OpenAI" : "Gemini"}
                    )
                  </Badge>
                ) : (
                  <Badge variant="neutral">Rule-Based Plan</Badge>
                )}
                <span className="pp-roadmap-overview__meta-dot">
                  {metrics.completedTopics}/{metrics.totalTopics} topics completed
                </span>
              </div>
              <h2 className="pp-roadmap-overview__heading">
                Personalized Preparation Roadmap
              </h2>
              {roadmap.summary?.strategySummary ? (
                <p className="pp-roadmap-overview__meta-dot">
                  {roadmap.summary.strategySummary}
                </p>
              ) : null}
              {application?.companyName ? (
                <p className="pp-roadmap-overview__meta-dot">
                  {application.companyName}
                  {application.jobRole ? ` · ${application.jobRole}` : ""}
                </p>
              ) : null}
              {requiredSkillNames.length > 0 ? (
                <p
                  className="pp-roadmap-overview__skills"
                  aria-label="Target required skills"
                  title={requiredSkillNames.join(", ")}
                >
                  <strong>Target skills:</strong>{" "}
                  {requiredSkillNames.slice(0, 6).join(" · ")}
                  {requiredSkillNames.length > 6
                    ? ` (+${requiredSkillNames.length - 6} more)`
                    : ""}
                </p>
              ) : null}
            </div>
          </div>

          <div className="pp-roadmap-overview__actions">
            {onSyncProgress ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                loading={isSyncing}
                onClick={onSyncProgress}
              >
                <RefreshCw size={14} aria-hidden="true" />
                <span>Sync Progress</span>
              </Button>
            ) : null}
            <Button
              type="button"
              variant="secondary"
              size="sm"
              loading={isGenerating}
              onClick={onRequestRegenerate}
            >
              <RotateCcw size={14} aria-hidden="true" />
              <span>Regenerate Roadmap</span>
            </Button>
          </div>
        </div>

        <div className="pp-roadmap-overview__progress">
          {roadmap.summary?.fallbackUsed && roadmap.summary?.notice ? (
            <div className="pp-app-notice" role="status" style={{ marginBottom: "12px" }}>
              <AlertCircle size={16} aria-hidden="true" />
              <span>{roadmap.summary.notice}</span>
            </div>
          ) : null}
          <div className="pp-roadmap-overview__progress-head">
            <span className="pp-roadmap-overview__progress-label">
              Overall Preparation Readiness
            </span>
            <strong className="pp-roadmap-overview__progress-pct">
              {metrics.overallPercentage}%
            </strong>
          </div>
          <ProgressBar
            value={metrics.overallPercentage}
            max={100}
            ariaLabel={`Overall roadmap completion ${metrics.overallPercentage}%`}
          />
        </div>

        <dl className="pp-roadmap-overview__stats">
          <div className="pp-roadmap-stat-chip">
            <dt>Total Topics</dt>
            <dd>{metrics.totalTopics}</dd>
          </div>
          <div className="pp-roadmap-stat-chip">
            <dt>Completed</dt>
            <dd>{metrics.completedTopics}</dd>
          </div>
          <div className="pp-roadmap-stat-chip">
            <dt>In Progress</dt>
            <dd>{metrics.inProgressTopics}</dd>
          </div>
          <div className="pp-roadmap-stat-chip">
            <dt>Pending</dt>
            <dd>{metrics.pendingTopics}</dd>
          </div>
          <div className="pp-roadmap-stat-chip">
            <dt>Est. Study Time</dt>
            <dd>{formatDurationMinutes(metrics.totalMinutes)}</dd>
          </div>
          <div className="pp-roadmap-stat-chip">
            <dt>Next Round</dt>
            <dd>{upcomingRound?.roundName || "Not scheduled"}</dd>
          </div>
          <div className="pp-roadmap-stat-chip">
            <dt>Last Activity</dt>
            <dd>{lastActivityAt ? formatDate(lastActivityAt) : "Today"}</dd>
          </div>
        </dl>
      </Card>

      {/* 2. Domain & Priority Readiness Strip */}
      <div
        className="pp-roadmap-kpi-strip"
        aria-label="Preparation domain completion metrics"
      >
        <Card className="pp-roadmap-kpi-mini">
          <div className="pp-roadmap-kpi-mini__head">
            <BookOpen size={15} aria-hidden="true" />
            <span>Technical Prep</span>
          </div>
          <strong className="pp-roadmap-kpi-mini__val">
            {metrics.techTotal > 0 ? `${metrics.techPercentage}%` : "N/A"}
          </strong>
          <span className="pp-roadmap-kpi-mini__sub">
            {metrics.techDone} / {metrics.techTotal} linked topics
          </span>
        </Card>

        <Card className="pp-roadmap-kpi-mini">
          <div className="pp-roadmap-kpi-mini__head">
            <Compass size={15} aria-hidden="true" />
            <span>Aptitude Practice</span>
          </div>
          <strong className="pp-roadmap-kpi-mini__val">
            {metrics.aptTotal > 0 ? `${metrics.aptPercentage}%` : "N/A"}
          </strong>
          <span className="pp-roadmap-kpi-mini__sub">
            {metrics.aptDone} / {metrics.aptTotal} linked topics
          </span>
        </Card>

        <Card className="pp-roadmap-kpi-mini">
          <div className="pp-roadmap-kpi-mini__head">
            <Target size={15} aria-hidden="true" />
            <span>High-Priority Topics</span>
          </div>
          <strong className="pp-roadmap-kpi-mini__val">
            {metrics.highTotal > 0 ? `${metrics.highPercentage}%` : "0%"}
          </strong>
          <span className="pp-roadmap-kpi-mini__sub">
            {metrics.highDone} / {metrics.highTotal} essential completed
          </span>
        </Card>

        <Card className="pp-roadmap-kpi-mini">
          <div className="pp-roadmap-kpi-mini__head">
            <CalendarClock size={15} aria-hidden="true" />
            <span>Skill Alignment</span>
          </div>
          <strong className="pp-roadmap-kpi-mini__val">
            {metrics.skillCoveragePercentage}%
          </strong>
          <span className="pp-roadmap-kpi-mini__sub">
            {skills.length} target requirement{skills.length === 1 ? "" : "s"}
          </span>
        </Card>
      </div>

      {/* 3. Grouping Switcher & Filter Toolbar */}
      <Card>
        <div className="pp-roadmap-toolbar">
          <div className="pp-roadmap-toolbar__top">
            <div
              className="pp-roadmap-groupby"
              role="group"
              aria-label="Group roadmap topics by"
            >
              <button
                type="button"
                className={`pp-roadmap-groupby__btn ${
                  groupBy === "category" ? "pp-roadmap-groupby__btn--active" : ""
                }`.trim()}
                aria-pressed={groupBy === "category"}
                onClick={() => {
                  setGroupBy("category");
                  setSelectedSectionKey("all");
                }}
              >
                <Layers size={14} aria-hidden="true" />
                <span>By Skill Category</span>
              </button>
              <button
                type="button"
                className={`pp-roadmap-groupby__btn ${
                  groupBy === "phase" ? "pp-roadmap-groupby__btn--active" : ""
                }`.trim()}
                aria-pressed={groupBy === "phase"}
                onClick={() => {
                  setGroupBy("phase");
                  setSelectedSectionKey("all");
                }}
              >
                <ListChecks size={14} aria-hidden="true" />
                <span>By Prep Phase</span>
              </button>
            </div>

            <div className="pp-roadmap-search-wrap">
              <Search
                size={15}
                className="pp-roadmap-search-icon"
                aria-hidden="true"
              />
              <Input
                aria-label="Search roadmap topics"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search topics, subtopics, or skills..."
              />
            </div>
          </div>

          <div className="pp-roadmap-filters-selects">
            <Select
              label="Status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              options={[
                { value: "all", label: "All Statuses" },
                { value: "pending", label: "Pending" },
                { value: "in_progress", label: "In Progress" },
                { value: "completed", label: "Completed" },
                { value: "covered", label: "Covered via Skills" },
              ]}
            />
            <Select
              label="Priority"
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              options={[
                { value: "all", label: "All Priorities" },
                ...TOPIC_PRIORITIES.map((p) => ({
                  value: p.id,
                  label: p.label,
                })),
              ]}
            />
            <Select
              label="Difficulty"
              value={difficultyFilter}
              onChange={(e) => setDifficultyFilter(e.target.value)}
              options={[
                { value: "all", label: "All Difficulties" },
                { value: "easy", label: "Easy" },
                { value: "medium", label: "Medium" },
                { value: "hard", label: "Hard" },
              ]}
            />
            {rounds.length > 0 ? (
              <Select
                label="Selection Round"
                value={roundFilter}
                onChange={(e) => setRoundFilter(e.target.value)}
                options={[
                  { value: "all", label: "All Rounds" },
                  ...Array.from(
                    new Map(
                      rounds
                        .filter((r) => Boolean(r?.roundName))
                        .map((r) => [
                          r.roundName,
                          {
                            value: r.roundName,
                            label: `${r.roundOrder ?? ""}. ${r.roundName}`.replace(
                              /^\.\s*/,
                              ""
                            ),
                          },
                        ])
                    ).values()
                  ),
                ]}
              />
            ) : null}
            {hasActiveFilters ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={clearFilters}
              >
                Clear Filters
              </Button>
            ) : null}
          </div>
        </div>
      </Card>

      {/* 4. Responsive Two-Column Roadmap Learning Workspace */}
      <div className="pp-roadmap-workspace-layout">
        {/* Left Collapsible Sections Rail */}
        <aside className="pp-roadmap-rail" aria-label="Roadmap section index">
          <button
            type="button"
            className="pp-roadmap-rail__mobile-toggle"
            aria-expanded={mobileNavOpen}
            onClick={() => setMobileNavOpen((prev) => !prev)}
          >
            <span>
              {groupBy === "category"
                ? `Skill Categories (${activeSections.length})`
                : `Preparation Phases (${activeSections.length})`}
            </span>
            {mobileNavOpen ? (
              <ChevronDown size={16} aria-hidden="true" />
            ) : (
              <ChevronRight size={16} aria-hidden="true" />
            )}
          </button>

          <nav
            className={`pp-roadmap-rail__nav ${
              mobileNavOpen ? "pp-roadmap-rail__nav--open" : ""
            }`.trim()}
            aria-label="Filter by roadmap section"
          >
            <button
              type="button"
              className={`pp-roadmap-rail__item ${
                selectedSectionKey === "all"
                  ? "pp-roadmap-rail__item--active"
                  : ""
              }`.trim()}
              onClick={() => {
                setSelectedSectionKey("all");
                setMobileNavOpen(false);
              }}
            >
              <div className="pp-roadmap-rail__item-row">
                <strong>All Sections</strong>
                <span>
                  {metrics.completedTopics}/{metrics.totalTopics}
                </span>
              </div>
              <ProgressBar
                value={metrics.overallPercentage}
                max={100}
                ariaLabel={`All sections ${metrics.overallPercentage}%`}
              />
            </button>

            {activeSections.map((sec) => (
              <button
                key={sec.key}
                type="button"
                className={`pp-roadmap-rail__item ${
                  selectedSectionKey === sec.key
                    ? "pp-roadmap-rail__item--active"
                    : ""
                }`.trim()}
                onClick={() => {
                  setSelectedSectionKey(sec.key);
                  setMobileNavOpen(false);
                }}
              >
                <div className="pp-roadmap-rail__item-row">
                  <span>{sec.title}</span>
                  <strong>
                    {sec.completedTopics}/{sec.totalTopics}
                  </strong>
                </div>
                <ProgressBar
                  value={sec.completionPercentage}
                  max={100}
                  ariaLabel={`${sec.title} ${sec.completionPercentage}%`}
                />
              </button>
            ))}
          </nav>
        </aside>

        {/* Main Topic Groups */}
        <div className="pp-roadmap-modules-stack">
          {visibleSections.length === 0 ? (
            <Card>
              <EmptyState
                icon={<ListChecks size={24} />}
                title="No roadmap topics match your current filters"
                description="Reset search or filter criteria to inspect your full preparation plan."
                action={
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={clearFilters}
                  >
                    Reset Filters
                  </Button>
                }
              />
            </Card>
          ) : (
            visibleSections.map((section) => {
              const isCollapsed = collapsedSections.has(section.key);
              const sectionDone = section.filteredTopics.filter(
                (t) => t.effectiveStatus === "completed"
              ).length;
              const sectionPct =
                section.filteredTopics.length > 0
                  ? Math.round(
                      (sectionDone / section.filteredTopics.length) * 100
                    )
                  : 0;

              return (
                <Card key={section.key} className="pp-roadmap-section-card">
                  <button
                    type="button"
                    className="pp-roadmap-module-header"
                    aria-expanded={!isCollapsed}
                    onClick={() => toggleSection(section.key)}
                  >
                    <div className="pp-roadmap-module-header__left">
                      {isCollapsed ? (
                        <ChevronRight size={18} aria-hidden="true" />
                      ) : (
                        <ChevronDown size={18} aria-hidden="true" />
                      )}
                      <div>
                        <h3 className="pp-roadmap-module-title">
                          {section.title}
                        </h3>
                        {section.description ? (
                          <p className="pp-roadmap-module-desc">
                            {section.description}
                          </p>
                        ) : null}
                      </div>
                    </div>

                    <div className="pp-roadmap-module-stats">
                      <Badge
                        variant={section.isCompleted ? "success" : "neutral"}
                      >
                        {sectionDone}/{section.filteredTopics.length} done
                      </Badge>
                      <Badge variant="neutral">
                        <Clock size={11} aria-hidden="true" />
                        <span>
                          {formatDurationMinutes(section.estimatedMinutes)}
                        </span>
                      </Badge>
                      <span className="pp-roadmap-module-pct">
                        {sectionPct}%
                      </span>
                    </div>
                  </button>

                  {!isCollapsed ? (
                    <ul className="pp-roadmap-topics-list">
                      {section.filteredTopics.map((topic) => {
                        const isExpanded = expandedTopics.has(topic.id);
                        const isPending = pendingTopicId === topic.id;
                        const statusMeta =
                          COMPLETION_STATUS_META[topic.effectiveStatus] ||
                          COMPLETION_STATUS_META.pending;
                        const isCoveredAndNotCompleted =
                          topic.learningStatus === "covered" &&
                          !topic.isCompleted;
                        const learningStatusMeta =
                          LEARNING_STATUSES.find(
                            (ls) => ls.id === topic.learningStatus
                          ) || LEARNING_STATUSES[3];

                        const noteDraft =
                          notesDraftByTopic[topic.id] !== undefined
                            ? notesDraftByTopic[topic.id]
                            : topic.studentNotes || "";

                        const safeResources = (topic.resources || []).filter(
                          (r) => !r.url || isValidHttpUrl(r.url)
                        );

                        return (
                          <li
                            key={topic.id}
                            className={`pp-roadmap-topic-card ${
                              topic.isCompleted
                                ? "pp-roadmap-topic-card--completed"
                                : ""
                            }`.trim()}
                          >
                            <div className="pp-roadmap-topic-card__top">
                              <div className="pp-roadmap-topic-card__check-title">
                                <input
                                  type="checkbox"
                                  className="pp-roadmap-topic-checkbox"
                                  checked={Boolean(topic.isCompleted)}
                                  disabled={isPending}
                                  aria-label={`Mark ${topic.topicName} as ${
                                    topic.isCompleted ? "incomplete" : "completed"
                                  }`}
                                  onChange={() =>
                                    onUpdateTopic({
                                      topicId: topic.id,
                                      isCompleted: !topic.isCompleted,
                                    })
                                  }
                                />
                                <div>
                                  <div className="pp-roadmap-topic-card__title-row">
                                    <strong className="pp-roadmap-topic-card__title">
                                      {topic.topicName}
                                    </strong>
                                    {groupBy === "phase" ? (
                                      <Badge variant="neutral">
                                        {topic.categoryGroup}
                                      </Badge>
                                    ) : null}
                                  </div>
                                  {topic.description ? (
                                    <p className="pp-roadmap-topic-card__desc">
                                      {topic.description}
                                    </p>
                                  ) : null}
                                </div>
                              </div>

                              <div className="pp-roadmap-topic-card__badges">
                                <Badge variant={statusMeta.variant}>
                                  {statusMeta.label}
                                </Badge>
                                <Badge variant={topic.difficultyVariant}>
                                  {topic.difficultyLabel}
                                </Badge>
                                <Badge
                                  variant={topic.priorityVariant || "neutral"}
                                >
                                  {topic.priorityLabel || topic.priority}
                                </Badge>
                                <Badge variant="neutral">
                                  <Clock size={11} aria-hidden="true" />
                                  <span>
                                    {topic.estimatedDurationMinutes || 30} min
                                  </span>
                                </Badge>
                                {isCoveredAndNotCompleted ? (
                                  <Badge variant={learningStatusMeta.variant}>
                                    {learningStatusMeta.label}
                                  </Badge>
                                ) : null}
                              </div>
                            </div>

                            <div className="pp-roadmap-topic-card__actions-row">
                              <div className="pp-roadmap-topic-card__module-cta">
                                {topic.moduleUrl ? (
                                  <Link
                                    to={topic.moduleUrl}
                                    className="pp-roadmap-module-link"
                                  >
                                    <ExternalLink
                                      size={14}
                                      aria-hidden="true"
                                    />
                                    <span>
                                      {topic.linkedModule === "aptitude"
                                        ? "Practice in Aptitude Module"
                                        : "Open in Technical Prep"}
                                    </span>
                                  </Link>
                                ) : (
                                  <span className="pp-roadmap-fallback-pill">
                                    <AlertCircle
                                      size={13}
                                      aria-hidden="true"
                                    />
                                    <span>
                                      Company-specific topic (track progress
                                      directly)
                                    </span>
                                  </span>
                                )}
                              </div>

                              <div className="pp-roadmap-topic-card__controls">
                                {topic.learningStatus === "covered" &&
                                topic.completionStatus !==
                                  "optional_revision" ? (
                                  <Button
                                    type="button"
                                    size="sm"
                                    variant="ghost"
                                    disabled={isPending}
                                    onClick={() =>
                                      onUpdateTopic({
                                        topicId: topic.id,
                                        markRevised: true,
                                      })
                                    }
                                  >
                                    <CheckCircle2
                                      size={14}
                                      aria-hidden="true"
                                    />
                                    <span>Mark Revised</span>
                                  </Button>
                                ) : null}

                                {!topic.isCompleted ? (
                                  <Button
                                    type="button"
                                    size="sm"
                                    variant="ghost"
                                    disabled={isPending}
                                    onClick={() =>
                                      onUpdateTopic({
                                        topicId: topic.id,
                                        completionStatus:
                                          topic.effectiveStatus === "in_progress"
                                            ? "pending"
                                            : "in_progress",
                                      })
                                    }
                                  >
                                    <PlayCircle size={14} aria-hidden="true" />
                                    <span>
                                      {topic.effectiveStatus === "in_progress"
                                        ? "Mark Pending"
                                        : "Mark In Progress"}
                                    </span>
                                  </Button>
                                ) : (
                                  <Button
                                    type="button"
                                    size="sm"
                                    variant="ghost"
                                    disabled={isPending}
                                    onClick={() =>
                                      onUpdateTopic({
                                        topicId: topic.id,
                                        isCompleted: false,
                                        completionStatus: "pending",
                                      })
                                    }
                                  >
                                    <span>Reopen Topic</span>
                                  </Button>
                                )}

                                <Button
                                  type="button"
                                  size="sm"
                                  variant="outline"
                                  aria-expanded={isExpanded}
                                  onClick={() => toggleTopicExpanded(topic.id)}
                                >
                                  <span>
                                    {isExpanded ? "Hide Details" : "Details"}
                                  </span>
                                </Button>
                              </div>
                            </div>

                            {isExpanded ? (
                              <div className="pp-topic-expanded">
                                {!topic.moduleUrl ? (
                                  <p className="pp-roadmap-fallback-note">
                                    This topic does not map directly to a
                                    standalone Technical Prep or Aptitude
                                    lesson yet. Use the study checkpoints,
                                    resources, and notes below to track your
                                    readiness for{" "}
                                    {application?.companyName || "this role"}.
                                  </p>
                                ) : null}

                                {topic.subtopics?.length > 0 ? (
                                  <div>
                                    <h5 className="pp-sub-heading">
                                      Subtopics & Concepts
                                    </h5>
                                    <div className="pp-round-pill-row">
                                      {topic.subtopics.map((sub) => (
                                        <Badge key={sub} variant="neutral">
                                          {sub}
                                        </Badge>
                                      ))}
                                    </div>
                                  </div>
                                ) : null}

                                {topic.assessmentCheckpoints?.length > 0 ? (
                                  <div>
                                    <h5 className="pp-sub-heading">
                                      Verification Checkpoints
                                    </h5>
                                    <ul className="pp-topic-resource-list">
                                      {topic.assessmentCheckpoints.map((cp) => (
                                        <li key={cp}>{cp}</li>
                                      ))}
                                    </ul>
                                  </div>
                                ) : null}

                                {safeResources.length > 0 ? (
                                  <div>
                                    <h5 className="pp-sub-heading">
                                      Learning Resources
                                    </h5>
                                    <ul className="pp-topic-resource-list">
                                      {safeResources.map((res, idx) => (
                                        <li key={`${res.title}-${idx}`}>
                                          {res.url ? (
                                            <a
                                              href={res.url}
                                              target="_blank"
                                              rel="noopener noreferrer"
                                              className="pp-roadmap-external-link"
                                            >
                                              <span>{res.title}</span>
                                              <ExternalLink
                                                size={12}
                                                aria-hidden="true"
                                              />
                                            </a>
                                          ) : (
                                            <span>{res.title}</span>
                                          )}
                                        </li>
                                      ))}
                                    </ul>
                                  </div>
                                ) : null}

                                {topic.practiceQuestions?.length > 0 ? (
                                  <div>
                                    <h5 className="pp-sub-heading">
                                      Matched Practice Questions
                                    </h5>
                                    <div className="pp-round-pill-row">
                                      {topic.practiceQuestions.map((pq) => (
                                        <Link
                                          key={pq.slug}
                                          to={
                                            pq.domain === "aptitude"
                                              ? `/app/practice/aptitude/${pq.slug}`
                                              : `/app/interview/technical/${pq.slug}`
                                          }
                                          className="pp-topic-pill-link"
                                        >
                                          <span>{pq.title}</span>
                                          <ExternalLink
                                            size={12}
                                            aria-hidden="true"
                                          />
                                        </Link>
                                      ))}
                                    </div>
                                  </div>
                                ) : null}

                                {topic.relatedRounds?.length > 0 ? (
                                  <div>
                                    <h5 className="pp-sub-heading">
                                      Targeted Selection Rounds
                                    </h5>
                                    <div className="pp-round-pill-row">
                                      {topic.relatedRounds.map((roundName) => (
                                        <Badge key={roundName} variant="info">
                                          {roundName}
                                        </Badge>
                                      ))}
                                    </div>
                                  </div>
                                ) : null}

                                <div className="pp-topic-notes-box">
                                  <Textarea
                                    label="Personal Study Notes"
                                    rows={2}
                                    value={noteDraft}
                                    placeholder="Record key takeaways, weak areas, or revision reminders..."
                                    onChange={(e) =>
                                      setNotesDraftByTopic((prev) => ({
                                        ...prev,
                                        [topic.id]: e.target.value,
                                      }))
                                    }
                                  />
                                  <Button
                                    type="button"
                                    size="sm"
                                    variant="secondary"
                                    disabled={isPending}
                                    onClick={() =>
                                      onUpdateTopic({
                                        topicId: topic.id,
                                        studentNotes: noteDraft,
                                      })
                                    }
                                  >
                                    Save Notes
                                  </Button>
                                </div>
                              </div>
                            ) : null}
                          </li>
                        );
                      })}
                    </ul>
                  ) : null}
                </Card>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}

export default ApplicationRoadmapTab;

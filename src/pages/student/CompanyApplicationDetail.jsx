import { useState } from "react";
import {
  ArrowLeft,
  Building2,
  Edit3,
  RefreshCw,
  Sparkles,
} from "lucide-react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { ROUTES } from "../../app/routes.js";
import AnalysisReviewModal from "../../components/companies/AnalysisReviewModal.jsx";
import ApplicationAnalyticsTab from "../../components/companies/ApplicationAnalyticsTab.jsx";
import ApplicationFormModal from "../../components/companies/ApplicationFormModal.jsx";
import ApplicationOverviewTab from "../../components/companies/ApplicationOverviewTab.jsx";
import ApplicationRequirementsTab from "../../components/companies/ApplicationRequirementsTab.jsx";
import ApplicationRoadmapTab from "../../components/companies/ApplicationRoadmapTab.jsx";
import ApplicationRoundsTab from "../../components/companies/ApplicationRoundsTab.jsx";
import ApplicationSkillsGapTab from "../../components/companies/ApplicationSkillsGapTab.jsx";
import RoadmapRegenerateModal from "../../components/companies/RoadmapRegenerateModal.jsx";
import Badge from "../../components/ui/Badge.jsx";
import Button from "../../components/ui/Button.jsx";
import Card from "../../components/ui/Card.jsx";
import EmptyState from "../../components/ui/EmptyState.jsx";
import ErrorState from "../../components/ui/ErrorState.jsx";
import Skeleton from "../../components/ui/Skeleton.jsx";
import Tabs from "../../components/ui/Tabs.jsx";
import { toast } from "../../components/ui/toast.js";
import { useCompanyApplicationDetail } from "../../hooks/useCompanyApplications.js";
import { usePageTitle } from "../../hooks/usePageTitle.js";
import { analyzeJobApplicationWithProvider } from "../../services/aiAnalysisProvider.js";
import { toAppError } from "../../shared/errors.js";
import "./CompanyApplications.css";

const VALID_TABS = new Set([
  "overview",
  "requirements",
  "skills",
  "rounds",
  "roadmap",
  "analytics",
]);

function DetailLoader() {
  return (
    <div
      className="pp-companies-page"
      role="status"
      aria-live="polite"
      aria-label="Loading application workspace"
    >
      <Card>
        <div style={{ display: "grid", gap: "12px" }}>
          <Skeleton width="min(180px, 50%)" height="1rem" />
          <Skeleton width="min(340px, 90%)" height="1.8rem" />
          <Skeleton width="100%" height="1.2rem" />
        </div>
      </Card>
      <Card>
        <Skeleton width="100%" height="8rem" />
      </Card>
    </div>
  );
}

/**
 * Dedicated Company Application & Personalized Roadmap Workspace (/app/companies/:slug).
 */
function CompanyApplicationDetail() {
  const { slug: applicationId } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedTab = searchParams.get("tab");
  const activeTab = VALID_TABS.has(requestedTab) ? requestedTab : "overview";

  const {
    detail,
    isLoading,
    isRetrying,
    error,
    refetch,
    updateApplication,
    isUpdating,
    updateStatus,
    isUpdatingStatus,
    analyzeApplication,
    isAnalyzing,
    previewRegeneration,
    isPreviewingRegen,
    generateRoadmap,
    isGeneratingRoadmap,
    updateTopicProgress,
    pendingTopicId,
    reorderRounds,
    isReorderingRounds,
    syncProgress,
    isSyncing,
  } = useCompanyApplicationDetail(applicationId);

  const [editModalOpen, setEditModalOpen] = useState(false);
  const [reviewAnalysis, setReviewAnalysis] = useState(null);
  const [isRunningDraftAnalysis, setIsRunningDraftAnalysis] = useState(false);
  const [regenPreview, setRegenPreview] = useState(null);

  usePageTitle(
    detail?.application
      ? `${detail.application.companyName} — ${detail.application.jobRole}`
      : "Application Workspace",
    "Inspect job requirements, skill gap analysis, selection rounds, and personalized roadmap."
  );

  function handleTabChange(nextTab) {
    setSearchParams({ tab: nextTab }, { replace: true });
  }

  async function handleStatusChange(nextStatus) {
    try {
      await updateStatus(nextStatus);
      toast.success("Application status updated.");
    } catch (err) {
      toast.error(toAppError(err, "Unable to update status.").message);
    }
  }

  async function handleSaveEdit(values) {
    try {
      await updateApplication(values);
      toast.success("Application updated (existing roadmap preserved).");
      setEditModalOpen(false);
    } catch (err) {
      toast.error(toAppError(err, "Unable to update application.").message);
    }
  }

  async function handleSaveEditAndAnalyze(values) {
    try {
      await updateApplication(values);
      setEditModalOpen(false);
      await handleStartReviewableAnalysis();
    } catch (err) {
      toast.error(toAppError(err, "Unable to update & analyze.").message);
    }
  }

  async function handleStartReviewableAnalysis() {
    if (!detail?.application) return;
    setIsRunningDraftAnalysis(true);
    try {
      const result = await analyzeJobApplicationWithProvider({
        applicationId: detail.application.id,
        companyName: detail.application.companyName,
        jobRole: detail.application.jobRole,
        jobDescription: detail.application.jobDescription,
        roleOverview: detail.application.roleOverview,
        responsibilities: detail.application.responsibilities,
        requiredQualifications: detail.application.requiredQualifications,
        preferredQualifications: detail.application.preferredQualifications,
        manualSkills: detail.skills,
        rounds: detail.rounds,
      });
      setReviewAnalysis(result);
    } catch (err) {
      toast.error(toAppError(err, "Job description analysis failed.").message);
    } finally {
      setIsRunningDraftAnalysis(false);
    }
  }

  async function handleConfirmAnalysisReview(reviewedDraft) {
    try {
      await analyzeApplication({ reviewedAnalysis: reviewedDraft });
      if (detail?.roadmap) {
        const preview = await previewRegeneration();
        setReviewAnalysis(null);
        setRegenPreview(preview.diff);
      } else {
        await generateRoadmap({ confirmRegenerate: true });
        setReviewAnalysis(null);
        toast.success(
          "Job analysis saved and personalized roadmap generated."
        );
        handleTabChange("roadmap");
      }
    } catch (err) {
      toast.error(
        toAppError(err, "Unable to apply reviewed analysis.").message
      );
    }
  }

  async function handleGenerateInitialRoadmap() {
    try {
      await generateRoadmap({ confirmRegenerate: true });
      toast.success("Personalized preparation roadmap generated.");
      handleTabChange("roadmap");
    } catch (err) {
      toast.error(toAppError(err, "Unable to generate roadmap.").message);
    }
  }

  async function handleRequestRegenerate() {
    try {
      const preview = await previewRegeneration();
      setRegenPreview(preview.diff);
    } catch (err) {
      toast.error(
        toAppError(err, "Unable to preview roadmap changes.").message
      );
    }
  }

  async function handleConfirmRegenerate() {
    try {
      await generateRoadmap({ confirmRegenerate: true });
      setRegenPreview(null);
      toast.success(
        "Roadmap regenerated while preserving completed progress and notes."
      );
      handleTabChange("roadmap");
    } catch (err) {
      toast.error(toAppError(err, "Unable to regenerate roadmap.").message);
    }
  }

  async function handleUpdateTopic(payload) {
    try {
      await updateTopicProgress(payload);
      if (payload.studentNotes !== undefined) {
        toast.success("Study notes saved.");
      } else if (payload.markRevised) {
        toast.success("Revision marked complete.");
      } else if (payload.isCompleted === true) {
        toast.success("Topic completed and synced across applications.");
      }
    } catch (err) {
      toast.error(toAppError(err, "Unable to update topic progress.").message);
    }
  }

  async function handleReorderRounds(orderedRoundIds) {
    try {
      await reorderRounds(orderedRoundIds);
      toast.success("Selection rounds reordered.");
    } catch (err) {
      toast.error(toAppError(err, "Unable to reorder rounds.").message);
    }
  }

  async function handleSyncProgress() {
    try {
      const res = await syncProgress();
      toast.success(
        `Learning progress synced (${res?.updatedTopicsCount ?? 0} topic(s) refreshed).`
      );
    } catch (err) {
      toast.error(toAppError(err, "Unable to sync learning progress.").message);
    }
  }

  if (isLoading) {
    return <DetailLoader />;
  }

  if (error) {
    return (
      <div className="pp-companies-page">
        <Card>
          <ErrorState
            title="Unable to load company application"
            message={error.message || "Could not load application workspace."}
            onRetry={() => refetch()}
            retryLabel="Retry Loading"
            isRetrying={isRetrying}
          />
        </Card>
      </div>
    );
  }

  if (!detail?.application) {
    return (
      <div className="pp-companies-page">
        <Card>
          <EmptyState
            icon={<Building2 size={26} />}
            title="Application not found"
            description="This company application does not exist or belongs to another account."
            action={
              <Link to={ROUTES.COMPANIES} className="pp-company-card__cta">
                Back to Company Applications
              </Link>
            }
          />
        </Card>
      </div>
    );
  }

  const { application, analytics } = detail;

  const tabItems = [
    {
      value: "overview",
      label: "Overview",
      content: (
        <ApplicationOverviewTab
          detail={detail}
          onStatusChange={handleStatusChange}
          isUpdatingStatus={isUpdatingStatus}
          onRunAnalysis={handleStartReviewableAnalysis}
          isAnalyzing={isRunningDraftAnalysis || isAnalyzing}
          onGenerateRoadmap={handleGenerateInitialRoadmap}
          isGeneratingRoadmap={isGeneratingRoadmap}
          onOpenRoadmapTab={() => handleTabChange("roadmap")}
        />
      ),
    },
    {
      value: "requirements",
      label: "Job Requirements",
      content: (
        <ApplicationRequirementsTab
          detail={detail}
          onRunAnalysis={handleStartReviewableAnalysis}
          isAnalyzing={isRunningDraftAnalysis || isAnalyzing}
        />
      ),
    },
    {
      value: "skills",
      label: `Skills Analysis (${detail.skills.length})`,
      content: (
        <ApplicationSkillsGapTab
          detail={detail}
          onSyncProgress={handleSyncProgress}
          isSyncing={isSyncing}
        />
      ),
    },
    {
      value: "rounds",
      label: `Selection Process (${detail.rounds.length})`,
      content: (
        <ApplicationRoundsTab
          detail={detail}
          onReorderRounds={handleReorderRounds}
          isReordering={isReorderingRounds}
          onEditApplication={() => setEditModalOpen(true)}
        />
      ),
    },
    {
      value: "roadmap",
      label: "Preparation Roadmap",
      content: (
        <ApplicationRoadmapTab
          detail={detail}
          onGenerateRoadmap={handleGenerateInitialRoadmap}
          onRequestRegenerate={handleRequestRegenerate}
          onUpdateTopic={handleUpdateTopic}
          onSyncProgress={handleSyncProgress}
          pendingTopicId={pendingTopicId}
          isGenerating={isGeneratingRoadmap || isPreviewingRegen}
          isSyncing={isSyncing}
        />
      ),
    },
    {
      value: "analytics",
      label: "Progress & Analytics",
      content: <ApplicationAnalyticsTab detail={detail} />,
    },
  ];

  return (
    <div className="pp-companies-page">
      <div className="pp-roadmap-nav-bar">
        <Link to={ROUTES.COMPANIES} className="pp-roadmap-nav-link">
          <ArrowLeft size={16} aria-hidden="true" />
          <span>Back to Company Applications</span>
        </Link>
        <Link to={ROUTES.DASHBOARD} className="pp-roadmap-nav-link">
          <span>Back to Dashboard</span>
        </Link>
      </div>

      <Card className="pp-roadmaps-hero" elevated>
        <div className="pp-roadmaps-hero__main">
          <div className="pp-roadmaps-hero__copy">
            <div className="pp-company-card__badges">
              <Badge variant={application.applicationStatusVariant || "neutral"}>
                {application.applicationStatusLabel}
              </Badge>
              {application.employmentTypeLabel ? (
                <Badge variant="neutral">
                  {application.employmentTypeLabel}
                </Badge>
              ) : null}
              <Badge
                variant={
                  application.analysisStatus === "analyzed"
                    ? "success"
                    : "neutral"
                }
              >
                {application.analysisStatus === "analyzed"
                  ? "JD Analyzed"
                  : "Pending Analysis"}
              </Badge>
            </div>
            <h1 className="pp-roadmaps-hero__title">
              {application.companyName} — {application.jobRole}
            </h1>
            <p className="pp-roadmaps-hero__subtitle">
              {analytics.skillCounts.covered} covered ·{" "}
              {analytics.skillCounts.partiallyMastered} partially mastered ·{" "}
              {analytics.skillCounts.needsRevision} needs revision ·{" "}
              {analytics.skillCounts.newSkills} new ·{" "}
              {analytics.skillCounts.unknown} unknown
            </p>
          </div>

          <div className="pp-companies-hero-actions">
            <Button
              size="sm"
              variant="outline"
              onClick={() => setEditModalOpen(true)}
            >
              <Edit3 size={14} aria-hidden="true" />
              <span>Edit Application</span>
            </Button>
            <Button
              size="sm"
              variant="primary"
              loading={isRunningDraftAnalysis || isAnalyzing}
              disabled={isRunningDraftAnalysis || isAnalyzing}
              onClick={handleStartReviewableAnalysis}
            >
              {detail.roadmap ? (
                <RefreshCw size={14} aria-hidden="true" />
              ) : (
                <Sparkles size={14} aria-hidden="true" />
              )}
              <span>
                {detail.roadmap ? "Re-analyze & Review" : "Analyze & Generate"}
              </span>
            </Button>
          </div>
        </div>
      </Card>

      <Card>
        <Tabs
          items={tabItems}
          value={activeTab}
          onChange={handleTabChange}
          label="Company application sections"
        />
      </Card>

      <ApplicationFormModal
        open={editModalOpen}
        onClose={() => setEditModalOpen(false)}
        initialData={detail}
        onSave={handleSaveEdit}
        onSaveAndAnalyze={handleSaveEditAndAnalyze}
        isSaving={isUpdating}
        isAnalyzing={isRunningDraftAnalysis || isAnalyzing}
      />

      <AnalysisReviewModal
        open={Boolean(reviewAnalysis)}
        onClose={() => setReviewAnalysis(null)}
        analysis={reviewAnalysis}
        rounds={detail.rounds}
        onConfirm={handleConfirmAnalysisReview}
        isSaving={isAnalyzing || isGeneratingRoadmap || isPreviewingRegen}
      />

      <RoadmapRegenerateModal
        open={Boolean(regenPreview)}
        onClose={() => setRegenPreview(null)}
        diff={regenPreview}
        onConfirm={handleConfirmRegenerate}
        isRegenerating={isGeneratingRoadmap}
      />
    </div>
  );
}

export default CompanyApplicationDetail;

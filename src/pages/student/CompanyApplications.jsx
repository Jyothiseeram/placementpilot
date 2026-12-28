import { useMemo, useState } from "react";
import {
  Building2,
  CalendarClock,
  CheckCircle2,
  Compass,
  Plus,
  RefreshCw,
  Search,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import ApplicationFormModal from "../../components/companies/ApplicationFormModal.jsx";
import CompanyApplicationCard from "../../components/companies/CompanyApplicationCard.jsx";
import RoadmapRegenerateModal from "../../components/companies/RoadmapRegenerateModal.jsx";
import Button from "../../components/ui/Button.jsx";
import Card from "../../components/ui/Card.jsx";
import ConfirmDialog from "../../components/ui/ConfirmDialog.jsx";
import EmptyState from "../../components/ui/EmptyState.jsx";
import ErrorState from "../../components/ui/ErrorState.jsx";
import Input from "../../components/ui/Input.jsx";
import Select from "../../components/ui/Select.jsx";
import Skeleton from "../../components/ui/Skeleton.jsx";
import { toast } from "../../components/ui/toast.js";
import { useCompanyApplications } from "../../hooks/useCompanyApplications.js";
import { useDebounce } from "../../hooks/useDebounce.js";
import { usePageTitle } from "../../hooks/usePageTitle.js";
import {
  computePreparationStatus,
  fetchCompanyApplicationDetail,
  previewRoadmapRegeneration,
} from "../../services/companyApplicationsService.js";
import { useAuth } from "../../hooks/useAuth.js";
import {
  APPLICATION_STATUSES,
  PREPARATION_STATUSES,
} from "../../shared/constants/companyApplications.js";
import { toAppError } from "../../shared/errors.js";
import "./CompanyApplications.css";

function ApplicationsLoader() {
  return (
    <div
      className="pp-companies-page"
      role="status"
      aria-live="polite"
      aria-label="Loading company applications"
    >
      <div className="pp-ca-header-skeleton">
        <Skeleton width="min(240px, 60%)" height="1.8rem" />
        <Skeleton width="min(460px, 95%)" height="1rem" />
      </div>
      <div className="pp-companies-overview-grid">
        {[1, 2, 3, 4].map((slot) => (
          <Card key={slot} className="pp-ca-stat-card">
            <Skeleton width="60%" height="0.85rem" />
            <Skeleton width="40%" height="1.6rem" />
            <Skeleton width="75%" height="0.8rem" />
          </Card>
        ))}
      </div>
      <div className="pp-companies-grid">
        {[1, 2, 3, 4].map((slot) => (
          <Card key={slot}>
            <div style={{ display: "grid", gap: "12px" }}>
              <Skeleton width="55%" height="1.2rem" />
              <Skeleton width="75%" height="1rem" />
              <Skeleton width="100%" height="2rem" />
              <Skeleton width="100%" height="2rem" />
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}

/**
 * Company Applications Dashboard (/app/companies).
 */
function CompanyApplications() {
  usePageTitle(
    "Company Applications",
    "Track company applications, analyze job descriptions, identify skill gaps, and build personalized preparation roadmaps."
  );

  const navigate = useNavigate();
  const { user } = useAuth();
  const {
    overview,
    applications,
    isLoading,
    isRetrying,
    error,
    refetch,
    createApplication,
    isCreating,
    updateApplication,
    isUpdating,
    deleteApplication,
    isDeleting,
    analyzeApplication,
    isAnalyzing,
    generateRoadmap,
    isGeneratingRoadmap,
    syncProgress,
    isSyncing,
  } = useCompanyApplications();

  const [searchInput, setSearchInput] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [progressFilter, setProgressFilter] = useState("all");
  const [sortBy, setSortBy] = useState("updated_desc");

  const [formOpen, setFormOpen] = useState(false);
  const [editingDetail, setEditingDetail] = useState(null);
  const [loadingEditId, setLoadingEditId] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [regenState, setRegenState] = useState(null);

  const debouncedSearch = useDebounce(searchInput, 150);

  const filteredApplications = useMemo(() => {
    const query = debouncedSearch.trim().toLowerCase();

    const list = applications.filter((app) => {
      if (statusFilter !== "all" && app.applicationStatus !== statusFilter) {
        return false;
      }

      if (progressFilter !== "all") {
        const prepId =
          app.preparationStatus ||
          computePreparationStatus({
            preparationCoverage: app.preparationCoverage ?? 0,
            totalTopicsCount: app.totalTopicsCount ?? 0,
            completedTopicsCount: app.completedTopicsCount ?? 0,
            roadmapCompletionPercentage: app.roadmapCompletionPercentage ?? 0,
          }).id;
        if (prepId !== progressFilter) {
          return false;
        }
      }

      if (query) {
        const matchesCompany = app.companyName.toLowerCase().includes(query);
        const matchesRole = app.jobRole.toLowerCase().includes(query);
        const matchesLoc = (app.jobLocation || "").toLowerCase().includes(query);
        if (!matchesCompany && !matchesRole && !matchesLoc) {
          return false;
        }
      }

      return true;
    });

    list.sort((a, b) => {
      if (sortBy === "company_asc") {
        return a.companyName.localeCompare(b.companyName);
      }
      if (sortBy === "progress_desc") {
        return b.preparationCoverage - a.preparationCoverage;
      }
      if (sortBy === "progress_asc") {
        return a.preparationCoverage - b.preparationCoverage;
      }
      if (sortBy === "created_desc") {
        return (
          new Date(b.createdAt || b.applicationDate || 0).getTime() -
          new Date(a.createdAt || a.applicationDate || 0).getTime()
        );
      }
      return (
        new Date(b.updatedAt || b.createdAt || 0).getTime() -
        new Date(a.updatedAt || a.createdAt || 0).getTime()
      );
    });

    return list;
  }, [applications, debouncedSearch, statusFilter, progressFilter, sortBy]);

  async function handleOpenEdit(app) {
    setLoadingEditId(app.id);
    try {
      const fullDetail = await fetchCompanyApplicationDetail(user?.id, app.id);
      setEditingDetail(fullDetail || app);
      setFormOpen(true);
    } catch (err) {
      toast.error(toAppError(err, "Unable to load application details.").message);
    } finally {
      setLoadingEditId(null);
    }
  }

  async function handleSaveForm(payload) {
    try {
      if (editingDetail?.application?.id || editingDetail?.id) {
        const targetId = editingDetail.application?.id || editingDetail.id;
        await updateApplication({ applicationId: targetId, values: payload });
        toast.success("Company application updated.");
      } else {
        await createApplication(payload);
        toast.success("Company application saved.");
      }
      setFormOpen(false);
      setEditingDetail(null);
    } catch (err) {
      toast.error(toAppError(err, "Unable to save company application.").message);
      if (err?.code === "DUPLICATE_APPLICATION") {
        throw err;
      }
    }
  }

  async function handleSaveAndAnalyze(payload) {
    try {
      let targetId;
      const hadRoadmap = Boolean(editingDetail?.roadmap);
      if (editingDetail?.application?.id || editingDetail?.id) {
        targetId = editingDetail.application?.id || editingDetail.id;
        await updateApplication({ applicationId: targetId, values: payload });
      } else {
        const created = await createApplication(payload);
        targetId = created.id;
      }

      const analysisRes = await analyzeApplication({ applicationId: targetId });

      if (hadRoadmap) {
        const preview = await previewRoadmapRegeneration(user?.id, targetId);
        setFormOpen(false);
        setEditingDetail(null);
        setRegenState({ applicationId: targetId, diff: preview.diff });
        toast.success(
          analysisRes?.analysis?.fallbackUsed
            ? "Deterministic fallback analysis saved. Confirm roadmap regeneration to apply changes."
            : "Job analysis updated with AI. Confirm roadmap regeneration to apply changes."
        );
        return;
      }

      await generateRoadmap({ applicationId: targetId, confirmRegenerate: true });
      toast.success(
        analysisRes?.analysis?.fallbackUsed
          ? "Analysis saved using deterministic fallback and personalized roadmap generated."
          : "AI job analysis complete and personalized roadmap generated."
      );
      setFormOpen(false);
      setEditingDetail(null);
      navigate(`/app/companies/${targetId}?tab=roadmap`);
    } catch (err) {
      toast.error(
        toAppError(err, "Unable to analyze application right now.").message
      );
      if (err?.code === "DUPLICATE_APPLICATION") {
        throw err;
      }
    }
  }

  async function handleConfirmRegenerate() {
    if (!regenState?.applicationId) return;
    try {
      await generateRoadmap({
        applicationId: regenState.applicationId,
        confirmRegenerate: true,
      });
      const targetId = regenState.applicationId;
      setRegenState(null);
      toast.success(
        "Roadmap regenerated while preserving completed progress and notes."
      );
      navigate(`/app/companies/${targetId}?tab=roadmap`);
    } catch (err) {
      toast.error(
        toAppError(err, "Unable to regenerate roadmap right now.").message
      );
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    try {
      await deleteApplication(deleteTarget.id);
      toast.success(`Deleted ${deleteTarget.companyName} application.`);
      setDeleteTarget(null);
    } catch (err) {
      toast.error(toAppError(err, "Unable to delete application.").message);
    }
  }

  async function handleRegenerateAnalysis(app) {
    try {
      const res = await analyzeApplication({ applicationId: app.id });
      toast.success(
        res?.analysis?.fallbackUsed
          ? `Updated ${app.companyName} analysis using deterministic fallback.`
          : `Updated AI skill gap analysis for ${app.companyName}.`
      );
      navigate(`/app/companies/${app.id}?tab=skills`);
    } catch (err) {
      toast.error(
        toAppError(err, "Unable to regenerate job analysis.").message
      );
    }
  }

  async function handleSyncAll() {
    try {
      const res = await syncProgress();
      toast.success(
        `Synced progress across applications (${res?.updatedTopicsCount ?? 0} topic(s) updated).`
      );
    } catch (err) {
      toast.error(toAppError(err, "Unable to sync learning progress.").message);
    }
  }

  if (isLoading) {
    return <ApplicationsLoader />;
  }

  if (error) {
    return (
      <div className="pp-companies-page">
        <Card>
          <ErrorState
            title="Unable to load company applications"
            message={
              error.message ||
              "We could not retrieve your company applications right now."
            }
            onRetry={() => refetch()}
            retryLabel="Retry Loading Applications"
            isRetrying={isRetrying}
          />
        </Card>
      </div>
    );
  }

  const hasFilters =
    Boolean(searchInput.trim()) ||
    statusFilter !== "all" ||
    progressFilter !== "all";

  const coverageDenominator =
    overview.coverageEligibleCount ?? overview.totalApplications ?? 0;

  return (
    <div className="pp-companies-page">
      <header className="pp-ca-header">
        <div className="pp-ca-header__copy">
          <h1 className="pp-ca-header__title">Company Applications</h1>
          <p className="pp-ca-header__subtitle">
            Track your target companies, understand their hiring requirements, and
            prepare strategically for each opportunity.
          </p>
        </div>

        <div className="pp-companies-hero-actions">
          <Button
            variant="outline"
            size="sm"
            loading={isSyncing}
            disabled={isSyncing}
            onClick={handleSyncAll}
          >
            <RefreshCw size={14} aria-hidden="true" />
            <span>Sync Progress</span>
          </Button>
          <Button
            variant="primary"
            onClick={() => {
              setEditingDetail(null);
              setFormOpen(true);
            }}
          >
            <Plus size={16} aria-hidden="true" />
            <span>Add Application</span>
          </Button>
        </div>
      </header>

      <section
        className="pp-companies-overview-grid"
        aria-label="Application summary metrics"
      >
        <Card className="pp-ca-stat-card">
          <div className="pp-ca-stat-card__top">
            <span className="pp-ca-stat-card__label">Total Applications</span>
            <span className="pp-ca-stat-card__icon" aria-hidden="true">
              <Building2 size={16} />
            </span>
          </div>
          <span className="pp-ca-stat-card__value">
            {overview.totalApplications}
          </span>
          <span className="pp-ca-stat-card__hint">
            Target roles tracked in workspace
          </span>
        </Card>

        <Card className="pp-ca-stat-card">
          <div className="pp-ca-stat-card__top">
            <span className="pp-ca-stat-card__label">Currently Preparing</span>
            <span className="pp-ca-stat-card__icon" aria-hidden="true">
              <Compass size={16} />
            </span>
          </div>
          <span className="pp-ca-stat-card__value">
            {overview.preparingCount}
          </span>
          <span className="pp-ca-stat-card__hint">
            Active non-terminal applications
          </span>
        </Card>

        <Card className="pp-ca-stat-card">
          <div className="pp-ca-stat-card__top">
            <span className="pp-ca-stat-card__label">Upcoming Rounds</span>
            <span className="pp-ca-stat-card__icon" aria-hidden="true">
              <CalendarClock size={16} />
            </span>
          </div>
          <span className="pp-ca-stat-card__value">
            {overview.upcomingRoundsCount}
          </span>
          <span className="pp-ca-stat-card__hint">
            Assessments or scheduled interviews
          </span>
        </Card>

        <Card className="pp-ca-stat-card">
          <div className="pp-ca-stat-card__top">
            <span className="pp-ca-stat-card__label">
              Average Preparation Coverage
            </span>
            <span className="pp-ca-stat-card__icon" aria-hidden="true">
              <CheckCircle2 size={16} />
            </span>
          </div>
          <span className="pp-ca-stat-card__value">
            {overview.averagePreparationCoverage}%
          </span>
          <span className="pp-ca-stat-card__hint">
            Across {coverageDenominator} eligible{" "}
            {coverageDenominator === 1 ? "application" : "applications"}
          </span>
        </Card>
      </section>

      {applications.length === 0 ? (
        <Card className="pp-ca-empty-card">
          <EmptyState
            icon={<Building2 size={28} />}
            title="Your placement journey starts here."
            description="Add a target company to discover its requirements and build your preparation roadmap."
            action={
              <Button
                variant="primary"
                onClick={() => {
                  setEditingDetail(null);
                  setFormOpen(true);
                }}
              >
                <Plus size={16} aria-hidden="true" />
                <span>Add Your First Application</span>
              </Button>
            }
          />
        </Card>
      ) : (
        <>
          <Card className="pp-companies-controls">
            <div className="pp-companies-controls__grid">
              <Input
                id="company-search"
                label="Search company, role, or location"
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search company, role, or location..."
              />
              <Select
                id="company-status-filter"
                label="Application status"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                options={[
                  { value: "all", label: "All Statuses" },
                  ...APPLICATION_STATUSES.map((s) => ({
                    value: s.id,
                    label: s.label,
                  })),
                ]}
              />
              <Select
                id="company-progress-filter"
                label="Preparation progress"
                value={progressFilter}
                onChange={(e) => setProgressFilter(e.target.value)}
                options={[
                  { value: "all", label: "All Progress" },
                  ...PREPARATION_STATUSES.map((s) => ({
                    value: s.id,
                    label: s.label,
                  })),
                ]}
              />
              <Select
                id="company-sort"
                label="Sort by"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                options={[
                  { value: "updated_desc", label: "Recently Updated" },
                  { value: "created_desc", label: "Recently Added" },
                  { value: "company_asc", label: "Company Name" },
                  { value: "progress_desc", label: "Highest Preparation Coverage" },
                  { value: "progress_asc", label: "Lowest Preparation Coverage" },
                ]}
              />
            </div>

            <div className="pp-companies-controls__footer">
              <span className="pp-companies-controls__count">
                Showing {filteredApplications.length} of {applications.length}{" "}
                {applications.length === 1 ? "application" : "applications"}
              </span>
              {hasFilters ? (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setSearchInput("");
                    setStatusFilter("all");
                    setProgressFilter("all");
                  }}
                >
                  Reset Filters
                </Button>
              ) : null}
            </div>
          </Card>

          {filteredApplications.length === 0 ? (
            <Card>
              <EmptyState
                icon={<Search size={24} />}
                title={
                  searchInput.trim() && statusFilter === "all" && progressFilter === "all"
                    ? "No matching companies found"
                    : "No applications match your filters"
                }
                description={
                  searchInput.trim()
                    ? `No applications matched "${searchInput.trim()}". Try another search term or clear active filters.`
                    : "Try switching application status or preparation progress filters."
                }
                action={
                  <Button
                    variant="outline"
                    onClick={() => {
                      setSearchInput("");
                      setStatusFilter("all");
                      setProgressFilter("all");
                    }}
                  >
                    Reset Filters
                  </Button>
                }
              />
            </Card>
          ) : (
            <div className="pp-companies-grid">
              {filteredApplications.map((app) => (
                <CompanyApplicationCard
                  key={app.id}
                  application={app}
                  isBusy={
                    loadingEditId === app.id ||
                    isAnalyzing ||
                    isGeneratingRoadmap
                  }
                  onEdit={handleOpenEdit}
                  onDelete={(target) => setDeleteTarget(target)}
                  onRegenerateAnalysis={handleRegenerateAnalysis}
                />
              ))}
            </div>
          )}
        </>
      )}

      <ApplicationFormModal
        open={formOpen}
        onClose={() => {
          setFormOpen(false);
          setEditingDetail(null);
        }}
        initialData={editingDetail}
        existingApplications={applications}
        onEditExisting={(existing) => {
          handleOpenEdit(existing);
        }}
        onSave={handleSaveForm}
        onSaveAndAnalyze={handleSaveAndAnalyze}
        isSaving={isCreating || isUpdating}
        isAnalyzing={isAnalyzing || isGeneratingRoadmap}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title="Delete Company Application"
        message={
          deleteTarget
            ? `Are you sure you want to delete your ${deleteTarget.companyName} (${deleteTarget.jobRole}) application, skill gap analysis, and personalized roadmap? This action cannot be undone.`
            : ""
        }
        confirmLabel="Delete Application"
        variant="danger"
        loading={isDeleting}
      />

      <RoadmapRegenerateModal
        open={Boolean(regenState)}
        onClose={() => setRegenState(null)}
        diff={regenState?.diff || null}
        onConfirm={handleConfirmRegenerate}
        isRegenerating={isGeneratingRoadmap}
      />
    </div>
  );
}

export default CompanyApplications;

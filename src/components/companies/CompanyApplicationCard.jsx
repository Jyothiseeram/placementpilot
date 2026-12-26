import { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  Calendar,
  Edit3,
  MapPin,
  MoreHorizontal,
  RefreshCw,
  Sparkles,
  Trash2,
} from "lucide-react";
import { Link } from "react-router-dom";
import Badge from "../ui/Badge.jsx";
import Button from "../ui/Button.jsx";
import Card from "../ui/Card.jsx";
import ProgressBar from "../ui/ProgressBar.jsx";
import { formatDate } from "../../shared/utils/format.js";
import { isValidHttpUrl } from "../../shared/utils/validators.js";
import { computePreparationStatus } from "../../services/companyApplicationsService.js";

function getCompanyInitials(companyName = "") {
  const words = String(companyName)
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return "CO";
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[1][0]}`.toUpperCase();
}

/**
 * Redesigned SaaS card for a target company application.
 * Separates Application Status cleanly from independent Preparation Status.
 */
function CompanyApplicationCard({
  application,
  onEdit,
  onDelete,
  onRegenerateAnalysis,
  isBusy = false,
}) {
  const [logoError, setLogoError] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    if (!menuOpen) return undefined;
    function handleOutsideClick(e) {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    }
    function handleEscape(e) {
      if (e.key === "Escape") {
        setMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [menuOpen]);

  const safeLogo =
    !logoError && isValidHttpUrl(application.companyLogoUrl)
      ? application.companyLogoUrl
      : null;

  const prepStatusMeta = application.preparationStatusLabel
    ? {
        id: application.preparationStatus,
        label: application.preparationStatusLabel,
        variant: application.preparationStatusVariant || "neutral",
      }
    : computePreparationStatus({
        preparationCoverage: application.preparationCoverage ?? 0,
        totalTopicsCount: application.totalTopicsCount ?? 0,
        completedTopicsCount: application.completedTopicsCount ?? 0,
        roadmapCompletionPercentage:
          application.roadmapCompletionPercentage ?? 0,
      });

  const extractionFailed = application.analysisStatus === "failed";
  const extractionPending =
    application.analysisStatus === "not_analyzed" &&
    (application.requiredSkillsCount ?? 0) === 0;
  const dateAdded = application.createdAt || application.applicationDate;

  return (
    <Card className="pp-company-card">
      <div className="pp-company-card__top">
        <div className="pp-company-card__header">
          <div className="pp-company-card__identity">
            {safeLogo ? (
              <img
                src={safeLogo}
                alt={`${application.companyName} logo`}
                className="pp-company-card__logo"
                onError={() => setLogoError(true)}
              />
            ) : (
              <div
                className="pp-company-card__initials"
                aria-hidden="true"
              >
                {getCompanyInitials(application.companyName)}
              </div>
            )}

            <div className="pp-company-card__titles">
              <div className="pp-company-card__title-row">
                <h2 className="pp-company-card__company">
                  {application.companyName}
                </h2>
                <Badge
                  variant={application.applicationStatusVariant || "neutral"}
                >
                  {application.applicationStatusLabel}
                </Badge>
              </div>
              <p className="pp-company-card__role">{application.jobRole}</p>

              <div className="pp-company-card__meta-row">
                {application.employmentTypeLabel ? (
                  <span className="pp-company-card__meta-tag">
                    {application.employmentTypeLabel}
                  </span>
                ) : null}
                {application.jobLocation ? (
                  <span className="pp-company-card__meta-item">
                    <MapPin size={12} aria-hidden="true" />
                    <span>{application.jobLocation}</span>
                  </span>
                ) : null}
                {dateAdded ? (
                  <span className="pp-company-card__meta-item">
                    <Calendar size={12} aria-hidden="true" />
                    <span>Added {formatDate(dateAdded)}</span>
                  </span>
                ) : null}
              </div>
            </div>
          </div>

          <div className="pp-company-card__menu-wrap" ref={menuRef}>
            <button
              type="button"
              className="pp-company-card__menu-trigger"
              aria-label={`More actions for ${application.companyName}`}
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              disabled={isBusy}
              onClick={() => setMenuOpen((prev) => !prev)}
            >
              <MoreHorizontal size={16} aria-hidden="true" />
            </button>
            {menuOpen ? (
              <div
                className="pp-company-card__menu"
                role="menu"
                aria-label={`${application.companyName} actions`}
              >
                <button
                  type="button"
                  role="menuitem"
                  className="pp-company-card__menu-item"
                  onClick={() => {
                    setMenuOpen(false);
                    onEdit?.(application);
                  }}
                >
                  <Edit3 size={14} aria-hidden="true" />
                  <span>Edit</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  className="pp-company-card__menu-item"
                  onClick={() => {
                    setMenuOpen(false);
                    onRegenerateAnalysis?.(application);
                  }}
                >
                  <RefreshCw size={14} aria-hidden="true" />
                  <span>
                    {extractionFailed
                      ? "Retry Skill Extraction"
                      : "Analyze Skills"}
                  </span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  className="pp-company-card__menu-item pp-company-card__menu-item--danger"
                  onClick={() => {
                    setMenuOpen(false);
                    onDelete?.(application);
                  }}
                >
                  <Trash2 size={14} aria-hidden="true" />
                  <span>Delete</span>
                </button>
              </div>
            ) : null}
          </div>
        </div>

        <div className="pp-company-card__stats-strip">
          <div className="pp-company-card__mini-stat">
            <span className="pp-company-card__mini-val">
              {application.requiredSkillsCount}
            </span>
            <span className="pp-company-card__mini-label">Required Skills</span>
          </div>
          <div className="pp-company-card__mini-stat">
            <span className="pp-company-card__mini-val">
              {application.skillGapsCount}
            </span>
            <span className="pp-company-card__mini-label">Skill Gaps</span>
          </div>
          <div className="pp-company-card__mini-stat">
            <span className="pp-company-card__mini-val">
              {application.roundsCount}
            </span>
            <span className="pp-company-card__mini-label">Hiring Rounds</span>
          </div>
        </div>
      </div>

      <div className="pp-company-card__progress-wrap">
        <div className="pp-company-card__prep-block">
          <div className="pp-company-card__prep-top">
            <span className="pp-company-card__prep-heading">
              Preparation Progress
            </span>
            <Badge variant={prepStatusMeta.variant}>{prepStatusMeta.label}</Badge>
          </div>
          <ProgressBar
            value={application.preparationCoverage}
            max={100}
            label="Preparation Coverage"
          />
          <div className="pp-company-card__roadmap-meta">
            <span>
              {application.hasRoadmap
                ? `${application.completedTopicsCount} / ${application.totalTopicsCount} topics completed`
                : "0 / 0 topics"}
            </span>
            <span
              className={`pp-company-card__roadmap-pill ${
                application.hasRoadmap
                  ? "pp-company-card__roadmap-pill--active"
                  : ""
              }`.trim()}
            >
              {application.hasRoadmap
                ? application.isRoadmapCompleted
                  ? "Roadmap Completed"
                  : "Roadmap Ready"
                : "Roadmap Not Generated"}
            </span>
          </div>
        </div>

        {extractionFailed ? (
          <div className="pp-company-card__state pp-company-card__state--error">
            <div className="pp-company-card__state-copy">
              <AlertCircle size={14} aria-hidden="true" />
              <span>Skill extraction failed. Retry or edit details.</span>
            </div>
            <div className="pp-company-card__state-actions">
              <Button
                size="sm"
                variant="outline"
                disabled={isBusy}
                onClick={() => onRegenerateAnalysis?.(application)}
              >
                Retry
              </Button>
              <Button
                size="sm"
                variant="ghost"
                disabled={isBusy}
                onClick={() => onEdit?.(application)}
              >
                Edit
              </Button>
            </div>
          </div>
        ) : extractionPending ? (
          <div className="pp-company-card__state">
            <span>
              Skills extraction pending — run analysis or edit to add required skills.
            </span>
          </div>
        ) : application.nextRecommendedActivity ? (
          <div className="pp-company-card__next">
            <span className="pp-company-card__next-label">Next topic:</span>{" "}
            <strong>{application.nextRecommendedActivity.title}</strong>
          </div>
        ) : null}

        <div className="pp-company-card__actions">
          <Link
            to={`/app/companies/${application.id}`}
            className="pp-company-card__cta"
          >
            <span>View Application</span>
            <ArrowRight size={14} aria-hidden="true" />
          </Link>
          <Link
            to={`/app/companies/${application.id}?tab=roadmap`}
            className="pp-company-card__secondary-link"
          >
            <Sparkles size={14} aria-hidden="true" />
            <span>View Roadmap</span>
          </Link>
        </div>
      </div>
    </Card>
  );
}

export default CompanyApplicationCard;

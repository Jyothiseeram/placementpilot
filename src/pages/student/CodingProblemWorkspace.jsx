import { useState } from "react";
import { AlertTriangle, ArrowLeft, Code2, History } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { ROUTES } from "../../app/routes.js";
import CodeEditor from "../../components/coding/CodeEditor.jsx";
import DsaProblemTrackerWorkspace from "../../components/coding/DsaProblemTrackerWorkspace.jsx";
import Badge from "../../components/ui/Badge.jsx";
import Card from "../../components/ui/Card.jsx";
import EmptyState from "../../components/ui/EmptyState.jsx";
import ErrorState from "../../components/ui/ErrorState.jsx";
import Skeleton from "../../components/ui/Skeleton.jsx";
import { toast } from "../../components/ui/toast.js";
import { useCodingProblemWorkspace } from "../../hooks/useCodingPractice.js";
import { usePageTitle } from "../../hooks/usePageTitle.js";
import {
  CODING_LANGUAGES,
  EXECUTION_UNAVAILABLE_MESSAGE,
} from "../../services/codingService.js";
import { toAppError } from "../../shared/errors.js";
import { formatDate } from "../../shared/utils/format.js";
import "./CodingPractice.css";

const DIFFICULTY_VARIANTS = {
  easy: "success",
  medium: "warning",
  hard: "danger",
};

function getHistoryBadgeVariant(status) {
  if (status === "solved") return "success";
  if (status === "reviewed") return "info";
  return "neutral";
}

function WorkspaceLoader() {
  return (
    <div
      className="pp-coding-page"
      role="status"
      aria-live="polite"
      aria-label="Loading coding workspace"
    >
      <div className="pp-coding-workspace-grid">
        <Card>
          <div style={{ display: "grid", gap: "12px" }}>
            <Skeleton width="60%" height="1.5rem" />
            <Skeleton width="100%" height="4rem" />
            <Skeleton width="80%" height="3rem" />
          </div>
        </Card>
        <Card>
          <div style={{ display: "grid", gap: "12px" }}>
            <Skeleton width="45%" height="2rem" />
            <Skeleton width="100%" height="14rem" />
          </div>
        </Card>
      </div>
    </div>
  );
}

/**
 * Coding Problem Workspace (/app/practice/coding/:slug) with schema-backed problem details,
 * zero-dependency editor, honest execution-unavailable notice, and attempt history.
 */
function CodingProblemWorkspace() {
  const { slug } = useParams();
  const {
    workspace,
    isLoading,
    error,
    refetch,
    saveDraft,
    isSavingDraft,
    requestExecution,
    isExecuting,
    saveTrackerProgress,
    isSavingTracker,
    toggleBookmark,
    isTogglingBookmark,
  } = useCodingProblemWorkspace(slug);

  const [selectedLanguageDraft, setSelectedLanguageDraft] = useState(null);
  const [codeDraft, setCodeDraft] = useState(null);
  const [executionNotice, setExecutionNotice] = useState("");
  const [draftNotice, setDraftNotice] = useState("");
  const [draftError, setDraftError] = useState("");

  usePageTitle(
    workspace?.problem ? workspace.problem.title : "Coding Workspace",
    "Read problem constraints and examples, edit source code, and save draft attempts."
  );

  if (isLoading) {
    return <WorkspaceLoader />;
  }

  if (error) {
    return (
      <div className="pp-coding-page">
        <Card>
          <ErrorState
            title="Unable to load coding problem"
            message={
              error.message ||
              "We could not retrieve this coding problem right now."
            }
            onRetry={() => refetch()}
            retryLabel="Retry Loading Problem"
          />
        </Card>
      </div>
    );
  }

  if (!workspace?.problem) {
    return (
      <div className="pp-coding-page">
        <Card>
          <EmptyState
            icon={<Code2 size={26} />}
            title="Coding problem not found"
            description="This coding problem either does not exist or has not been published yet."
            action={
              <Link to={ROUTES.CODING_LIST} className="pp-coding-cta">
                Browse Coding Problems
              </Link>
            }
          />
        </Card>
      </div>
    );
  }

  const { problem, isSolved, submissionHistory, latestDraft } = workspace;

  if (problem.isExternalTracker) {
    return (
      <DsaProblemTrackerWorkspace
        key={problem.id}
        workspace={workspace}
        onSaveProgress={saveTrackerProgress}
        onToggleBookmark={toggleBookmark}
        isSavingTracker={isSavingTracker}
        isTogglingBookmark={isTogglingBookmark}
      />
    );
  }

  const activeLanguage =
    selectedLanguageDraft ?? latestDraft?.language ?? CODING_LANGUAGES[0].id;
  const activeCode =
    codeDraft !== null
      ? codeDraft
      : latestDraft && latestDraft.language === activeLanguage
        ? latestDraft.code
        : problem.starterCode[activeLanguage] || "";

  function handleLanguageChange(nextLanguage) {
    setSelectedLanguageDraft(nextLanguage);
    setCodeDraft(problem.starterCode[nextLanguage] || "");
    setDraftError("");
    setDraftNotice("");
  }

  function handleResetCode() {
    setCodeDraft(problem.starterCode[activeLanguage] || "");
    setDraftError("");
    setDraftNotice("");
  }

  async function handleSaveDraft() {
    setDraftError("");
    setDraftNotice("");
    try {
      await saveDraft({
        questionId: problem.id,
        language: activeLanguage,
        code: activeCode,
      });
      setDraftNotice("Draft attempt saved to your practice history.");
      toast.success("Draft attempt saved.");
    } catch (err) {
      const appError = toAppError(err, "Unable to save draft attempt.");
      setDraftError(appError.message);
      toast.error(appError.message);
    }
  }

  async function handleExecuteAttempt() {
    setExecutionNotice("");
    try {
      await requestExecution();
    } catch (err) {
      const appError = toAppError(err, EXECUTION_UNAVAILABLE_MESSAGE);
      setExecutionNotice(appError.message);
      toast.error(appError.message);
    }
  }

  return (
    <div className="pp-coding-page">
      <div className="pp-coding-nav-bar">
        <Link to={ROUTES.CODING_LIST} className="pp-coding-nav-link">
          <ArrowLeft size={16} aria-hidden="true" />
          <span>Back to Coding Problems</span>
        </Link>
        <Link to={ROUTES.DASHBOARD} className="pp-coding-nav-link">
          <span>Back to Dashboard</span>
        </Link>
      </div>

      <div className="pp-coding-workspace-grid">
        <div className="pp-coding-pane">
          <Card>
            <div className="pp-coding-pane">
              <div className="pp-coding-problem-row__badges">
                <Badge
                  variant={DIFFICULTY_VARIANTS[problem.difficulty] || "neutral"}
                >
                  {problem.difficultyLabel}
                </Badge>
                <Badge variant={isSolved ? "success" : "neutral"}>
                  {isSolved ? "Solved" : "Unsolved"}
                </Badge>
                {problem.topicTags.map((tag) => (
                  <Badge key={tag} variant="primary">
                    {tag}
                  </Badge>
                ))}
              </div>

              <h1 className="pp-coding-hero__title">{problem.title}</h1>

              <div className="pp-coding-section">
                <h2 className="pp-coding-section__heading">Problem Statement</h2>
                <p className="pp-coding-section__body">{problem.prompt}</p>
              </div>

              {problem.inputFormat ? (
                <div className="pp-coding-section">
                  <h2 className="pp-coding-section__heading">Input Format</h2>
                  <p className="pp-coding-section__body">
                    {problem.inputFormat}
                  </p>
                </div>
              ) : null}

              {problem.outputFormat ? (
                <div className="pp-coding-section">
                  <h2 className="pp-coding-section__heading">Output Format</h2>
                  <p className="pp-coding-section__body">
                    {problem.outputFormat}
                  </p>
                </div>
              ) : null}

              {problem.constraints.length > 0 ? (
                <div className="pp-coding-section">
                  <h2 className="pp-coding-section__heading">Constraints</h2>
                  <ul className="pp-coding-constraints">
                    {problem.constraints.map((item) => (
                      <li key={item}>
                        <code>{item}</code>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              {problem.examples.length > 0 ? (
                <div className="pp-coding-section">
                  <h2 className="pp-coding-section__heading">
                    Sample Examples
                  </h2>
                  {problem.examples.map((ex, index) => (
                    <div key={index} className="pp-coding-example">
                      <span className="pp-coding-example__label">
                        Example {index + 1} Input
                      </span>
                      <pre>{ex.input}</pre>
                      <span className="pp-coding-example__label">
                        Expected Output
                      </span>
                      <pre>{ex.output}</pre>
                      {ex.explanation ? (
                        <p className="pp-coding-section__body">
                          {ex.explanation}
                        </p>
                      ) : null}
                    </div>
                  ))}
                </div>
              ) : null}
            </div>
          </Card>
        </div>

        <div className="pp-coding-pane">
          <Card>
            <div className="pp-coding-pane">
              <div className="pp-coding-notice pp-coding-notice--info">
                <strong>Draft Mode:</strong> You can edit solutions and save
                draft attempts to your practice log. Automated live code
                execution is coming soon.
              </div>

              <CodeEditor
                language={activeLanguage}
                code={activeCode}
                onLanguageChange={handleLanguageChange}
                onCodeChange={(next) => {
                  setCodeDraft(next);
                  if (draftError) setDraftError("");
                  if (draftNotice) setDraftNotice("");
                }}
                onReset={handleResetCode}
                onSaveDraft={handleSaveDraft}
                onExecuteAttempt={handleExecuteAttempt}
                executionEnabled={Boolean(workspace?.executionProvider?.isConfigured)}
                isSavingDraft={isSavingDraft}
                isExecuting={isExecuting}
              />

              {executionNotice ? (
                <div
                  className="pp-coding-notice pp-coding-notice--warning"
                  role="alert"
                >
                  <AlertTriangle
                    size={14}
                    aria-hidden="true"
                    style={{ verticalAlign: "text-bottom", marginRight: "6px" }}
                  />
                  <span>{executionNotice}</span>
                </div>
              ) : null}

              {draftError ? (
                <div className="pp-coding-notice pp-coding-notice--warning" role="alert">
                  {draftError}
                </div>
              ) : null}

              {draftNotice ? (
                <div className="pp-coding-notice pp-coding-notice--success" role="status">
                  {draftNotice}
                </div>
              ) : null}
            </div>
          </Card>

          <Card>
            <div className="pp-coding-pane">
              <div className="pp-coding-nav-bar">
                <h2 className="pp-coding-section__heading">
                  <History
                    size={15}
                    aria-hidden="true"
                    style={{ verticalAlign: "text-bottom", marginRight: "6px" }}
                  />
                  Attempt History ({submissionHistory.length})
                </h2>
              </div>

              {submissionHistory.length === 0 ? (
                <EmptyState
                  icon={<History size={22} />}
                  title="No attempts recorded yet"
                  description="Save a code draft above to keep track of your progress on this problem."
                />
              ) : (
                <ul className="pp-coding-history-list">
                  {submissionHistory.map((item) => (
                    <li key={item.id} className="pp-coding-history-item">
                      <div>
                        <div className="pp-coding-section__heading">
                          {item.languageLabel}
                        </div>
                        <div className="pp-coding-problem-row__meta">
                          {formatDate(item.timestamp)}
                          {item.score !== null ? ` · Score: ${item.score}%` : ""}
                        </div>
                      </div>
                      <Badge variant={getHistoryBadgeVariant(item.status)}>
                        {item.verdictLabel}
                      </Badge>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}

export default CodingProblemWorkspace;

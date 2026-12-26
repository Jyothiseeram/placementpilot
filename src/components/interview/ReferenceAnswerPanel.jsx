import { BookOpenCheck, Code2, Eye, EyeOff } from "lucide-react";
import Button from "../ui/Button.jsx";
import Card from "../ui/Card.jsx";
import ErrorState from "../ui/ErrorState.jsx";
import Skeleton from "../ui/Skeleton.jsx";
import "./InterviewComponents.css";

/**
 * Displays protected interview reference material fetched on demand from the
 * get_interview_question_reference SECURITY DEFINER RPC.
 */
function ReferenceAnswerPanel({
  isRevealed,
  onToggleReveal,
  reference,
  isLoading,
  error,
  onRetry,
}) {
  return (
    <Card>
      <div className="pp-int-editor-box">
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "12px",
            flexWrap: "wrap",
          }}
        >
          <div>
            <h2 style={{ fontSize: "var(--text-base)", fontWeight: 700 }}>
              <BookOpenCheck
                size={16}
                aria-hidden="true"
                style={{ verticalAlign: "text-bottom", marginRight: "6px" }}
              />
              Reference Answer &amp; Key Points
            </h2>
            <p
              style={{
                fontSize: "var(--text-xs)",
                color: "var(--color-text-secondary)",
                marginTop: "2px",
              }}
            >
              Use reference material to compare structure and concepts—not for
              word-for-word memorization.
            </p>
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            aria-expanded={isRevealed}
            onClick={onToggleReveal}
          >
            {isRevealed ? (
              <>
                <EyeOff size={14} aria-hidden="true" />
                <span>Hide Reference Answer</span>
              </>
            ) : (
              <>
                <Eye size={14} aria-hidden="true" />
                <span>Compare with Reference Answer</span>
              </>
            )}
          </Button>
        </div>

        {isRevealed ? (
          isLoading ? (
            <div style={{ display: "grid", gap: "8px" }} role="status" aria-label="Loading reference answer">
              <Skeleton width="85%" height="1rem" />
              <Skeleton width="100%" height="3.5rem" />
              <Skeleton width="60%" height="1rem" />
            </div>
          ) : error ? (
            <ErrorState
              title="Unable to load reference answer"
              message={
                error.message ||
                "Could not retrieve reference guidance from the server."
              }
              onRetry={onRetry}
              retryLabel="Retry Reference Answer"
            />
          ) : !reference ? (
            <div className="pp-int-editor-note">
              No reference answer has been configured for this question yet.
            </div>
          ) : (
            <div className="pp-int-ref-box">
              {reference.referenceAnswer ? (
                <div>
                  <h3
                    style={{
                      fontSize: "var(--text-xs)",
                      fontWeight: 700,
                      textTransform: "uppercase",
                      color: "var(--color-primary)",
                      marginBottom: "6px",
                    }}
                  >
                    Reference Answer
                  </h3>
                  <p className="pp-int-ref-prose">{reference.referenceAnswer}</p>
                </div>
              ) : null}

              {reference.keyPoints?.length > 0 ? (
                <div>
                  <h3
                    style={{
                      fontSize: "var(--text-xs)",
                      fontWeight: 700,
                      textTransform: "uppercase",
                      color: "var(--color-primary)",
                      marginBottom: "6px",
                    }}
                  >
                    Key Points to Remember
                  </h3>
                  <ul className="pp-int-bullet-list">
                    {reference.keyPoints.map((point, idx) => (
                      <li key={`${idx}-${point}`}>{point}</li>
                    ))}
                  </ul>
                </div>
              ) : null}

              {reference.sampleCode?.code ? (
                <div>
                  <h3
                    style={{
                      fontSize: "var(--text-xs)",
                      fontWeight: 700,
                      textTransform: "uppercase",
                      color: "var(--color-primary)",
                      marginBottom: "6px",
                      display: "flex",
                      alignItems: "center",
                      gap: "6px",
                    }}
                  >
                    <Code2 size={14} aria-hidden="true" />
                    <span>
                      Code Example ({reference.sampleCode.language || "code"})
                    </span>
                  </h3>
                  <pre className="pp-int-code-block">
                    <code>{reference.sampleCode.code}</code>
                  </pre>
                </div>
              ) : null}
            </div>
          )
        ) : null}
      </div>
    </Card>
  );
}

export default ReferenceAnswerPanel;

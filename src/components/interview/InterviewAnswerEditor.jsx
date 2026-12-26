import { CheckCircle2, FilePlus2, Save } from "lucide-react";
import Button from "../ui/Button.jsx";
import Card from "../ui/Card.jsx";
import Textarea from "../ui/Textarea.jsx";
import "./InterviewComponents.css";

/**
 * Personal interview response editor allowing students to draft, update, save revisions,
 * and mark questions as reviewed without automated grading claims.
 */
function InterviewAnswerEditor({
  answerText,
  onChangeAnswer,
  onSaveDraft,
  onSaveNewRevision,
  onMarkReviewed,
  hasExistingAttempt = false,
  isReviewed = false,
  isSaving = false,
  validationError = "",
}) {
  return (
    <Card>
      <div className="pp-int-editor-box">
        <div>
          <h2 style={{ fontSize: "var(--text-base)", fontWeight: 700 }}>
            Your Personal Practice Response
          </h2>
          <p
            style={{
              fontSize: "var(--text-xs)",
              color: "var(--color-text-secondary)",
              marginTop: "2px",
            }}
          >
            Draft your explanation in your own words before comparing with the
            reference answer.
          </p>
        </div>

        <Textarea
          id="interview-personal-response"
          label="Personal answer & talking points"
          rows={6}
          value={answerText}
          onChange={(e) => onChangeAnswer(e.target.value)}
          placeholder="Outline the core concept, tradeoffs, examples, and key takeaways you would explain in an interview..."
          error={validationError}
          disabled={isSaving}
        />

        <div className="pp-int-editor-note">
          Responses are saved securely to your personal workspace for
          self-reflection and review. Subjective answers are never automatically
          scored or marked correct/incorrect.
        </div>

        <div className="pp-int-editor-actions">
          <Button
            type="button"
            variant="primary"
            loading={isSaving}
            disabled={isSaving}
            onClick={onSaveDraft}
          >
            <Save size={14} aria-hidden="true" />
            <span>{hasExistingAttempt ? "Update Draft" : "Save Draft"}</span>
          </Button>

          {hasExistingAttempt ? (
            <Button
              type="button"
              variant="outline"
              disabled={isSaving}
              onClick={onSaveNewRevision}
            >
              <FilePlus2 size={14} aria-hidden="true" />
              <span>Save as New Revision</span>
            </Button>
          ) : null}

          <Button
            type="button"
            variant={isReviewed ? "secondary" : "outline"}
            disabled={isSaving}
            onClick={onMarkReviewed}
          >
            <CheckCircle2 size={14} aria-hidden="true" />
            <span>{isReviewed ? "Reviewed (Update)" : "Mark as Reviewed"}</span>
          </Button>
        </div>
      </div>
    </Card>
  );
}

export default InterviewAnswerEditor;

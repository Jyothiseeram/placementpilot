import { CheckCircle2, RotateCcw, XCircle } from "lucide-react";
import Button from "../ui/Button.jsx";
import "./AptitudeComponents.css";

/**
 * Displays server-evaluated aptitude answer feedback and explanation ONLY after submission.
 */
function AnswerFeedback({
  isCorrect,
  selectedOptionLabel,
  correctOptionLabel,
  explanation,
  timeSpentSeconds,
  onTryAgain,
}) {
  return (
    <div
      className={`pp-apt-feedback ${
        isCorrect ? "pp-apt-feedback--correct" : "pp-apt-feedback--incorrect"
      }`.trim()}
      role="status"
      aria-live="polite"
    >
      <div className="pp-apt-feedback__head">
        <div className="pp-apt-feedback__title">
          {isCorrect ? (
            <CheckCircle2 size={20} color="#238B63" aria-hidden="true" />
          ) : (
            <XCircle size={20} color="#D95369" aria-hidden="true" />
          )}
          <span>{isCorrect ? "Correct Answer!" : "Incorrect Answer"}</span>
        </div>

        {typeof timeSpentSeconds === "number" ? (
          <span className="pp-apt-feedback__meta">
            Time taken: {timeSpentSeconds}s
          </span>
        ) : null}
      </div>

      <div className="pp-apt-feedback__meta">
        Your selection: <strong>{selectedOptionLabel}</strong>
        {!isCorrect ? (
          <>
            {" · "}Verified correct answer: <strong>{correctOptionLabel}</strong>
          </>
        ) : null}
      </div>

      {explanation ? (
        <div className="pp-apt-feedback__box">
          <strong>Explanation:</strong> {explanation}
        </div>
      ) : null}

      {onTryAgain ? (
        <div>
          <Button variant="outline" size="sm" onClick={onTryAgain}>
            <RotateCcw size={14} aria-hidden="true" />
            <span>Try Again</span>
          </Button>
        </div>
      ) : null}
    </div>
  );
}

export default AnswerFeedback;

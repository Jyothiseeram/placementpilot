import { AlertCircle, CheckCircle2, PlusCircle, RefreshCw } from "lucide-react";
import Badge from "../ui/Badge.jsx";
import Button from "../ui/Button.jsx";
import Modal from "../ui/Modal.jsx";

/**
 * Displays a diff preview before regenerating an existing personalized roadmap,
 * explicitly showing preserved completed topics, added topics, changed statuses,
 * and removed topics, requiring explicit confirmation.
 */
function RoadmapRegenerateModal({
  open,
  onClose,
  diff,
  onConfirm,
  isRegenerating = false,
}) {
  if (!diff) return null;

  const hasDestructiveRemovals = (diff.removed || []).some(
    (r) => r.wasCompleted || r.hadNotes
  );

  return (
    <Modal
      open={open}
      onClose={isRegenerating ? undefined : onClose}
      size="md"
      title="Confirm Roadmap Regeneration"
      description="Review how your existing progress and updated job requirements will be reconciled before regenerating."
      footer={
        <div className="pp-app-modal-footer">
          <Button
            variant="outline"
            onClick={onClose}
            disabled={isRegenerating}
          >
            Cancel
          </Button>
          <Button
            variant="primary"
            loading={isRegenerating}
            disabled={isRegenerating}
            onClick={onConfirm}
          >
            <RefreshCw size={15} aria-hidden="true" />
            <span>Confirm & Regenerate Roadmap</span>
          </Button>
        </div>
      }
    >
      <div className="pp-regen-diff">
        {hasDestructiveRemovals ? (
          <div className="pp-app-notice" role="alert">
            <AlertCircle size={16} aria-hidden="true" />
            <span>
              Some removed topics had completed progress or personal notes.
              Matching topics will keep their progress automatically.
            </span>
          </div>
        ) : null}

        <div className="pp-regen-diff__section">
          <h4>
            <CheckCircle2 size={15} aria-hidden="true" /> Preserved Completed
            Topics ({diff.preservedCompleted.length})
          </h4>
          {diff.preservedCompleted.length === 0 ? (
            <p className="pp-app-form__hint">No completed topics to migrate.</p>
          ) : (
            <ul className="pp-regen-diff__list">
              {diff.preservedCompleted.map((item) => (
                <li key={item.topicName}>
                  <span>{item.topicName}</span>
                  <Badge variant="success">Progress Preserved</Badge>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="pp-regen-diff__section">
          <h4>
            <PlusCircle size={15} aria-hidden="true" /> Added Requirements (
            {diff.added.length})
          </h4>
          {diff.added.length === 0 ? (
            <p className="pp-app-form__hint">No new topics added.</p>
          ) : (
            <ul className="pp-regen-diff__list">
              {diff.added.map((item) => (
                <li key={item.topicName}>
                  <span>{item.topicName}</span>
                  <Badge variant="primary">{item.priority}</Badge>
                </li>
              ))}
            </ul>
          )}
        </div>

        {diff.changed.length > 0 ? (
          <div className="pp-regen-diff__section">
            <h4>Updated Priorities / Status ({diff.changed.length})</h4>
            <ul className="pp-regen-diff__list">
              {diff.changed.map((item) => (
                <li key={item.topicName}>
                  <span>{item.topicName}</span>
                  <Badge variant="info">
                    {item.previousStatus} → {item.nextStatus}
                  </Badge>
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        {diff.removed.length > 0 ? (
          <div className="pp-regen-diff__section">
            <h4>Removed Requirements ({diff.removed.length})</h4>
            <ul className="pp-regen-diff__list">
              {diff.removed.map((item) => (
                <li key={item.topicName}>
                  <span>{item.topicName}</span>
                  <Badge variant="warning">Removed</Badge>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </div>
    </Modal>
  );
}

export default RoadmapRegenerateModal;

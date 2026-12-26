import { ArrowDown, ArrowUp, Calendar, Edit3, Layers } from "lucide-react";
import Badge from "../ui/Badge.jsx";
import Button from "../ui/Button.jsx";
import Card from "../ui/Card.jsx";
import EmptyState from "../ui/EmptyState.jsx";
import { DIFFICULTY_LABELS } from "../../shared/constants/difficulty.js";
import { formatDate } from "../../shared/utils/format.js";

const DIFFICULTY_VARIANTS = {
  easy: "success",
  medium: "warning",
  hard: "danger",
};

/**
 * Tab 4: Selection Process — displays ordered company-specific interview rounds,
 * mapped skills, expected difficulty, and transactional up/down reordering.
 */
function ApplicationRoundsTab({
  detail,
  onReorderRounds,
  isReordering = false,
  onEditApplication,
}) {
  const { rounds, roundSkills, skills } = detail;
  const skillById = new Map(skills.map((s) => [s.id, s]));

  async function moveRound(index, direction) {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= rounds.length) return;
    const nextOrder = [...rounds];
    const [moved] = nextOrder.splice(index, 1);
    nextOrder.splice(targetIdx, 0, moved);
    await onReorderRounds?.(nextOrder.map((r) => r.id));
  }

  return (
    <div className="pp-company-tab-stack">
      <Card>
        <div className="pp-company-tab-header">
          <div>
            <h2 className="pp-company-section-title">Selection Process</h2>
            <p className="pp-company-section-sub">
              Each company defines its own hiring sequence. Reorder rounds or
              edit round details anytime.
            </p>
          </div>
          <Button size="sm" variant="outline" onClick={onEditApplication}>
            <Edit3 size={14} aria-hidden="true" />
            <span>Edit Rounds</span>
          </Button>
        </div>
      </Card>

      {rounds.length === 0 ? (
        <Card>
          <EmptyState
            icon={<Layers size={24} />}
            title="No selection rounds added"
            description="Add this company's assessment and interview rounds to map skills directly to each stage."
            action={
              <Button variant="primary" onClick={onEditApplication}>
                Add Selection Rounds
              </Button>
            }
          />
        </Card>
      ) : (
        <ol className="pp-rounds-timeline">
          {rounds.map((round, index) => {
            const mappedSkills = roundSkills
              .filter((rs) => rs.roundId === round.id)
              .map((rs) => skillById.get(rs.skillId))
              .filter(Boolean);

            return (
              <li key={round.id}>
                <Card className="pp-round-card">
                  <div className="pp-round-card__header">
                    <div>
                      <div className="pp-company-card__badges">
                        <Badge variant="primary">
                          Round {round.roundOrder}
                        </Badge>
                        <Badge variant="neutral">{round.roundTypeLabel}</Badge>
                        <Badge
                          variant={
                            DIFFICULTY_VARIANTS[round.expectedDifficulty] ||
                            "neutral"
                          }
                        >
                          {DIFFICULTY_LABELS[round.expectedDifficulty] ||
                            round.expectedDifficulty}
                        </Badge>
                      </div>
                      <h3 className="pp-gap-card__title">{round.roundName}</h3>
                    </div>

                    <div className="pp-round-card__reorder">
                      <Button
                        size="sm"
                        variant="ghost"
                        disabled={index === 0 || isReordering}
                        aria-label={`Move ${round.roundName} up`}
                        onClick={() => moveRound(index, -1)}
                      >
                        <ArrowUp size={14} aria-hidden="true" />
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        disabled={index === rounds.length - 1 || isReordering}
                        aria-label={`Move ${round.roundName} down`}
                        onClick={() => moveRound(index, 1)}
                      >
                        <ArrowDown size={14} aria-hidden="true" />
                      </Button>
                    </div>
                  </div>

                  {round.scheduledAt ? (
                    <div className="pp-company-meta-line">
                      <Calendar size={14} aria-hidden="true" />
                      <span>Scheduled: {formatDate(round.scheduledAt)}</span>
                    </div>
                  ) : null}

                  {round.description ? (
                    <p className="pp-company-body-text">{round.description}</p>
                  ) : null}

                  {round.topicsTested.length > 0 ? (
                    <div className="pp-review-skill-card__chips">
                      <span className="pp-app-form__hint">Topics tested:</span>
                      {round.topicsTested.map((t) => (
                        <Badge key={t} variant="neutral">
                          {t}
                        </Badge>
                      ))}
                    </div>
                  ) : null}

                  {mappedSkills.length > 0 ? (
                    <div className="pp-review-skill-card__chips">
                      <span className="pp-app-form__hint">
                        Evaluated skills:
                      </span>
                      {mappedSkills.map((s) => (
                        <Badge key={s.id} variant="info">
                          {s.skillName}
                        </Badge>
                      ))}
                    </div>
                  ) : null}
                </Card>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}

export default ApplicationRoundsTab;

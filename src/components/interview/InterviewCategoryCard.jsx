import Badge from "../ui/Badge.jsx";
import Card from "../ui/Card.jsx";
import "./InterviewComponents.css";

/**
 * Displays a Technical interview category group with interactive topic pills and real DB counts.
 */
function InterviewCategoryCard({
  group,
  selectedTopic = "all",
  onSelectTopic,
}) {
  return (
    <Card className="pp-int-cat-card">
      <div className="pp-int-cat-card__head">
        <div>
          <h2 className="pp-int-cat-card__title">{group.title}</h2>
          <p className="pp-int-cat-card__desc">{group.description}</p>
        </div>
        <Badge variant="primary">
          {group.reviewedQuestions}/{group.totalQuestions}
        </Badge>
      </div>

      <div
        className="pp-int-topic-list"
        role="group"
        aria-label={`Topics in ${group.title}`}
      >
        {group.topics.map((topicItem) => {
          const isActive = selectedTopic === topicItem.topic;
          return (
            <button
              key={topicItem.topic}
              type="button"
              className={`pp-int-topic-btn ${
                isActive ? "pp-int-topic-btn--active" : ""
              }`.trim()}
              aria-pressed={isActive}
              onClick={() =>
                onSelectTopic(isActive ? "all" : topicItem.topic)
              }
            >
              <span>{topicItem.topic}</span>
              <span className="pp-int-topic-count">
                ({topicItem.totalCount})
              </span>
            </button>
          );
        })}
      </div>
    </Card>
  );
}

export default InterviewCategoryCard;

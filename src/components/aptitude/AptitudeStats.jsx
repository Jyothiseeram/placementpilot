import "./AptitudeComponents.css";

export default function AptitudeStats({ stats }) {
  const safe = stats || {};
  const available = safe.availableQuestions ?? 0;
  const attempted = safe.questionsAttempted ?? 0;
  const solved = safe.questionsSolved ?? 0;
  const accuracy = safe.accuracyPercentage ?? 0;
  const totalAttempts = safe.totalAttempts ?? 0;
  const correctAnswers = safe.correctAnswers ?? 0;

  return (
    <section className="pp-apt-stats-section" aria-label="Aptitude statistics">
      <div className="pp-apt-stats-grid pp-apt-stats-grid--primary">
        <div className="pp-apt-stat-card">
          <span className="pp-apt-stat-card__label">Available Questions</span>
          <span className="pp-apt-stat-card__value">{available}</span>
          <span className="pp-apt-stat-card__hint">Published aptitude items</span>
        </div>

        <div className="pp-apt-stat-card">
          <span className="pp-apt-stat-card__label">Unique Questions Attempted</span>
          <span className="pp-apt-stat-card__value">{attempted}</span>
          <span className="pp-apt-stat-card__hint">
            {totalAttempts} total submission{totalAttempts === 1 ? "" : "s"}
          </span>
        </div>

        <div className="pp-apt-stat-card pp-apt-stat-card--accent">
          <span className="pp-apt-stat-card__label">Unique Questions Solved</span>
          <span className="pp-apt-stat-card__value">{solved}</span>
          <span className="pp-apt-stat-card__hint">Verified correct</span>
        </div>

        <div className="pp-apt-stat-card">
          <span className="pp-apt-stat-card__label">Overall Accuracy</span>
          <span className="pp-apt-stat-card__value">{accuracy}%</span>
          <span className="pp-apt-stat-card__hint">
            {correctAnswers} / {totalAttempts} evaluated right
          </span>
        </div>
      </div>

      <div
        className="pp-apt-stats-grid pp-apt-stats-grid--difficulty"
        aria-label="Difficulty breakdown"
      >
        <div className="pp-apt-stat-card pp-apt-stat-card--easy">
          <span className="pp-apt-stat-card__label">Easy Questions Solved</span>
          <span className="pp-apt-stat-card__value">{safe.easyCompleted ?? 0}</span>
        </div>
        <div className="pp-apt-stat-card pp-apt-stat-card--medium">
          <span className="pp-apt-stat-card__label">Medium Questions Solved</span>
          <span className="pp-apt-stat-card__value">{safe.mediumCompleted ?? 0}</span>
        </div>
        <div className="pp-apt-stat-card pp-apt-stat-card--hard">
          <span className="pp-apt-stat-card__label">Hard Questions Solved</span>
          <span className="pp-apt-stat-card__value">{safe.hardCompleted ?? 0}</span>
        </div>
      </div>
    </section>
  );
}

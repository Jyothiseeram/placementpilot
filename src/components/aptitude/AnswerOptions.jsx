import "./AptitudeComponents.css";

/**
 * Accessible MCQ radio option group with clear selection and verified post-submission highlights.
 */
function AnswerOptions({
  choices = [],
  selectedOption = "",
  onSelect,
  disabled = false,
  correctOptionId = null,
  submittedOptionId = null,
  name = "aptitude-mcq-option",
}) {
  return (
    <fieldset className="pp-apt-options-fieldset" disabled={disabled}>
      <legend className="pp-sr-only">Choose the best answer option</legend>
      {choices.map((choice) => {
        const isSelected = selectedOption === choice.id;
        const isVerifiedCorrect =
          Boolean(correctOptionId) && choice.id === correctOptionId;
        const isVerifiedWrongChoice =
          Boolean(correctOptionId) &&
          submittedOptionId === choice.id &&
          choice.id !== correctOptionId;

        const classes = [
          "pp-apt-option",
          disabled ? "pp-apt-option--disabled" : "",
          isVerifiedCorrect
            ? "pp-apt-option--correct"
            : isVerifiedWrongChoice
              ? "pp-apt-option--incorrect"
              : isSelected
                ? "pp-apt-option--selected"
                : "",
        ]
          .filter(Boolean)
          .join(" ");

        return (
          <label key={choice.id} className={classes}>
            <input
              type="radio"
              name={name}
              className="pp-apt-option__radio"
              value={choice.id}
              checked={isSelected}
              disabled={disabled}
              onChange={() => onSelect(choice.id)}
            />
            <span className="pp-apt-option__key" aria-hidden="true">
              {choice.id}
            </span>
            <span className="pp-apt-option__text">{choice.text}</span>
          </label>
        );
      })}
    </fieldset>
  );
}

export default AnswerOptions;

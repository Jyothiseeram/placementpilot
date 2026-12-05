import { useId } from "react";
import "./FormField.css";
import "./Textarea.css";

/**
 * Accessible multi-line textarea field.
 */
function Textarea({
  id,
  label,
  hint,
  error,
  required = false,
  rows = 4,
  className = "",
  ...props
}) {
  const generatedId = useId();
  const textareaId = id || generatedId;
  const errorId = `${textareaId}-error`;
  const hintId = `${textareaId}-hint`;

  const describedBy = [error ? errorId : null, hint ? hintId : null]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={`pp-field ${className}`.trim()}>
      {label ? (
        <label htmlFor={textareaId} className="pp-field__label">
          {label}
          {required ? (
            <span className="pp-field__required" aria-hidden="true">
              *
            </span>
          ) : null}
        </label>
      ) : null}
      <textarea
        id={textareaId}
        rows={rows}
        className="pp-field__control pp-textarea"
        required={required}
        aria-invalid={error ? "true" : undefined}
        aria-describedby={describedBy || undefined}
        {...props}
      />
      {hint && !error ? (
        <span id={hintId} className="pp-field__hint">
          {hint}
        </span>
      ) : null}
      {error ? (
        <span id={errorId} className="pp-field__error" role="alert">
          {error}
        </span>
      ) : null}
    </div>
  );
}

export default Textarea;

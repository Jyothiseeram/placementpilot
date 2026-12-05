import { useId } from "react";
import "./FormField.css";
import "./Input.css";

/**
 * Accessible text/email/number input field.
 */
function Input({
  id,
  label,
  hint,
  error,
  required = false,
  className = "",
  ...props
}) {
  const generatedId = useId();
  const inputId = id || generatedId;
  const errorId = `${inputId}-error`;
  const hintId = `${inputId}-hint`;

  const describedBy = [error ? errorId : null, hint ? hintId : null]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={`pp-field ${className}`.trim()}>
      {label ? (
        <label htmlFor={inputId} className="pp-field__label">
          {label}
          {required ? (
            <span className="pp-field__required" aria-hidden="true">
              *
            </span>
          ) : null}
        </label>
      ) : null}
      <input
        id={inputId}
        className="pp-field__control pp-input"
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

export default Input;

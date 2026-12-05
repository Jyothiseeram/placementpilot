import { useId } from "react";
import "./FormField.css";
import "./Select.css";

/**
 * Accessible select dropdown field.
 */
function Select({
  id,
  label,
  options = [],
  placeholder,
  hint,
  error,
  required = false,
  className = "",
  children,
  ...props
}) {
  const generatedId = useId();
  const selectId = id || generatedId;
  const errorId = `${selectId}-error`;
  const hintId = `${selectId}-hint`;

  const describedBy = [error ? errorId : null, hint ? hintId : null]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={`pp-field ${className}`.trim()}>
      {label ? (
        <label htmlFor={selectId} className="pp-field__label">
          {label}
          {required ? (
            <span className="pp-field__required" aria-hidden="true">
              *
            </span>
          ) : null}
        </label>
      ) : null}
      <select
        id={selectId}
        className="pp-field__control pp-select"
        required={required}
        aria-invalid={error ? "true" : undefined}
        aria-describedby={describedBy || undefined}
        {...props}
      >
        {placeholder ? (
          <option value="" disabled>
            {placeholder}
          </option>
        ) : null}
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
        {children}
      </select>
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

export default Select;

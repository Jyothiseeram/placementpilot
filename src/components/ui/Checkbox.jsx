import { useId } from "react";
import "./Checkbox.css";

/**
 * Accessible checkbox control with label and optional error text.
 */
function Checkbox({
  id,
  label,
  error,
  className = "",
  ...props
}) {
  const generatedId = useId();
  const checkboxId = id || generatedId;
  const errorId = `${checkboxId}-error`;

  return (
    <div className={`pp-checkbox-group ${className}`.trim()}>
      <label htmlFor={checkboxId} className="pp-checkbox">
        <input
          id={checkboxId}
          type="checkbox"
          className="pp-checkbox__input"
          aria-invalid={error ? "true" : undefined}
          aria-describedby={error ? errorId : undefined}
          {...props}
        />
        {label ? <span className="pp-checkbox__label">{label}</span> : null}
      </label>
      {error ? (
        <span id={errorId} className="pp-field__error" role="alert">
          {error}
        </span>
      ) : null}
    </div>
  );
}

export default Checkbox;

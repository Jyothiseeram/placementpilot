import { useId, useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import "./FormField.css";
import "./PasswordInput.css";

/**
 * Accessible password input with show/hide toggle button.
 */
function PasswordInput({
  id,
  label = "Password",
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
  const [visible, setVisible] = useState(false);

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
      <div className="pp-password-wrap">
        <input
          id={inputId}
          type={visible ? "text" : "password"}
          className="pp-field__control pp-password-wrap__input"
          required={required}
          aria-invalid={error ? "true" : undefined}
          aria-describedby={describedBy || undefined}
          {...props}
        />
        <button
          type="button"
          className="pp-password-wrap__toggle"
          onClick={() => setVisible((prev) => !prev)}
          aria-label={visible ? "Hide password" : "Show password"}
          aria-pressed={visible}
        >
          {visible ? <EyeOff size={18} /> : <Eye size={18} />}
        </button>
      </div>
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

export default PasswordInput;

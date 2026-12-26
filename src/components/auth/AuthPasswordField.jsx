import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";

/**
 * Reusable accessible password input field for auth forms, preserving Signup.css styling.
 */
function AuthPasswordField({
  id,
  label,
  value,
  onChange,
  error,
  autoComplete,
  placeholder,
  disabled = false,
  required = false,
  showLabel = "Show password",
  hideLabel = "Hide password",
  extraDescribedBy,
  children,
}) {
  const [visible, setVisible] = useState(false);
  const errorId = `${id}-error`;
  const describedBy = [error ? errorId : null, extraDescribedBy]
    .filter(Boolean)
    .join(" ");

  return (
    <div className="signup-field">
      <label htmlFor={id}>{label}</label>

      <div className="password-input-wrapper">
        <input
          id={id}
          type={visible ? "text" : "password"}
          autoComplete={autoComplete}
          placeholder={placeholder}
          value={value}
          onChange={onChange}
          disabled={disabled}
          required={required}
          className={error ? "auth-input-error" : undefined}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy || undefined}
        />

        <button
          type="button"
          className="password-toggle"
          onClick={() => setVisible((prev) => !prev)}
          disabled={disabled}
          aria-label={visible ? hideLabel : showLabel}
          aria-pressed={visible}
        >
          {visible ? <EyeOff size={19} /> : <Eye size={19} />}
        </button>
      </div>

      {children}

      {error ? (
        <span id={errorId} className="auth-field-error" role="alert">
          {error}
        </span>
      ) : null}
    </div>
  );
}

export default AuthPasswordField;

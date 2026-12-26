import { LIMITS } from "../../shared/constants/limits.js";
import { evaluatePasswordStrength } from "../../shared/utils/validators.js";
import "./PasswordStrengthIndicator.css";

/**
 * Accessible live password strength meter and requirement checklist.
 */
function PasswordStrengthIndicator({ password = "", id = "password-strength" }) {
  const strength = evaluatePasswordStrength(password);

  if (strength.level === "empty") {
    return null;
  }

  const requirements = [
    {
      key: "minLength",
      met: strength.checks.minLength,
      text: `${LIMITS.PASSWORD_MIN_LENGTH}+ characters`,
    },
    {
      key: "caseMix",
      met: strength.checks.hasLowercase && strength.checks.hasUppercase,
      text: "Upper & lowercase",
    },
    {
      key: "number",
      met: strength.checks.hasNumber,
      text: "Number",
    },
    {
      key: "symbol",
      met: strength.checks.hasSymbol,
      text: "Special character",
    },
  ];

  return (
    <div id={id} className="pp-strength" data-level={strength.level}>
      <div className="pp-strength__header">
        <span className="pp-strength__title">Password strength</span>
        <span
          className={`pp-strength__label pp-strength__label--${strength.level}`}
          aria-live="polite"
        >
          {strength.label}
        </span>
      </div>

      <div
        className="pp-strength__bar"
        role="progressbar"
        aria-label="Password strength"
        aria-valuemin={0}
        aria-valuemax={strength.maxScore}
        aria-valuenow={strength.score}
        aria-valuetext={strength.label}
      >
        {[1, 2, 3, 4].map((segment) => (
          <span
            key={segment}
            className={`pp-strength__segment ${
              segment <= strength.score
                ? `pp-strength__segment--active pp-strength__segment--${strength.level}`
                : ""
            }`.trim()}
          />
        ))}
      </div>

      <ul className="pp-strength__list" aria-label="Password requirements">
        {requirements.map((item) => (
          <li
            key={item.key}
            className={`pp-strength__item ${
              item.met ? "pp-strength__item--met" : ""
            }`.trim()}
          >
            <span aria-hidden="true">{item.met ? "✓" : "•"}</span>
            <span>{item.text}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default PasswordStrengthIndicator;

import Spinner from "./Spinner.jsx";
import "./Button.css";

/**
 * Accessible button supporting primary, secondary, outline, ghost, and danger variants.
 */
function Button({
  children,
  variant = "primary",
  size = "md",
  type = "button",
  loading = false,
  disabled = false,
  fullWidth = false,
  className = "",
  ...props
}) {
  const classes = [
    "pp-btn",
    `pp-btn--${variant}`,
    `pp-btn--${size}`,
    fullWidth ? "pp-btn--full" : "",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <button
      type={type}
      className={classes}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading && <Spinner size="sm" label="" />}
      <span>{children}</span>
    </button>
  );
}

export default Button;

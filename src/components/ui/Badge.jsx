import "./Badge.css";

/**
 * Status or category pill badge.
 */
function Badge({ children, variant = "neutral", className = "", ...props }) {
  return (
    <span
      className={`pp-badge pp-badge--${variant} ${className}`.trim()}
      {...props}
    >
      {children}
    </span>
  );
}

export default Badge;

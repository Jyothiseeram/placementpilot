import "./Spinner.css";

/**
 * Accessible loading spinner.
 */
function Spinner({ size = "md", label = "Loading...", className = "" }) {
  return (
    <span
      className={`pp-spinner-wrap ${className}`.trim()}
      role="status"
      aria-live="polite"
    >
      <span
        className={`pp-spinner pp-spinner--${size}`}
        aria-hidden="true"
      />
      {label ? <span className="pp-sr-only">{label}</span> : null}
    </span>
  );
}

export default Spinner;

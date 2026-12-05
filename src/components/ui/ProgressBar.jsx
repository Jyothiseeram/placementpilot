import "./ProgressBar.css";

/**
 * Accessible horizontal progress bar.
 */
function ProgressBar({
  value = 0,
  max = 100,
  label,
  showPercent = true,
  className = "",
}) {
  const safeMax = max > 0 ? max : 100;
  const clamped = Math.max(0, Math.min(safeMax, Number(value) || 0));
  const percent = Math.round((clamped / safeMax) * 100);

  return (
    <div className={`pp-progress ${className}`.trim()}>
      {(label || showPercent) && (
        <div className="pp-progress__header">
          {label ? <span className="pp-progress__label">{label}</span> : <span />}
          {showPercent ? (
            <span className="pp-progress__percent">{percent}%</span>
          ) : null}
        </div>
      )}
      <div
        className="pp-progress__track"
        role="progressbar"
        aria-label={label || "Progress"}
        aria-valuenow={clamped}
        aria-valuemin={0}
        aria-valuemax={safeMax}
      >
        <div
          className="pp-progress__fill"
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}

export default ProgressBar;

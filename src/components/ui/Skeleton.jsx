import "./Skeleton.css";

/**
 * Loading placeholder skeleton block.
 */
function Skeleton({
  width = "100%",
  height = "1rem",
  circle = false,
  className = "",
  style = {},
}) {
  return (
    <span
      className={`pp-skeleton ${circle ? "pp-skeleton--circle" : ""} ${className}`.trim()}
      style={{ width, height, ...style }}
      aria-hidden="true"
    />
  );
}

export default Skeleton;
